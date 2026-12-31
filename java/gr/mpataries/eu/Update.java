package gr.mpataries.eu;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import org.json.JSONObject;

/**
 * Ενημερώσεις χωρίς νέο APK. Κατεβάζει τα αρχεία της σελίδας, ελέγχει ένα ένα ότι ήρθαν σωστά και τα ανοίγει στην επόμενη εκκίνηση.
 * Αν μια ενημέρωση δεν ανοίξει σωστά, γυρίζει μόνη της στην προηγούμενη. Δέχεται αρχεία μόνο από τη σελίδα της εφαρμογής.
 */
final class Update {
  static final int API = 2;
  /** Οι μόνες διευθύνσεις από όπου μπορεί να έρθει κώδικας. */
  private static final String[] FROM = {"https://scar4face.github.io/mpataries-eu/", "https://raw.githubusercontent.com/Scar4face/mpataries-eu/"};
  private static final String[] NEED = {"index.html", "bg.html", "app.js", "app.css", "engine.js", "bridge.js", "shops.js", "seed.js", "config.js", "version.js", "bg.js"};

  private static SharedPreferences p(Context cx) { return cx.getSharedPreferences("web", Context.MODE_PRIVATE); }
  private static File root(Context cx) { return new File(cx.getFilesDir(), "web"); }
  private static File dir(Context cx, long v) { return new File(root(cx), String.valueOf(v)); }

  /** Η έκδοση που είναι μέσα στο APK. */
  static long bundled(Context cx) {
    try {
      InputStream in = cx.getAssets().open("version.txt");
      String s = new String(all(in), "UTF-8").trim();
      return Long.parseLong(s);
    } catch (Exception e) { return 0; }
  }

  /** Ο φάκελος που θα ανοίξει τώρα η εφαρμογή, ή null για τα αρχεία του APK. */
  static synchronized File open(Context cx, boolean screen) {
    SharedPreferences s = p(cx);
    long cur = s.getLong("cur", 0), prev = s.getLong("prev", 0), base = bundled(cx);
    if (cur != 0 && cur <= base) { s.edit().clear().putLong("bad", s.getLong("bad", 0)).apply(); wipe(root(cx)); return null; }
    if (cur == 0) return null;
    if (!whole(dir(cx, cur))) { back(cx, "λείπουν αρχεία"); return fallback(cx); }
    if (s.getBoolean("ok", false)) return dir(cx, cur);
    /* Μια νέα έκδοση τη δοκιμάζει πρώτα η οθόνη. Το παρασκήνιο μένει στην προηγούμενη μέχρι να ανοίξει μία φορά σωστά. */
    if (!screen) return prev > base && whole(dir(cx, prev)) ? dir(cx, prev) : null;
    int n = s.getInt("tries", 0) + 1;
    if (n > 3) { back(cx, "δεν άνοιξε"); return fallback(cx); }
    s.edit().putInt("tries", n).commit();
    return dir(cx, cur);
  }

  private static File fallback(Context cx) {
    long c = p(cx).getLong("cur", 0);
    return c > bundled(cx) && whole(dir(cx, c)) ? dir(cx, c) : null;
  }

  /** Η τρέχουσα δεν δούλεψε: επιστροφή στην προηγούμενη και δεν ξανακατεβαίνει. */
  static synchronized void back(Context cx, String why) {
    SharedPreferences s = p(cx);
    long cur = s.getLong("cur", 0), prev = s.getLong("prev", 0);
    android.util.Log.w("mpataries", "update " + cur + ": " + why);
    s.edit().putLong("bad", cur).putLong("cur", prev).putLong("prev", 0).putBoolean("ok", prev != 0).putInt("tries", 0).commit();
    if (cur != 0) wipe(dir(cx, cur));
  }

  static synchronized boolean unproven(Context cx) { SharedPreferences s = p(cx); return s.getLong("cur", 0) != 0 && !s.getBoolean("ok", false); }

  /** Η σελίδα άνοιξε σωστά. Τώρα μπορούν να σβηστούν οι παλιές. */
  static synchronized void booted(Context cx, String v) {
    SharedPreferences s = p(cx);
    long cur = s.getLong("cur", 0);
    if (cur == 0 || !String.valueOf(cur).equals(v) || s.getBoolean("ok", false)) return;
    s.edit().putBoolean("ok", true).putInt("tries", 0).commit();
    File[] fs = root(cx).listFiles();
    if (fs != null) for (File f : fs) if (!f.getName().equals(v) && !f.getName().equals(String.valueOf(s.getLong("prev", 0)))) wipe(f);
  }

  /** Κατεβάζει μια έκδοση. Επιστρέφει null αν όλα πήγαν καλά, αλλιώς τον λόγο. */
  static String fetch(Context cx, String manifest, String base) {
    boolean ok = false;
    for (String f : FROM) if (base != null && base.startsWith(f)) ok = true;
    if (!ok) return "άγνωστη πηγή";
    File tmp = new File(root(cx), "new");
    try {
      JSONObject m = new JSONObject(manifest), files = m.getJSONObject("files");
      long v = m.getLong("v");
      SharedPreferences s = p(cx);
      if (m.optInt("api", 1) > API) return "θέλει νέο APK";
      if (v <= bundled(cx) || v == s.getLong("bad", 0)) return "δεν χρειάζεται";
      if (v == s.getLong("cur", 0)) return null;
      List<String> names = new ArrayList<String>();
      Iterator<String> it = files.keys();
      while (it.hasNext()) { String n = it.next(); if (!n.matches("[a-z0-9-]{1,40}\\.(html|js|css)")) return "άγνωστο αρχείο"; names.add(n); }
      for (String n : NEED) if (!names.contains(n)) return "λείπει το " + n;
      wipe(tmp);
      if (!tmp.mkdirs()) return "δεν γράφεται";
      long total = 0;
      for (String n : names) {
        String want = files.getString(n);
        byte[] d = Net.bytes(base + n + "?h=" + want.substring(0, 10), 4 * 1024 * 1024);
        if (!want.equals(sha(d))) return "δεν ήρθε σωστά το " + n;
        total += d.length;
        if (total > 12L * 1024 * 1024) return "πολύ μεγάλη";
        FileOutputStream o = new FileOutputStream(new File(tmp, n));
        o.write(d); o.getFD().sync(); o.close();
      }
      synchronized (Update.class) {
        File to = dir(cx, v);
        wipe(to);
        if (!tmp.renameTo(to)) return "δεν γράφεται";
        long cur = s.getLong("cur", 0), prev = s.getBoolean("ok", false) ? cur : s.getLong("prev", 0);
        if (cur != 0 && cur != prev) wipe(dir(cx, cur));
        s.edit().putLong("cur", v).putLong("prev", prev).putBoolean("ok", false).putInt("tries", 0).commit();
      }
      return null;
    } catch (Exception e) { return "δίκτυο: " + e.getClass().getSimpleName(); } finally { wipe(tmp); }
  }

  private static boolean whole(File d) { for (String n : NEED) if (new File(d, n).length() < 10) return false; return true; }

  static byte[] all(InputStream in) throws Exception {
    ByteArrayOutputStream o = new ByteArrayOutputStream(65536);
    byte[] b = new byte[32768];
    int n;
    while ((n = in.read(b)) > 0) o.write(b, 0, n);
    in.close();
    return o.toByteArray();
  }

  static String sha(byte[] d) throws Exception {
    StringBuilder b = new StringBuilder();
    for (byte x : MessageDigest.getInstance("SHA-256").digest(d)) b.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16));
    return b.toString();
  }

  private static void wipe(File f) { File[] a = f.listFiles(); if (a != null) for (File x : a) wipe(x); f.delete(); }

  static InputStream file(File dir, String name) throws Exception { return new FileInputStream(new File(dir, name)); }
}
