# Capacitor ve AdMob'un bozulmaması için gerekli kurallar
-keep public class com.getcapacitor.** { *; }
-keep public class * extends com.getcapacitor.Plugin
-keep public class * extends com.getcapacitor.BridgeActivity
-keep class com.getcapacitor.Bridge { *; }
-keep class com.getcapacitor.MessageHandler { *; }

-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.ads.** { *; }

-keepattributes JavascriptInterface
-keepattributes *Annotation*
-keep class * {
    @android.webkit.JavascriptInterface <methods>;
}
