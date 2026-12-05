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
        // 看门狗: 每15分钟重排闹钟(幂等), ROM 杀闹钟也能兜回
        WorkManager.getInstance(getApplicationContext()).enqueueUniquePeriodicWork(
                "liferpg_reminder_watch",
                androidx.work.ExistingPeriodicWorkPolicy.KEEP,
                new PeriodicWorkRequest.Builder(ReminderWatchWorker.class, 15, TimeUnit.MINUTES).build());
    }
}
