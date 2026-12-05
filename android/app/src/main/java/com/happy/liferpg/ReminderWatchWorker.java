package com.happy.liferpg;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.work.Worker;
import androidx.work.WorkerParameters;

// 15 分钟看门狗(v2): 1) 幂等重排闹钟(ROM 杀闹钟也能兜回)
// 2) "必达补偿"(学番茄ToDo强制提醒思想): 到点5分钟以上但 lastFire 未更新(闹钟被吞)→立即补发
public class ReminderWatchWorker extends Worker {

    public ReminderWatchWorker(Context ctx, WorkerParameters params) {
        super(ctx, params);
    }

    @Override
    public Result doWork() {
        try {
            Context ctx = getApplicationContext();
            SharedPreferences sp = ctx.getSharedPreferences(ReminderPlugin.PREFS, Context.MODE_PRIVATE);
            if (sp.getBoolean("on", false)) {
                long armedFor = sp.getLong("armedFor", 0);
                long lastFire = sp.getLong("lastFire", 0);
                if (armedFor > 0 && System.currentTimeMillis() > armedFor + 300000 && lastFire < armedFor) {
                    // 到点被吞: 补发同日牵引文案, 写 lastFire 防每15分钟重复补
                    sp.edit().putLong("lastFire", System.currentTimeMillis()).apply();
                    ReminderReceiver.show(ctx, sp.getString("title", "Life RPG"),
                            sp.getString("body", ""), ReminderReceiver.NOTIF_ID);
                }
                ReminderPlugin.armNext(ctx);
            }
        } catch (Exception ignored) { }
        return Result.success();
    }
}
