package gr.mpataries.eu;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import org.json.JSONObject;

public class MainActivity extends Activity {
  static volatile boolean active;

  private WebView web;
  private Bridge bridge;
  private boolean ready;
  private String pending;
  private final Handler h = new Handler(Looper.getMainLooper());
  /** Αν μια ενημέρωση δεν δείξει την πρώτη οθόνη σε 15 δευτερόλεπτα, γυρίζουμε στην προηγούμενη. */
  private final Runnable guard = new Runnable() { public void run() { if (web != null && Update.unproven(MainActivity.this)) { Update.back(MainActivity.this, "δεν άνοιξε"); rebuild(); } } };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    active = true;
    RefreshJob.stopRunning();
    Store.jobWrote = false;
    Note.channel(this);
    boolean d = Bridge.dark(this);
    getWindow().getDecorView().setBackgroundColor(d ? 0xFF101B2E : 0xFFEEF1F5);
    bars(d);
    pending = idOf(getIntent());
    build();
    RefreshJob.schedule(this, hours());
  }

  private void build() {
    ready = false;
    web = new WebView(this);
    web.setBackgroundColor(Bridge.dark(this) ? 0xFF101B2E : 0xFFEEF1F5);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    bridge = new Bridge(this, this, null);
    bridge.attach(web);
    Web.setup(this, web, bridge, true, new Web.Gone() { public void gone() { rebuild(); } });
    setContentView(web);
    web.loadUrl(Web.BASE + "index.html");
    h.removeCallbacks(guard);
    if (Update.unproven(this)) h.postDelayed(guard, 15000);
  }

  void alive() { h.removeCallbacks(guard); }

  /** Ανοίγει ξανά την οθόνη από την αρχή, π.χ. με τη νέα έκδοση. */
  void rebuild() {
    if (isFinishing() || isDestroyed()) return;
    drop();
    build();
    ready = true;
  }

  private void drop() {
    h.removeCallbacks(guard);
    if (bridge != null) bridge.kill();
    if (web != null) { setContentView(new View(this)); web.destroy(); web = null; }
  }

  private int hours() {
    try { return new JSONObject(Store.load(this, "state.json")).getJSONObject("settings").optInt("everyH", 12); } catch (Exception e) { return 12; }
  }

  private static String idOf(Intent i) { String s = i == null ? null : i.getStringExtra("id"); return s == null || s.isEmpty() ? null : s; }

  private void openPending() {
    if (pending == null) return;
    String q = JSONObject.quote(pending);
    pending = null;
    /* Η σελίδα μπορεί να μην έχει φορτώσει ακόμα */
    bridge.js("(function f(n){if(window.App)App.open(" + q + ");else if(n)setTimeout(function(){f(n-1)},150)})(40)");
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); pending = idOf(i); openPending(); }

  @Override protected void onResume() {
    super.onResume();
    active = true;
    RefreshJob.stopRunning();
    web.onResume();
    if (ready) { bridge.js("window.App&&App.resume(" + Store.jobWrote + ")"); Store.jobWrote = false; }
    ready = true;
    openPending();
  }

  @Override protected void onPause() { bridge.js("window.App&&App.pause()"); super.onPause(); }
  @Override protected void onStop() { active = false; h.removeCallbacks(guard); super.onStop(); }
  @Override protected void onStart() { super.onStart(); active = true; }
  @Override protected void onDestroy() { active = false; Bridge.uiBusySince = 0; drop(); super.onDestroy(); }

  /** Το «πίσω» πάει πάντα στην προηγούμενη οθόνη. Κλείνει μόνο από την πρώτη οθόνη, με δεύτερο πάτημα. */
  @Override public void onBackPressed() {
    if (web == null) { finish(); return; }
    web.evaluateJavascript("window.App?App.back():'exit'", new ValueCallback<String>() {
      public void onReceiveValue(String v) { if ("\"exit\"".equals(v)) moveTaskToBack(true); }
    });
  }

  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); bridge.js("window.App&&App.sys(" + Bridge.dark(this) + ")"); }

  void bars(boolean d) {
    Window w = getWindow();
    int c = d ? 0xFF18263D : 0xFFFFFFFF;
    w.setStatusBarColor(c);
    w.setNavigationBarColor(c);
    int f = d ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
    w.getDecorView().setSystemUiVisibility(f);
  }

  void askNotif() {
    if (Note.allowed(this)) { bridge.js("App.notif(true)"); return; }
    SharedPreferences p = getSharedPreferences("app", MODE_PRIVATE);
    String perm = "android.permission.POST_NOTIFICATIONS";
    if (Build.VERSION.SDK_INT >= 33 && (!p.getBoolean("asked", false) || shouldShowRequestPermissionRationale(perm))) {
      p.edit().putBoolean("asked", true).apply();
      requestPermissions(new String[] {perm}, 1);
      return;
    }
    try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); } catch (Exception e) { }
  }

  @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) { bridge.js("window.App&&App.notif(" + Note.allowed(this) + ")"); }
}
