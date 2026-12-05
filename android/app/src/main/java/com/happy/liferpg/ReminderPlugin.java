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
        call.resolve();
    }

    @PluginMethod
    public void testNow(PluginCall call) {
        // 原生链自检: 3 秒后走同一条 AlarmManager→Receiver→通知 路(与每日提醒完全同机制)
        AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(getContext(), ReminderReceiver.class);
        i.putExtra("once", "1");
        PendingIntent pi = PendingIntent.getBroadcast(getContext(), 9003, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long at = System.currentTimeMillis() + 3000;
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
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
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                // 最高档: setAlarmClock = 系统时钟同款通道。官方文档: "系统绝不会调整其触发时间,
                // 识别为最关键的闹钟, 必要时退出低功耗模式触发" —— 国产ROM 冻结策略不碰闹钟级
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showIntent(ctx)), pendingIntent(ctx));
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntent(ctx));
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntent(ctx));
        }
    }
}
