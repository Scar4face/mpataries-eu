package gr.mpataries.eu;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;

/** Όλα μένουν στο κινητό, σε ένα αρχείο. Γράφεται πρώτα δίπλα και μετά αλλάζει όνομα, για να μη χαλάσει αν κλείσει στη μέση. */
final class Store {
  static volatile boolean jobWrote;

  static synchronized String load(Context cx, String name) {
    File f = new File(cx.getFilesDir(), safe(name));
    if (!f.exists()) return "";
    try {
      FileInputStream in = new FileInputStream(f);
      ByteArrayOutputStream o = new ByteArrayOutputStream((int) f.length() + 16);
      byte[] b = new byte[32768];
      int n;
      while ((n = in.read(b)) > 0) o.write(b, 0, n);
      in.close();
      return new String(o.toByteArray(), "UTF-8");
    } catch (Exception e) { return ""; }
  }

  static synchronized void save(Context cx, String name, String text) {
    try {
      File dir = cx.getFilesDir(), f = new File(dir, safe(name)), t = new File(dir, "tmp.json"), k = new File(dir, "state.bak");
      FileOutputStream o = new FileOutputStream(t);
      o.write(text.getBytes("UTF-8"));
      o.getFD().sync();
      o.close();
      if (t.length() < 20) return;
      if (f.exists()) { k.delete(); f.renameTo(k); }
      t.renameTo(f);
    } catch (Exception e) { android.util.Log.w("mpataries", "save", e); }
  }

  private static String safe(String n) { return "state.bak".equals(n) ? "state.bak" : "state.json"; }
}
