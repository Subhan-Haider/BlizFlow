package com.blizflow.mobile;

import android.app.job.*;
import android.content.Context;
import java.util.UUID;
import org.json.JSONObject;

public final class OfflineSync extends JobService {
    private final java.util.concurrent.ConcurrentMap<Integer,Thread> jobs=new java.util.concurrent.ConcurrentHashMap<>();

    static void schedule(Context context,boolean recurring){
        var job=new JobInfo.Builder(recurring?901:902,new android.content.ComponentName(context,OfflineSync.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true);
        if(recurring)job.setPeriodic(15*60_000L);
        context.getSystemService(JobScheduler.class).schedule(job.build());
    }

    static void enqueue(Context context,SessionVault vault,String uid,String collection,JSONObject fields) throws Exception {
        String id=UUID.randomUUID().toString();
        String now=java.time.Instant.now().toString();
        JSONObject stamp=collection.equals("notes")?new JSONObject().put("timestampValue",now):WorkspaceApi.stringValue(now);
        fields.put("createdAt",stamp).put("mobileCreationId",WorkspaceApi.stringValue(id));
        if(collection.equals("notes"))fields.put("updatedAt",stamp);
        vault.put("pending:"+uid+":"+id,new JSONObject().put("id",id).put("collection",collection).put("fields",fields));
        schedule(context,false);
    }

    @Override public boolean onStartJob(JobParameters params){
        Thread active=new Thread(()->{
            boolean retry=false;
            try{
                SessionVault vault=new SessionVault(this);
                var account=vault.read();
                WorkspaceApi api=new WorkspaceApi();
                if(account!=null&&api.loadAccess(account).ready){
                    for(String key:vault.pending(account.uid)){
                        var current=vault.read();
                        if(current==null||!current.uid.equals(account.uid))break;
                        if(Thread.currentThread().isInterrupted())return;
                        JSONObject entry=vault.get(key);
                        if(entry==null)continue;
                        try{
                            api.syncCreation(account,entry.getString("collection"),entry.getString("id"),entry.getJSONObject("fields"));
                            vault.remove(key);
                        }catch(WorkspaceApi.Failure error){retry=true;}
                    }
                    if(Alerts.enabled(this,account.uid))Alerts.check(this,api,account);
                }
            }catch(Exception error){retry=true;}
            if(jobs.remove(params.getJobId(),Thread.currentThread()))jobFinished(params,retry);
        });
        jobs.put(params.getJobId(),active);
        active.start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters params){
        Thread active=jobs.remove(params.getJobId());
        if(active!=null)active.interrupt();
        return true;
    }
}
