package com.happy.liferpg;

import android.os.Bundle;

import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.getcapacitor.BridgeActivity;

import java.util.concurrent.TimeUnit;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GalleryPlugin.class);
        registerPlugin(ReminderPlugin.class);
        super.onCreate(savedInstanceState);
        // 提醒功能暂下线(见 notify.js NOTIFY_FEATURE_ON): 看门狗只在开关打开时挂
        if (getSharedPreferences("liferpg_reminder", MODE_PRIVATE).getBoolean("on", false)) {
            WorkManager.getInstance(getApplicationContext()).enqueueUniquePeriodicWork(
                    "liferpg_reminder_watch",
                    androidx.work.ExistingPeriodicWorkPolicy.KEEP,
                    new PeriodicWorkRequest.Builder(ReminderWatchWorker.class, 15, TimeUnit.MINUTES).build());
        }
    }
}
