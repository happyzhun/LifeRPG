package com.happy.liferpg;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationChannelCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

// 闹钟到点(或开机恢复)时触发: 弹系统通知 + 续第二天的闹钟
public class ReminderReceiver extends BroadcastReceiver {

    public static final String CHANNEL = "liferpg-native";
    public static final int NOTIF_ID = 1719;

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            ReminderPlugin.armNext(ctx);
            return;
        }
        SharedPreferences sp = ctx.getSharedPreferences(ReminderPlugin.PREFS, Context.MODE_PRIVATE);
        if (!sp.getBoolean("on", false)) return;
        show(ctx, sp.getString("title", "Life RPG"), sp.getString("body", ""));
        ReminderPlugin.armNext(ctx); // 自续明天
    }

    static void show(Context ctx, String title, String body) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannelCompat.Builder cb = new NotificationChannelCompat.Builder(
                    CHANNEL, NotificationManagerCompat.IMPORTANCE_HIGH)
                    .setName("每日提醒").setVibrationEnabled(true);
            NotificationManagerCompat.from(ctx).createNotificationChannel(cb.build());
        }
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        PendingIntent pi = launch == null ? null : PendingIntent.getActivity(ctx, 9002, launch,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_popup_reminder) // 框架内置图标, 所有 ROM 都存在
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH);
        if (pi != null) b.setContentIntent(pi);
        try { NotificationManagerCompat.from(ctx).notify(NOTIF_ID, b.build()); } catch (Exception ignored) { }
    }
}
