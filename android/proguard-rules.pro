# JavaScript bridge methods are called by name from the WebView.
-keepclassmembers class com.jawk.popeyedonkey.Game$Bridge { @android.webkit.JavascriptInterface <methods>; }
-keepattributes JavascriptInterface
