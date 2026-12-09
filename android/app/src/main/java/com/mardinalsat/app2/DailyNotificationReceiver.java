package com.mardinalsat.app2;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.util.Calendar;

public class DailyNotificationReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "daily_market_channel";
    public static final String CHANNEL_NAME = "Günlük İlan Hatırlatıcı";

    @Override
    public void onReceive(Context context, Intent intent) {
        showNotification(context);
    }

    public static void showNotification(Context context) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        NotificationManager notificationManager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (notificationManager == null) return;

        // Android 8.0+ Bildirim Kanalı Yapılandırması
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channel.setDescription("Hızlı Pazar günlük fırsat bildirimleri");
            notificationManager.createNotificationChannel(channel);
        }

        // Günün gününe göre dinamik ve dürüst pazarlama mesajı seçimi
        Calendar calendar = Calendar.getInstance();
        int dayOfWeek = calendar.get(Calendar.DAY_OF_WEEK);

        String title;
        String message;

        switch (dayOfWeek) {
            case Calendar.MONDAY:
                title = "Hızlı Pazar - Yeni Haftanın İlanları 🛍️";
                message = "Haftanın ilk günü eklenen en yeni ilanlara ve fırsatlara göz atın!";
                break;
            case Calendar.TUESDAY:
                title = "Hızlı Pazar - Elektronik & Telefon İlanları 📱";
                message = "Aradığınız telefon ve elektronik ürünlerin güncel ilanlarını inceleyin!";
                break;
            case Calendar.WEDNESDAY:
                title = "Hızlı Pazar - Vasıta & Araç İlanları 🚗";
                message = "Araç ve vasıta kategorisindeki güncel ilanları kaçırmayın, hemen kontrol edin!";
                break;
            case Calendar.THURSDAY:
                title = "Hızlı Pazar - Emlak & Gayrimenkul 🏡";
                message = "Bölgenizdeki güncel kiralık ve satılık emlak ilanlarına göz atın!";
                break;
            case Calendar.FRIDAY:
                title = "Hızlı Pazar - Hafta Sonu Fırsatları 🌟";
                message = "Hafta sonu gelmeden ihtiyacınız olan alım-satım ilanlarını keşfedin!";
                break;
            case Calendar.SATURDAY:
                title = "Hızlı Pazar - Hafta Sonu Alışverişi 🛒";
                message = "Popüler ve yeni eklenen ilanları kaçırmayın, fırsatları değerlendirin!";
                break;
            case Calendar.SUNDAY:
                title = "Hızlı Pazar - Pazar Gününün Popüler İlanları 📌";
                message = "Yakınınızdaki güncel alım-satım ilanlarını keyifle inceleyin!";
                break;
            default:
                title = "Hızlı Pazar - İlanları Keşfedin 🛍️";
                message = "Yakınınızdaki güncel alım-satım ilanlarına göz atın!";
                break;
        }

        // Bildirime tıklandığında uygulamayı açma Intent'i
        Intent openAppIntent = new Intent(context, MainActivity.class);
        openAppIntent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            0,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(message))
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT);

        notificationManager.notify(1002, builder.build());
    }
}
