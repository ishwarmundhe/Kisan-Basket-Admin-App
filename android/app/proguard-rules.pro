# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.

# Firebase Cloud Messaging
-keepattributes *Annotation*
-dontwarn com.google.firebase.**
-keep class com.google.firebase.** { *; }
-keep class io.invertase.firebase.** { *; }
-dontwarn io.invertase.firebase.**

# Notifee
-keep class app.notifee.** { *; }
-keep interface app.notifee.** { *; }
-dontwarn app.notifee.**

# React Native Keyboard Controller
-keep class com.reactnativekeyboardcontroller.** { *; }
-dontwarn com.reactnativekeyboardcontroller.**
