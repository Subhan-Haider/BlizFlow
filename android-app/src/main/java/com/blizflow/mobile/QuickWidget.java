package com.blizflow.mobile;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;

public final class QuickWidget extends AppWidgetProvider {
    static PendingIntent open(Context context,String tab,int code){
        Intent intent=new Intent(context,MainActivity.class).putExtra("destination",tab)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context,code,intent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    @Override public void onUpdate(Context context,AppWidgetManager manager,int[] ids){
        RemoteViews widget=new RemoteViews(context.getPackageName(),R.layout.quick_widget);
        widget.setOnClickPendingIntent(R.id.dashboard,open(context,"HOME",1));
        widget.setOnClickPendingIntent(R.id.invoices,open(context,"INVOICES",2));
        widget.setOnClickPendingIntent(R.id.expenses,open(context,"EXPENSES",3));
        widget.setOnClickPendingIntent(R.id.stock,open(context,"STOCK",4));
        manager.updateAppWidget(ids,widget);
    }
}
