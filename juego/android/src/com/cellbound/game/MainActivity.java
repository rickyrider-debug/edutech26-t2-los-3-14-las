package com.cellbound.game;

import android.app.Activity;
import android.content.Context;
import android.net.wifi.WifiManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * CELLBOUND para Android: muestra el juego HTML5 (assets/www) a pantalla completa en horizontal.
 * El teclado físico y los mandos (Xbox y compatibles) llegan al juego a través del WebView
 * (eventos de teclado y Gamepad API).
 */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(18, 10, 4));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // guardado de la partida (localStorage)
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.loadUrl("file:///android_asset/www/index.html");
        setContentView(web);
        web.requestFocus();
        hideSystemBars();
    }

    /** Puente para que el juego pueda cerrar la aplicación desde el menú "Salir". */
    public class Bridge {
        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() { public void run() { finish(); } });
        }
        @JavascriptInterface
        public boolean isApp() { return true; }

        // ---- AULA EN VIVO por Wi-Fi (v2.12): ver LanServer.java ----
        @JavascriptInterface
        public String lanServe(String infoJson, String classId) {
            try {
                if (mcLock == null) { WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE); if (wm != null) { mcLock = wm.createMulticastLock("cellbound-aula"); mcLock.setReferenceCounted(false); } }
                if (mcLock != null && !mcLock.isHeld()) mcLock.acquire(); // para recibir las búsquedas de los estudiantes
            } catch (Exception e) { }
            return lan.serve(LanServer.PORT, infoJson, classId);
        }
        @JavascriptInterface
        public void lanStop() { lan.stop(); try { if (mcLock != null && mcLock.isHeld()) mcLock.release(); } catch (Exception e) { } }
        @JavascriptInterface
        public String lanBeats() { return lan.beatsJson(); }
        @JavascriptInterface
        public void lanFind(String classId) { lan.find(classId); }
        @JavascriptInterface
        public String lanFound() { return lan.foundJson(); }
        @JavascriptInterface
        public void lanSend(String host, int port, String key, String body) { lan.send(host, port, key, body); }
        @JavascriptInterface
        public String lanSendState() { return lan.sendState(); }
        @JavascriptInterface
        public String lanIps() { return LanServer.localIps().toString(); }
    }

    private final LanServer lan = new LanServer();
    private WifiManager.MulticastLock mcLock;



    private void hideSystemBars() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    // Botón "Atrás" de Android = pausa / volver en los menús del juego
    @Override
    public void onBackPressed() {
        if (web != null && Build.VERSION.SDK_INT >= 19) {
            web.evaluateJavascript("(function(){try{CB.Input.pulse('pause');CB.Input.pulse('back');}catch(e){}})()", null);
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        // Botón B del mando se interpreta como "Atrás" por el sistema: lo dejamos llegar al juego
        if (event.getKeyCode() == KeyEvent.KEYCODE_BUTTON_B && web != null) return web.dispatchKeyEvent(event);
        return super.dispatchKeyEvent(event);
    }

    @Override
    protected void onPause() {
        if (web != null) {
            if (Build.VERSION.SDK_INT >= 19) web.evaluateJavascript("(function(){try{CB.Save.save();var s=CB.Engine.scene;if(s&&s.state==='play')s.paused=true;}catch(e){}})()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        hideSystemBars();
    }

    @Override
    protected void onDestroy() {
        lan.stop();
        try { if (mcLock != null && mcLock.isHeld()) mcLock.release(); } catch (Exception e) { }
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
