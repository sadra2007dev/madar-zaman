package com.sadra.madarzaman;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class MadarZamanWidgetProvider extends AppWidgetProvider {

    private static final String PREFS_NAME = "CapacitorStorage";
    private static final String KEY_WIDGET_SUMMARY = "widget_summary";
    private static final char[] PERSIAN_DIGITS = {
        '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        ComponentName componentName = new ComponentName(context, MadarZamanWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(componentName);
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateAppWidget(context, manager, id);
            }
            Intent updateIntent = new Intent(context, MadarZamanWidgetProvider.class);
            updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            updateIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            context.sendBroadcast(updateIntent);
        }
    }

    private static void updateAppWidget(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId
    ) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_madar_zaman);

        String jalaliDate = "امروز";
        String remainingCapacity = "۱۶ ساعت آزاد";
        int completedCount = 0;
        int totalCount = 0;
        String nextTaskTitle = "همه کارهای امروز انجام شد ✨";
        String nextTaskTime = "";

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String rawJson = prefs.getString(KEY_WIDGET_SUMMARY, null);
        if (rawJson != null && !rawJson.isEmpty()) {
            try {
                JSONObject json = new JSONObject(rawJson);
                jalaliDate = json.optString("jalaliDate", jalaliDate);
                remainingCapacity = json.optString("remainingCapacity", remainingCapacity);
                completedCount = json.optInt("completedCount", 0);
                totalCount = json.optInt("totalCount", 0);
                nextTaskTitle = json.optString("nextTaskTitle", nextTaskTitle);
                nextTaskTime = json.optString("nextTaskTime", "");
            } catch (Exception ignored) {
                // Keep clean default values on malformed JSON
            }
        }

        views.setTextViewText(R.id.widget_jalali_date, jalaliDate);
        views.setTextViewText(R.id.widget_next_task_title, nextTaskTitle);
        views.setTextViewText(R.id.widget_remaining_capacity, remainingCapacity);

        if (nextTaskTime == null || nextTaskTime.isEmpty()) {
            views.setViewVisibility(R.id.widget_next_task_time, View.GONE);
        } else {
            views.setViewVisibility(R.id.widget_next_task_time, View.VISIBLE);
            views.setTextViewText(R.id.widget_next_task_time, nextTaskTime);
        }

        String ratio =
            toPersianDigits(completedCount) + "/" + toPersianDigits(totalCount) + " انجام‌شده";
        views.setTextViewText(R.id.widget_completion_ratio, ratio);

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    private static String toPersianDigits(int number) {
        String raw = String.valueOf(Math.max(0, number));
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch >= '0' && ch <= '9') {
                sb.append(PERSIAN_DIGITS[ch - '0']);
            } else {
                sb.append(ch);
            }
        }
        return sb.toString();
    }
}
