package com.happy.liferpg;

import android.content.Context;

import androidx.work.Worker;
import androidx.work.WorkerParameters;

// 15 分钟看门狗: 无论闹钟是否被 ROM 取消, 都重新排一次(armNext 幂等, 同 requestCode 替换)
// 这是国产 ROM(如 vivo)杀后台连带杀闹钟的最终兜底: 最坏延迟=15分钟, 但绝不会"永不响"
public class ReminderWatchWorker extends Worker {

    public ReminderWatchWorker(Context ctx, WorkerParameters params) {
        super(ctx, params);
    }

    @Override
    public Result doWork() {
        try { ReminderPlugin.armNext(getApplicationContext()); } catch (Exception ignored) { }
        return Result.success();
    }
}
