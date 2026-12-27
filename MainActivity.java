package com.finmate.pro;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class MainActivity extends AppCompatActivity {
    public static final String CHANNEL_ID = "finmate_alarms_channel";
    public static final String PREFS_NAME = "FinMateAlarmPrefs";
    public static final String KEY_ALARMS_JSON = "alarms_json";
    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannel();
        requestNotificationPermission();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new AlarmBridge(this), "AndroidAlarm");
        webView.loadUrl("file:///android_asset/index.html");
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "FinMate Due & Custom Alarms",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Alerts for Due Date (9 AM / 6 PM), PNR and Custom Alarms");
            channel.enableVibration(true);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this,
                        new String[]{Manifest.permission.POST_NOTIFICATIONS}, 101);
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public static void scheduleAlarmsFromJson(Context context, String jsonStr) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_ALARMS_JSON, jsonStr).apply();

            JSONArray arr = new JSONArray(jsonStr);
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            long now = System.currentTimeMillis();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.getJSONObject(i);
                boolean dismissed = obj.optBoolean("dismissed", false);
                String id = obj.optString("id", "alarm_" + i);
                int reqCode = Math.abs(id.hashCode());

                Intent intent = new Intent(context, AlarmReceiver.class);
                intent.putExtra("title", obj.optString("title", "FinMate Alarm"));
                intent.putExtra("desc", obj.optString("description", "Reminder alert!"));
                intent.putExtra("reqCode", reqCode);

                PendingIntent pi = PendingIntent.getBroadcast(
                        context, reqCode, intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );

                if (dismissed) {
                    am.cancel(pi);
                    continue;
                }

                long triggerMs = parseIsoTime(obj.optString("triggerTime", ""));
                if (triggerMs <= now) continue;

                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, triggerMs, pi);
                    }
                } catch (SecurityException se) {
                    am.set(AlarmManager.RTC_WAKEUP, triggerMs, pi);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private static long parseIsoTime(String iso) {
        if (iso == null || iso.isEmpty()) return 0;
        String[] patterns = {
                "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
                "yyyy-MM-dd'T'HH:mm:ss'Z'"
        };
        for (String p : patterns) {
            try {
                SimpleDateFormat sdf = new SimpleDateFormat(p, Locale.US);
                sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
                Date d = sdf.parse(iso);
                if (d != null) return d.getTime();
            } catch (Exception ignored) {}
        }
        return 0;
    }

    public static class AlarmBridge {
        private final Context context;

        public AlarmBridge(Context context) {
            this.context = context;
        }

        @JavascriptInterface
        public void syncAlarms(String alarmsJson) {
            scheduleAlarmsFromJson(context, alarmsJson);
        }
    }
}
