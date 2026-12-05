package com.happy.liferpg;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.NotificationChannelCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

// 常驻前台服务(v1.8.4): 把进程钉活, 闹钟广播才投得进来(vivo 对已停止 App 扣发一切广播)。
// 通知用 MIN 静默档, 只在通知栏收纳区挂着, 不响不弹不打扰。
public class ReminderService extends Service {

    public static final String GUARD_CHANNEL = "liferpg-guard";
    public static final int GUARD_NOTIF = 1718;
    public static volatile boolean alive = false; // 供 status() 显示守护是否在跑

    @Override
    public void onCreate() {
        super.onCreate();
        alive = true;
        NotificationManagerCompat.from(this).createNotificationChannel(
                new NotificationChannelCompat.Builder(GUARD_CHANNEL, NotificationManagerCompat.IMPORTANCE_MIN)
                        .setName("提醒守护").build());
        ServiceCompat.startForeground(this, GUARD_NOTIF, buildNotification(this),
                Build.VERSION.SDK_INT >= 34 ? android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0);
        ReminderPlugin.armNext(this); // 服务被系统重启后也重排闹钟(幂等)
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // 每次被拉起都重排闹钟(幂等), 并刷新常驻通知文案(改时间后立即生效)
        ReminderPlugin.armNext(this);
        ServiceCompat.startForeground(this, GUARD_NOTIF, buildNotification(this),
                Build.VERSION.SDK_INT >= 34 ? android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0);
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        alive = false;
        // vivo 常见行为: 划掉后仍会重启服务; 这里尽力自救一次
        try { startService(new Intent(this, ReminderService.class)); } catch (Exception ignored) { }
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    private static android.app.Notification buildNotification(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(ReminderPlugin.PREFS, Context.MODE_PRIVATE);
        // 常驻条=陪伴感: 正文直接用当天牵引文案(随进度每天换), 不显示时间(到点由日历提醒)
        String body = sp.getString("body", "");
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        android.app.PendingIntent pi = launch == null ? null : android.app.PendingIntent.getActivity(
                ctx, 9002, launch, android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, GUARD_CHANNEL)
                .setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle("Life RPG · 我都在")
                .setContentText(body.isEmpty() ? "陪你把日子过好一点" : body)
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setSilent(true)
                .setOngoing(true);
        if (pi != null) b.setContentIntent(pi);
        return b.build();
    }

    // 牵引文案更新后立即刷新常驻条(App 每次打开都会 syncDaily)
    static void refreshNotification(Context ctx) {
        if (!alive) return;
        try {
            ((android.app.NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE))
                    .notify(GUARD_NOTIF, buildNotification(ctx));
        } catch (Exception ignored) { }
    }
}
