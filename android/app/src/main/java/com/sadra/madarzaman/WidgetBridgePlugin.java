package com.sadra.madarzaman;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    private static final String PREFS_NAME = "CapacitorStorage";
    private static final String KEY_WIDGET_SUMMARY = "widget_summary";

    @PluginMethod
    public void updateWidget(PluginCall call) {
        String summaryJson = call.getString("summaryJson");
        if (summaryJson != null && !summaryJson.isEmpty()) {
            SharedPreferences prefs =
                getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_WIDGET_SUMMARY, summaryJson).apply();
        }

        MadarZamanWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }
}
