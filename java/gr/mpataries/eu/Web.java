package gr.mpataries.eu;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Στήνει τη σελίδα της εφαρμογής. Φορτώνει μόνο τα δικά μας αρχεία, τίποτα ξένο δεν τρέχει μέσα της. */
final class Web {
  static final String HOST = "appassets.androidplatform.net", BASE = "https://" + HOST + "/app/";

  interface Gone { void gone(); }

  @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
  static void setup(final Context cx, WebView w, Bridge b, boolean screen, final Gone gone) {
    /* Όλα τα αρχεία μιας εκκίνησης είναι από την ίδια έκδοση, ακόμα κι αν στο μεταξύ κατέβει νεότερη */
    final File dir = Update.open(cx, screen);
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setGeolocationEnabled(false);
    s.setSaveFormData(false);
    s.setSupportZoom(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    s.setTextZoom(Math.min(s.getTextZoom(), 118));
    Net.ua = WebSettings.getDefaultUserAgent(cx) + " MpatariesEU/1.1";
    Net.init(cx);
    w.addJavascriptInterface(b, "Native");
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
        Uri u = q.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String n = u.getLastPathSegment();
        try {
          if (n == null || !n.matches("[a-z0-9-]+\\.(html|js|css|woff2|txt|png|webmanifest)")) throw new Exception(n);
          InputStream in = dir != null && new File(dir, n).exists() ? Update.file(dir, n) : cx.getAssets().open(n);
          boolean bin = n.endsWith("woff2") || n.endsWith("png");
          String t = n.endsWith("html") ? "text/html" : n.endsWith("js") ? "text/javascript" : n.endsWith("css") ? "text/css" : n.endsWith("woff2") ? "font/woff2" : n.endsWith("png") ? "image/png" : n.endsWith("webmanifest") ? "application/manifest+json" : "text/plain";
          return new WebResourceResponse(t, bin ? null : "utf-8", in);
        } catch (Exception e) {
          Map<String, String> h = new HashMap<String, String>();
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
        if (HOST.equals(q.getUrl().getHost())) return false;
        open(cx, q.getUrl().toString());
        return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { gone.gone(); return true; }
    });
  }

  static void open(Context cx, String url) {
    Uri u = Uri.parse(url);
    if (!"https".equalsIgnoreCase(u.getScheme())) return;
    try { cx.startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { }
  }
}
