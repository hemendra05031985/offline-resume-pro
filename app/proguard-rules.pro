-keepattributes *Annotation*
-keepclassmembers class com.offlineresume.pro.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.offlineresume.pro.** { *; }
