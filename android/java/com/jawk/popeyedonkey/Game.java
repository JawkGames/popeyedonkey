package com.jawk.popeyedonkey;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.util.concurrent.atomic.AtomicBoolean;
import androidx.annotation.NonNull;
import androidx.webkit.WebViewAssetLoader;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

// WebView shell: immersive full screen, screen kept on, back key to the game, Google UMP
// consent (GDPR/US states) before any ad request, and an AdMob bridge (window.JawkAds)
// for interstitial, rewarded and rewarded-interstitial ads.
public class Game extends Activity {
    static final String INTERSTITIAL = BuildConfig.INTERSTITIAL, REWARDED_INTERSTITIAL = BuildConfig.REWARDED_INTERSTITIAL, REWARDED = BuildConfig.REWARDED;
    // The game files are served from the package under a normal https address, so fetch() and storage work.
    static final String HOME = "https://appassets.androidplatform.net/assets/index.html";

    // A loaded ad expires after an hour: an unused one is replaced a little earlier.
    static final long AD_LIFE = 55 * 60 * 1000, RETRY = 30 * 1000;

    private WebView view;
    // Written on the UI thread, also read by the JavaScript bridge.
    private volatile InterstitialAd interstitial;
    private volatile RewardedAd rewarded;
    private volatile RewardedInterstitialAd rewardedInterstitial;
    private boolean earned;
    private ConsentInformation consent;
    private final AtomicBoolean adsStarted = new AtomicBoolean(false);

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28)
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        view = new WebView(this);
        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // localStorage: save game
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " JawkNative");
        view.addJavascriptInterface(new Bridge(), "JawkAds");
        // The system may kill the page's process while the app is in the background: start again
        // (the save is on disk) instead of crashing.
        WebViewAssetLoader files = new WebViewAssetLoader.Builder().addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        view.setBackgroundColor(0xff0c2438);
        view.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        view.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                return files.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                recreate();
                return true;
            }
        });
        setContentView(view);
        immersive();
        view.loadUrl(HOME);
        // Android 13+: back gesture through OnBackInvokedCallback (onBackPressed is not called
        // for apps targeting Android 16).
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        // Consent first (shows Google's form only where the law needs it), then ads.
        consent = UserMessagingPlatform.getConsentInformation(this);
        consent.requestConsentInfoUpdate(this, new ConsentRequestParameters.Builder().build(),
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(this, formError -> startAds()),
            requestError -> startAds());
        startAds(); // consent from an earlier session is enough to start right away
    }

    private void startAds() {
        if (!consent.canRequestAds() || adsStarted.getAndSet(true)) return;
        MobileAds.initialize(this, status -> {
            loadInterstitial();
            loadRewarded();
            loadRewardedInterstitial();
        });
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(5894);
    }

    @Override
    public void onWindowFocusChanged(boolean active) {
        super.onWindowFocusChanged(active);
        if (active) immersive();
    }

    @Override
    protected void onPause() {
        super.onPause();
        view.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        view.onResume();
        immersive();
    }

    @Override
    protected void onDestroy() {
        view.destroy();
        super.onDestroy();
    }

    // Back key: the game closes panels / pauses; on the main menu it answers false and the app closes.
    private void back() {
        view.evaluateJavascript("window.onBack ? window.onBack() : false", v -> {
            if (!"true".equals(v)) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    // ---- Ads ------------------------------------------------------------------------------
    private AdRequest request() {
        return new AdRequest.Builder().build();
    }

    private void loadInterstitial() {
        InterstitialAd.load(this, INTERSTITIAL, request(), new InterstitialAdLoadCallback() {
            @Override public void onAdLoaded(@NonNull InterstitialAd ad) { interstitial = ad; later(AD_LIFE, () -> { if (interstitial == ad) loadInterstitial(); }); }
            @Override public void onAdFailedToLoad(@NonNull LoadAdError e) { interstitial = null; later(RETRY, Game.this::loadInterstitial); }
        });
    }

    private void loadRewarded() {
        RewardedAd.load(this, REWARDED, request(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(@NonNull RewardedAd ad) { rewarded = ad; later(AD_LIFE, () -> { if (rewarded == ad) loadRewarded(); }); }
            @Override public void onAdFailedToLoad(@NonNull LoadAdError e) { rewarded = null; later(RETRY, Game.this::loadRewarded); }
        });
    }

    private void loadRewardedInterstitial() {
        RewardedInterstitialAd.load(this, REWARDED_INTERSTITIAL, request(), new RewardedInterstitialAdLoadCallback() {
            @Override public void onAdLoaded(@NonNull RewardedInterstitialAd ad) { rewardedInterstitial = ad; later(AD_LIFE, () -> { if (rewardedInterstitial == ad) loadRewardedInterstitial(); }); }
            @Override public void onAdFailedToLoad(@NonNull LoadAdError e) { rewardedInterstitial = null; later(RETRY, Game.this::loadRewardedInterstitial); }
        });
    }

    private void later(long ms, Runnable r) {
        view.postDelayed(() -> { if (!isDestroyed()) r.run(); }, ms);
    }

    private void done(String kind, boolean granted) {
        if (isDestroyed()) return;
        view.post(() -> view.evaluateJavascript("window.__adDone && window.__adDone('" + kind + "'," + granted + ")", null));
        immersive();
    }

    private FullScreenContentCallback after(String kind, Runnable reload) {
        return new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() { done(kind, earned || kind.equals("interstitial")); reload.run(); }
            @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError e) { done(kind, kind.equals("interstitial")); reload.run(); }
        };
    }

    private boolean show(String kind) {
        earned = false;
        switch (kind) {
            case "interstitial":
                if (interstitial == null) return false;
                interstitial.setFullScreenContentCallback(after(kind, this::loadInterstitial));
                interstitial.show(this);
                interstitial = null;
                return true;
            case "rewarded":
                if (rewarded == null) return false;
                rewarded.setFullScreenContentCallback(after(kind, this::loadRewarded));
                rewarded.show(this, reward -> earned = true);
                rewarded = null;
                return true;
            case "rewardedInterstitial":
                if (rewardedInterstitial == null) return false;
                rewardedInterstitial.setFullScreenContentCallback(after(kind, this::loadRewardedInterstitial));
                rewardedInterstitial.show(this, reward -> earned = true);
                rewardedInterstitial = null;
                return true;
        }
        return false;
    }

    private boolean ready(String kind) {
        switch (kind) {
            case "interstitial": return interstitial != null;
            case "rewarded": return rewarded != null;
            case "rewardedInterstitial": return rewardedInterstitial != null;
        }
        return false;
    }

    // Called from JavaScript (WebView thread): hop to the UI thread for the ad objects.
    class Bridge {
        @JavascriptInterface
        public boolean ready(String kind) {
            return Game.this.ready(kind);
        }

        // Privacy options (consent can be changed later): settings shows the button only if required.
        @JavascriptInterface
        public boolean privacyRequired() {
            return consent != null && consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
        }

        @JavascriptInterface
        public void privacy() {
            runOnUiThread(() -> UserMessagingPlatform.showPrivacyOptionsForm(Game.this, formError -> { startAds(); immersive(); }));
        }

        @JavascriptInterface
        public boolean show(String kind) {
            if (!ready(kind)) return false;
            runOnUiThread(() -> { if (!Game.this.show(kind)) done(kind, kind.equals("interstitial")); });
            return true;
        }
    }
}
