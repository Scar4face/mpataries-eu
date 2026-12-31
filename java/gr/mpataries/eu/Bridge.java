package gr.mpataries.eu;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Ό,τι μπορεί να ζητήσει η σελίδα από το κινητό. Υπάρχει ως «Native» μόνο στις δικές μας σελίδες. */
final class Bridge {
  private static final ExecutorService POOL = Executors.newFixedThreadPool(8);
  static volatile long uiBusySince;

  private final Context cx;
  private final MainActivity act;
  private final RefreshJob job;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final ConcurrentHashMap<Integer, Net.Reply> replies = new ConcurrentHashMap<Integer, Net.Reply>();
  private volatile WebView web;
  private volatile boolean dead;

  Bridge(Context cx, MainActivity act, RefreshJob job) { this.cx = cx.getApplicationContext(); this.act = act; this.job = job; }

  void attach(WebView w) { web = w; }
  void kill() { dead = true; web = null; replies.clear(); }

  void js(final String code) {
    ui.post(new Runnable() { public void run() { WebView w = web; if (!dead && w != null) w.evaluateJavascript(code, null); } });
  }

  @JavascriptInterface public void http(final int id, final String json) {
    POOL.execute(new Runnable() { public void run() { if (dead) return; Net.Reply r = Net.call(json); if (dead) return; replies.put(id, r); js("window.__net&&__net(" + id + ")"); } });
  }
  @JavascriptInterface public String meta(int id) {
    Net.Reply r = replies.get(id);
    JSONObject o = new JSONObject();
    try { if (r == null) o.put("error", "χάθηκε η απάντηση"); else if (r.error != null) o.put("error", r.error); else { o.put("status", r.status); o.put("url", r.url); o.put("headers", r.headers); } } catch (Exception e) { }
    return o.toString();
  }
  @JavascriptInterface public String body(int id) { Net.Reply r = replies.get(id); return r == null ? "" : r.text; }
  @JavascriptInterface public void done(int id) { replies.remove(id); }
  @JavascriptInterface public void sleep(final int id, int ms) { ui.postDelayed(new Runnable() { public void run() { js("window.__wake&&__wake(" + id + ")"); } }, Math.max(1, Math.min(ms, 60000))); }

  @JavascriptInterface public String load(String name) { return Store.load(cx, name); }
  @JavascriptInterface public void save(String name, String text) { if (text == null || dead) return; if (job != null) Store.jobWrote = true; Store.save(cx, name, text); }

  @JavascriptInterface public boolean isDark() { return dark(act != null ? act : cx); }
  static boolean dark(Context c) { return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }
  @JavascriptInterface public void bars(final boolean d) { if (act != null) ui.post(new Runnable() { public void run() { act.bars(d); } }); }
  @JavascriptInterface public void busy(boolean b) { uiBusySince = b ? System.currentTimeMillis() : 0; }

  @JavascriptInterface public boolean canNotif() { return Note.allowed(cx); }
  @JavascriptInterface public void askNotif() { if (act != null) ui.post(new Runnable() { public void run() { act.askNotif(); } }); }
  @JavascriptInterface public void notice(String json) { Note.show(cx, json); }

  @JavascriptInterface public void open(String url) { Web.open(act != null ? (Activity) act : cx, url); }
  @JavascriptInterface public void copy(final String t) {
    ui.post(new Runnable() { public void run() { try { ((ClipboardManager) cx.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Κουπόνι", t)); } catch (Exception e) { } } });
  }
  @JavascriptInterface public void schedule(int hours) { RefreshJob.schedule(cx, hours); }
  @JavascriptInterface public String info() {
    JSONObject o = new JSONObject();
    try { o.put("version", cx.getPackageManager().getPackageInfo(cx.getPackageName(), 0).versionName); o.put("sdk", android.os.Build.VERSION.SDK_INT); o.put("api", Update.API); } catch (Exception e) { }
    return o.toString();
  }
  @JavascriptInterface public void appSettings() {
    try { cx.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", cx.getPackageName(), null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { }
  }
  /** Κατεβάζει νεότερη έκδοση της σελίδας. Απαντά όπως κάθε αίτημα, με __net(id). */
  @JavascriptInterface public void webUpdate(final int id, final String manifest, final String base) {
    POOL.execute(new Runnable() { public void run() {
      if (dead) return;
      Net.Reply r = new Net.Reply();
      String bad = Update.fetch(cx, manifest, base);
      if (bad == null) { r.status = 200; r.text = "ok"; } else r.error = bad;
      if (dead) return;
      replies.put(id, r); js("window.__net&&__net(" + id + ")");
    } });
  }
  @JavascriptInterface public void booted(String v) { if (act != null) { Update.booted(cx, v); ui.post(new Runnable() { public void run() { act.alive(); } }); } }
  @JavascriptInterface public void reload() { if (act != null) ui.post(new Runnable() { public void run() { act.rebuild(); } }); }

  @JavascriptInterface public void bgDone(int n) { if (job != null) ui.post(new Runnable() { public void run() { job.end(false); } }); }
}
