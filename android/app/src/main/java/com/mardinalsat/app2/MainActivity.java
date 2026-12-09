package com.mardinalsat.app2;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JsResult;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.appcompat.app.AlertDialog;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Her gün saat 13:00 için bildirim kurma
        DailyNotificationScheduler.scheduleDailyNotification(this);
        
        // Android 13+ Bildirim izni kontrolü
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    1002
                );
            }
        }
    }

    @Override
    public void onStart() {
        super.onStart();
        WebView webView = this.getBridge().getWebView();
        if (webView != null) {
            WebSettings settings = webView.getSettings();
            
            // 1. Elle zoom yapabilme (pinch-to-zoom) desteği
            settings.setSupportZoom(true);
            settings.setBuiltInZoomControls(true);
            settings.setDisplayZoomControls(false); 
            settings.setUseWideViewPort(true);
            settings.setLoadWithOverviewMode(true);

            // 2. Mesaj kutularını (Alert) profesyonel ve SİYAH YAZILI hale getirme
            webView.setWebChromeClient(new BridgeWebChromeClient(this.getBridge()) {
                @Override
                public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                    if (MainActivity.this.isFinishing()) return true;

                    // Light tema ile yazının siyah görünmesi sağlandı
                    AlertDialog.Builder builder = new AlertDialog.Builder(MainActivity.this, androidx.appcompat.R.style.Theme_AppCompat_Light_Dialog_Alert);
                    builder.setTitle("Bilgilendirme"); 
                    
                    // Boş mesaj durumunda profesyonel metin göster
                    String finalMessage = message;
                    if (finalMessage == null || finalMessage.trim().isEmpty() || finalMessage.equals("✨")) {
                        finalMessage = "Mail veya şifrenizi yanlış girdiniz ✨";
                    }
                    
                    builder.setMessage(finalMessage);
                    builder.setPositiveButton("Tamam", (dialog, which) -> result.confirm());
                    builder.setCancelable(false);
                    builder.show();
                    return true;
                }
            });
        }
    }
}
