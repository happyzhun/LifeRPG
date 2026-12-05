package com.happy.liferpg;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.os.Build;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.ExtendedProperties;
import android.provider.CalendarContract.Reminders;
import android.content.UriPermission;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.Calendar;
import java.util.TimeZone;

// 每日提醒: 原生 AlarmManager 精确闹钟, 到点由 ReminderReceiver 弹系统通知并续第二天
// (插件的 repeats 定时在部分安卓上静默失效, 这里彻底自持)
@CapacitorPlugin(name = "Reminder", permissions = {
        @Permission(alias = "calendar", strings = {
                Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR })
})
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
        // 日历代发通道已退役(用户否决: 提醒必须直达 App)。清掉历史残留事件:
        removeCalendarEvent(getContext(), sp);
        // 守护=保活锚点: 提醒开启期间常驻, 保证到点通知直达 App(点通知即进 App)
        if (!ReminderService.alive) {
            try { getContext().startForegroundService(new Intent(getContext(), ReminderService.class)); } catch (Exception ignored) { }
        }
        ReminderService.refreshNotification(getContext()); // 当天牵引文案立即上常驻条(仅守护已在运行时)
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
        try { androidx.work.WorkManager.getInstance(getContext()).cancelUniqueWork("liferpg_reminder_watch"); } catch (Exception ignored) { }
        removeCalendarEvent(getContext(), sp);
        call.resolve();
    }

    // ===== 系统日历通道: 由 vivo 日历(系统App, 永不被冻结)到点发提醒, 绕开"收件人被冻结"死局 =====
    @PluginMethod
    public void syncCalendar(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (androidx.core.content.ContextCompat.checkSelfPermission(getContext(), Manifest.permission.WRITE_CALENDAR)
                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            sp.edit().putString("calErr", "no_perm").apply();
            guardFallback();
            JSObject r = new JSObject(); r.put("needPerm", true); call.resolve(r); return;
        }
        Integer hour = call.getInt("hour");
        Integer minute = call.getInt("minute");
        String title = call.getString("title", "Life RPG · 每日提醒");
        String body = call.getString("body", "");
        if (hour == null || minute == null) { call.reject("hour/minute required"); return; }
        try {
            // 幂等: 参数没变且事件仍存活就不动 provider——
            // 每次打开 App 都删重建提醒行, vivo 日历会把"刚设置"的提醒当场补发一条
            String key = hour + ":" + minute + "|" + title;
            long oldId = sp.getLong("calEvent", 0);
            if (oldId > 0 && key.equals(sp.getString("calKey", "")) && calendarEventAlive(oldId)) {
                JSObject keep = new JSObject(); keep.put("eventId", oldId); call.resolve(keep); return;
            }
            removeCalendarEvent(getContext(), sp); // 有变化: 全量重建(更新重复事件的 DTSTART 是 provider 易出事故的操作)
            long calId = ensureCalendar();
            long start = nextTriggerMillis(hour, minute);
            ContentValues ev = new ContentValues();
            ev.put(Events.TITLE, title);
            ev.put(Events.DESCRIPTION, body);
            ev.put(Events.CALENDAR_ID, calId);
            ev.put(Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
            ev.put(Events.RRULE, "FREQ=DAILY");
            ev.put(Events.HAS_ALARM, 1);
            ev.put(Events.DTSTART, start);
            ev.put(Events.DTEND, start + 60000);
            android.net.Uri uri = getContext().getContentResolver().insert(Events.CONTENT_URI, ev);
            long id = ContentUris.parseId(uri);
            sp.edit().putLong("calEvent", id).putString("calKey", key).putString("calErr", "").apply();
            // 提醒行: 准点、弹窗式(日历自己的提醒通道)
            getContext().getContentResolver().delete(Reminders.CONTENT_URI,
                    Reminders.EVENT_ID + "=?", new String[]{String.valueOf(id)});
            ContentValues r = new ContentValues();
            r.put(Reminders.EVENT_ID, id);
            r.put(Reminders.MINUTES, 0);
            r.put(Reminders.METHOD, Reminders.METHOD_ALERT);
            getContext().getContentResolver().insert(Reminders.CONTENT_URI, r);
            // 国产 ROM(小米等)闹钟级提醒扩展属性, 其他 ROM 上失败无害
            ContentValues x = new ContentValues();
            x.put(ExtendedProperties.EVENT_ID, id);
            x.put(ExtendedProperties.NAME, "agenda_info");
            x.put(ExtendedProperties.VALUE, "{\"need_alarm\":true}");
            try {
                android.net.Uri xUri = ExtendedProperties.CONTENT_URI.buildUpon()
                        .appendQueryParameter(CalendarContract.CALLER_IS_SYNCADAPTER, "true")
                        .appendQueryParameter(Calendars.ACCOUNT_NAME, "liferpg")
                        .appendQueryParameter(Calendars.ACCOUNT_TYPE, "local").build();
                getContext().getContentResolver().insert(xUri, x);
            } catch (Exception ignored) { }
            JSObject out = new JSObject(); out.put("eventId", id); call.resolve(out);
            // 日历代发挂上了 → 守护退场(通知栏不再常驻); 守护只在日历失败时兜底
            if (ReminderService.alive) {
                try { getContext().stopService(new Intent(getContext(), ReminderService.class)); } catch (Exception ignored) { }
            }
        } catch (Exception e) {
            try { sp.edit().putString("calErr", String.valueOf(e.getMessage())).apply(); } catch (Exception ignored) { }
            guardFallback(); // 日历挂不上: 守护顶上
            call.reject("calendar: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        i.setData(android.net.Uri.fromParts("package", getContext().getPackageName(), null));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); } catch (Exception e) { call.reject("settings: " + e.getMessage()); return; }
        call.resolve();
    }

    private void guardFallback() {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (sp.getLong("calEvent", 0) > 0 || ReminderService.alive) return;
        try { getContext().startForegroundService(new Intent(getContext(), ReminderService.class)); } catch (Exception ignored) { }
    }

    @PluginMethod
    public void requestCalendar(PluginCall call) {
        requestPermissionForAlias("calendar", call, "calendarPermissionCallback");
    }

    @PermissionCallback
    private void calendarPermissionCallback(PluginCall call) {
        boolean granted = androidx.core.content.ContextCompat.checkSelfPermission(getContext(),
                Manifest.permission.WRITE_CALENDAR) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        JSObject r = new JSObject(); r.put("granted", granted); call.resolve(r);
    }

    static void removeCalendarEvent(Context ctx, SharedPreferences sp) {
        long id = sp.getLong("calEvent", 0);
        if (id <= 0) return;
        try {
            ctx.getContentResolver().delete(ContentUris.withAppendedId(Events.CONTENT_URI, id), null, null);
        } catch (Exception ignored) { }
        sp.edit().putLong("calEvent", 0).apply();
    }

    private long ensureCalendar() {
        SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long known = sp.getLong("calId", 0);
        if (known > 0 && calendarAlive(known)) return known;
        // 普通 App 不能自建日历(provider 实锤: Only sync adapters may write to account_name)——
        // 改用设备上已有的日历: 优先系统自带的"本地"日历(不联网不上传), 否则取第一个可见日历。
        // 事件关闭提醒时联动删除(removeCalendarEvent), 从不删日历本身。
        long fallback = 0; String fallbackName = null;
        try (Cursor c = getContext().getContentResolver().query(Calendars.CONTENT_URI,
                new String[]{Calendars._ID, Calendars.ACCOUNT_TYPE, Calendars.CALENDAR_DISPLAY_NAME},
                Calendars.VISIBLE + "=1", null, null)) {
            while (c != null && c.moveToNext()) {
                long id = c.getLong(0);
                String type = c.getString(1);
                String name = c.getString(2);
                if ("local".equals(type)) {
                    sp.edit().putLong("calId", id).putString("calName", name == null ? "本地日历" : name).apply();
                    return id;
                }
                if (fallback == 0) { fallback = id; fallbackName = name; }
            }
        }
        if (fallback > 0) {
            sp.edit().putLong("calId", fallback).putString("calName", fallbackName == null ? "" : fallbackName).apply();
            return fallback;
        }
        throw new IllegalStateException("设备上没有可用日历");
    }

    private boolean calendarAlive(long id) {
        try (Cursor c = getContext().getContentResolver().query(Calendars.CONTENT_URI,
                new String[]{Calendars._ID}, Calendars._ID + "=?", new String[]{String.valueOf(id)}, null)) {
            return c != null && c.moveToFirst();
        } catch (Exception e) { return false; }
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
        r.put("guard", ReminderService.alive);
        long calId = sp.getLong("calEvent", 0);
        boolean cal = calId > 0 && calendarEventAlive(calId);
        r.put("cal", cal);
        r.put("calNext", cal ? nextTriggerMillis(sp.getInt("hour", 20), sp.getInt("minute", 30)) : 0);
        boolean calPerm = androidx.core.content.ContextCompat.checkSelfPermission(getContext(), Manifest.permission.WRITE_CALENDAR)
                == android.content.pm.PackageManager.PERMISSION_GRANTED
                && androidx.core.content.ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_CALENDAR)
                == android.content.pm.PackageManager.PERMISSION_GRANTED;
        r.put("calPerm", calPerm);
        r.put("calName", sp.getString("calName", ""));
        r.put("calErr", sp.getString("calErr", "")); // 日历通道最近一次失败原因(""=无)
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

    private boolean calendarEventAlive(long id) {
        try (Cursor c = getContext().getContentResolver().query(
                ContentUris.withAppendedId(Events.CONTENT_URI, id), new String[]{Events._ID},
                Events.DELETED + "=0", null, null)) {
            return c != null && c.moveToFirst();
        } catch (Exception e) { return false; }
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
