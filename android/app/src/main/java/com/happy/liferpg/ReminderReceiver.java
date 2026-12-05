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
    private static final Object FIRE_LOCK = new Object();

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            // 只在开关打开时重建闹钟与守护(提醒功能当前已暂下线)
            if (ctx.getSharedPreferences(ReminderPlugin.PREFS, Context.MODE_PRIVATE).getBoolean("on", false)) {
                ReminderPlugin.armNext(ctx);
                try { ctx.startForegroundService(new Intent(ctx, ReminderService.class)); } catch (Exception ignored) { }
            }
            return;
        }
        SharedPreferences sp = ctx.getSharedPreferences(ReminderPlugin.PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        boolean once = intent.getStringExtra("once") != null;
        // 双通道会各响一次: 短窗口去重(每日150s/测试90s), 只弹一条。
        // 必须进程内锁+commit(): apply() 异步落盘, 两个广播前后脚到达会都读到旧 lastFire → 重复弹(用户截图实锤)
        long win = once ? 90000 : 150000;
        boolean fire;
        synchronized (FIRE_LOCK) {
            if (now - sp.getLong("lastFire", 0) < win) fire = false;
            else { sp.edit().putLong("lastFire", now).commit(); fire = true; }
        }
        if (!fire) {
            if (!once) ReminderPlugin.armNext(ctx);
            return;
        }
        if (!once && !sp.getBoolean("on", false)) return;
        String title = sp.getString("title", "Life RPG");
        String body = sp.getString("body", "");
        if (once && body.isEmpty()) body = "原生闹钟链路OK — 每日提醒问题不在这条链";
        show(ctx, title, body, once ? 1721 : NOTIF_ID);
        if (!once) ReminderPlugin.armNext(ctx); // 自续明天
    }

    static void show(Context ctx, String title, String body, int id) {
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
        if (pi != null) {
            b.setContentIntent(pi);
            // 锁屏上以闹钟式全屏弹出(系统时钟同款呈现); ROM 不给全屏权限时自动退化为横幅, 无害
            b.setFullScreenIntent(pi, true);
        }
        try { NotificationManagerCompat.from(ctx).notify(id, b.build()); } catch (Exception ignored) { }
    }
}
