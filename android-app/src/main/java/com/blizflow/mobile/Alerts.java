package com.blizflow.mobile;

import android.app.*;
import android.content.*;
import java.io.*;
import java.net.*;
import java.util.*;

final class Alerts {
    private static final String CHANNEL="sales";
    private volatile Thread listener;
    private volatile HttpURLConnection stream;

    static SharedPreferences prefs(Context context){
        return context.getSharedPreferences("bizflow_alerts",Context.MODE_PRIVATE);
    }

    static boolean enabled(Context context,String uid){
        return prefs(context).getBoolean("enabled:"+uid,false)
                &&(android.os.Build.VERSION.SDK_INT<33||context.checkSelfPermission("android.permission.POST_NOTIFICATIONS")==0);
    }

    static void set(Context context,String uid,boolean enabled){
        prefs(context).edit().putBoolean("enabled:"+uid,enabled).apply();
        if(enabled){
            var channel=new NotificationChannel(CHANNEL,"Payments and orders",NotificationManager.IMPORTANCE_DEFAULT);
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }else clear(context,uid);
    }

    static void clear(Context context,String uid){
        prefs(context).edit().remove("orders:"+uid).remove("invoices:"+uid).apply();
        context.getSystemService(NotificationManager.class).cancelAll();
    }

    static void check(Context context,WorkspaceApi api,WorkspaceApi.Session account)throws Exception{
        for(String collection:new String[]{"orders","invoices"}){
            if(!api.canRead(account,collection))continue;
            java.util.List<WorkspaceApi.Record> records;
            try{records=api.list(account,collection);}
            catch(WorkspaceApi.Failure error){
                if(error.code==403)continue;
                throw error;
            }
            Set<String> ids=new HashSet<>();
            boolean orders=collection.equals("orders");
            for(var row:records){
                if(orders||row.value("status").equalsIgnoreCase("paid"))ids.add(row.id);
            }
            synchronized(Alerts.class){
                if(!enabled(context,account.uid)||Thread.currentThread().isInterrupted())return;
                var stored=new SessionVault(context).read();
                if(stored==null||!account.uid.equals(stored.uid))return;
                var settings=prefs(context);
                String key=collection+":"+account.uid;
                Set<String> previous=settings.getStringSet(key,null);
                settings.edit().putStringSet(key,new HashSet<>(ids)).apply();
                if(previous==null)continue;
                ids.removeAll(previous);
                if(ids.isEmpty())continue;
                String title=orders?"New order":"Payment received";
                if(ids.size()>1)title=ids.size()+(orders?" new orders":" invoices marked paid");
                int code=orders?51:52;
                Notification notice=new Notification.Builder(context,CHANNEL)
                        .setSmallIcon(R.drawable.app_icon).setContentTitle(title)
                        .setContentText("Open BizFlow to review").setAutoCancel(true)
                        .setVisibility(Notification.VISIBILITY_PRIVATE)
                        .setContentIntent(QuickWidget.open(context,orders?"ORDERS":"INVOICES",code)).build();
                context.getSystemService(NotificationManager.class).notify(code,notice);
            }
        }
    }

    void stop(){
        Thread thread=listener;
        listener=null;
        if(thread!=null)thread.interrupt();
        HttpURLConnection connection=stream;
        if(connection!=null)new Thread(connection::disconnect).start();
    }

    void start(Context parent,WorkspaceApi api,WorkspaceApi.Session account){
        if(listener!=null)return;
        Context context=parent.getApplicationContext();
        listener=new Thread(()->{
            while(listener==Thread.currentThread()&&enabled(context,account.uid)){
                HttpURLConnection connection=null;
                try{
                    check(context,api,account);
                    if(listener!=Thread.currentThread())return;
                    api.ensureToken(account);
                    connection=(HttpURLConnection)new URL(BuildConfig.APP_SERVER+"/api/mobile/events").openConnection();
                    stream=connection;
                    connection.setInstanceFollowRedirects(false);
                    connection.setConnectTimeout(9000);
                    connection.setReadTimeout(40000);
                    connection.setRequestProperty("Authorization","Bearer "+account.idToken);
                    if(account.proof!=null)connection.setRequestProperty("Cookie","blizflow_two_factor="+account.proof);
                    try(var input=new BufferedReader(new InputStreamReader(connection.getInputStream()))){
                        String line;
                        while(listener==Thread.currentThread()&&(line=input.readLine())!=null){
                            if(line.equals("data: refresh"))check(context,api,account);
                        }
                    }
                }catch(Exception ignored){
                    // The scheduled job also checks for changes when the stream is unavailable.
                }finally{if(connection!=null)connection.disconnect();}
                try{Thread.sleep(30000);}catch(InterruptedException stopped){return;}
            }
        },"BizFlow events");
        listener.start();
    }
}
