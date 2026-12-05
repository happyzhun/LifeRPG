package com.happy.liferpg;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Calendar;

// 每日提醒: 原生 AlarmManager 精确闹钟, 到点由 ReminderReceiver 弹系统通知并续第二天
// (插件的 repeats 定时在部分安卓上静默失效, 这里彻底自持)
@CapacitorPlugin(name = "Reminder")
public class ReminderPlugin extends Plugin {

    public static final String PREFS = "liferpg_reminder";
    public static final int ALARM_REQ = 9001;

    @PluginMethod
    public void syncDaily(PluginCall call) {
        Integer hour = call.getInt("hour");
        Integer minute = call.getInt("minute");
        String title = call.getString("title", "Life RPG");
        String body = call.getString("body", "");
        if (hour == null || minute == null) { call.reject("hour/minute required"); return; }
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sp.edit().putBoolean("on", true).putInt("hour", hour).putInt("minute", minute)
                .putString("title", title).putString("body", body).apply();
        armNext(getContext());
        // 常驻守护: 进程被 vivo 冻结后一切广播扣发, 前台服务把进程钉活(静默收纳区通知)
        try {
            getContext().startForegroundService(new Intent(getContext(), ReminderService.class));
        } catch (Exception ignored) { }
        AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        JSObject ret = new JSObject();
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        ret.put("exact", exact);
        ret.put("next", nextTriggerMillis(hour, minute));
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelDaily(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sp.edit().putBoolean("on", false).apply();
        AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        am.cancel(pendingIntent(getContext()));
        am.cancel(pendingIntentB(getContext()));
        try { getContext().stopService(new Intent(getContext(), ReminderService.class)); } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void testNow(PluginCall call) {
        // 原生链自检: N 秒后走与每日提醒完全相同的双通道闹钟路(默认3秒)
        Integer d = call.getInt("delay");
        long at = System.currentTimeMillis() + (d == null || d < 1 ? 3 : d) * 1000L;
        AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(getContext(), ReminderReceiver.class);
        i.putExtra("once", "1");
        PendingIntent pi = PendingIntent.getBroadcast(getContext(), 9003, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent i2 = new Intent(getContext(), ReminderReceiver.class);
        i2.putExtra("once", "1");
        PendingIntent pi2 = PendingIntent.getBroadcast(getContext(), 9005, i2,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showIntent(getContext())), pi);
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi2);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi2);
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi2);
        }
        JSObject ret = new JSObject();
        ret.put("at", at);
        ret.put("exact", Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms());
        call.resolve(ret);
    }

    @PluginMethod
    public void status(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        boolean on = sp.getBoolean("on", false);
        JSObject r = new JSObject();
        r.put("on", on);
        r.put("next", on ? nextTriggerMillis(sp.getInt("hour", 20), sp.getInt("minute", 30)) : 0);
        r.put("exact", Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms());
        r.put("lastFire", sp.getLong("lastFire", 0)); // 闹钟最近一次真正触发时刻(0=从未)
        call.resolve(r);
    }

    static PendingIntent pendingIntent(Context ctx) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        return PendingIntent.getBroadcast(ctx, ALARM_REQ, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // 第二通道(备用精确闹钟, 不同请求码): 与 setAlarmClock 同时排, 哪条活哪条响, 接收端按窗口去重
    static PendingIntent pendingIntentB(Context ctx) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        return PendingIntent.getBroadcast(ctx, 9004, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static long nextTriggerMillis(int h, int m) {
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, h);
        next.set(Calendar.MINUTE, m);
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) next.add(Calendar.DAY_OF_YEAR, 1);
        return next.getTimeInMillis();
    }

    static PendingIntent showIntent(Context ctx) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(ctx, 9002, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void armNext(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!sp.getBoolean("on", false)) return;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        long at = nextTriggerMillis(sp.getInt("hour", 20), sp.getInt("minute", 30));
        sp.edit().putLong("armedFor", at).apply(); // 看门狗据此判断"到点但没响"
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                // 双通道: setAlarmClock(系统时钟同款最高档, 官方保证不调整触发时间) + 备用精确闹钟
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showIntent(ctx)), pendingIntent(ctx));
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntentB(ctx));
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntent(ctx));
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntentB(ctx));
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntent(ctx));
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntentB(ctx));
        }
    }
}
