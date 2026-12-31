package gr.mpataries.eu;

import android.content.Context;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.Charset;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;

/** Τα αιτήματα προς τα καταστήματα. Κάθε έλεγχος μπαταρίας έχει δικά του cookies, άρα δικό του άδειο καλάθι. */
final class Net {
  static final class Reply { int status; String url = ""; String error; JSONObject headers = new JSONObject(); String text = ""; }

  static volatile String ua = "Mozilla/5.0 (Linux; Android 14) MpatariesEU/1.1";
  private static final int MAX = 16 * 1024 * 1024;
  /** καλάθι -> (όνομα@σελίδα -> τιμή). Κρατάμε τα 160 πιο πρόσφατα. */
  private static final Map<String, Map<String, String>> JARS = new LinkedHashMap<String, Map<String, String>>(64, 0.75f, true) {
    @Override protected boolean removeEldestEntry(Map.Entry<String, Map<String, String>> e) { return size() > 160; }
  };

  /** Από το Android 14 υπάρχει έτοιμο δίκτυο του Chromium (HTTP/2 και HTTP/3). Αλλιώς χρησιμοποιούμε το κλασικό. */
  private static volatile Object engine;
  private static volatile int strikes = Build.VERSION.SDK_INT >= 34 ? 0 : 9;
  private static final ScheduledExecutorService GUARD = Executors.newSingleThreadScheduledExecutor();

  static synchronized void init(Context cx) {
    if (engine != null || strikes > 3) return;
    try { engine = Engine34.make(cx.getApplicationContext()); } catch (Throwable t) { strikes = 9; }
  }

  static Reply call(String json) {
    boolean fast = engine != null && strikes <= 3;
    Reply r = once(json, !fast);
    if (fast && r.error != null && json.contains("\"m\":\"GET\"")) {
      /* Αν αποτύχει το νέο δίκτυο αλλά δουλέψει το κλασικό, μετά από λίγες φορές μένουμε στο κλασικό */
      Reply c = once(json, true);
      if (c.error == null) { strikes++; return c; }
    }
    return r;
  }

  private static HttpURLConnection connect(URL u, boolean classic) throws Exception {
    if (!classic) { try { return (HttpURLConnection) Engine34.open(engine, u); } catch (Throwable t) { strikes = 9; } }
    return (HttpURLConnection) u.openConnection();
  }

  private static Reply once(String json, boolean classic) {
    Reply r = new Reply();
    try {
      JSONObject q = new JSONObject(json);
      String method = q.optString("m", "GET"), url = q.getString("u"), jar = q.optString("j", "x");
      String body = q.isNull("b") ? null : q.optString("b", null);
      JSONObject hs = q.optJSONObject("h");
      boolean slow = q.optInt("s", 0) == 1;
      for (int hop = 0; hop < 6; hop++) {
        URL u = new URL(url);
        if (!"https".equalsIgnoreCase(u.getProtocol())) throw new Exception("μόνο https");
        final HttpURLConnection c = connect(u, classic);
        ScheduledFuture<?> g = GUARD.schedule(new Runnable() { public void run() { try { c.disconnect(); } catch (Throwable t) { } } }, slow ? 68 : 38, TimeUnit.SECONDS);
        try {
          c.setInstanceFollowRedirects(false);
          c.setUseCaches(false);
          c.setConnectTimeout(slow ? 25000 : 12000);
          c.setReadTimeout(slow ? 50000 : 25000);
          c.setRequestMethod(method);
          c.setRequestProperty("User-Agent", ua);
          c.setRequestProperty("Accept-Language", "en-US,en;q=0.9,el;q=0.8");
          Map<String, String> ck = new LinkedHashMap<String, String>();
          if (hs != null) {
            Iterator<String> it = hs.keys();
            while (it.hasNext()) {
              String k = it.next(), v = hs.optString(k, "");
              if ("cookie".equalsIgnoreCase(k)) { for (String p : v.split(";")) { int i = p.indexOf('='); if (i > 0) ck.put(p.substring(0, i).trim(), p.substring(i + 1).trim()); } }
              else c.setRequestProperty(k, v);
            }
          }
          readCookies(jar, u.getHost(), ck);
          if (!ck.isEmpty()) {
            StringBuilder b = new StringBuilder();
            for (Map.Entry<String, String> e : ck.entrySet()) { if (b.length() > 0) b.append("; "); b.append(e.getKey()).append('=').append(e.getValue()); }
            c.setRequestProperty("Cookie", b.toString());
          }
          if (body != null && !"GET".equals(method)) {
            byte[] d = body.getBytes("UTF-8");
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(d.length);
            OutputStream o = c.getOutputStream();
            o.write(d); o.close();
          }
          int st = c.getResponseCode();
          Map<String, List<String>> f = c.getHeaderFields();
          for (Map.Entry<String, List<String>> e : f.entrySet()) {
            if (e.getKey() == null) continue;
            String k = e.getKey().toLowerCase(Locale.ROOT);
            if (k.equals("set-cookie")) { for (String v : e.getValue()) writeCookie(jar, u.getHost(), v); }
          }
          String loc = c.getHeaderField("Location");
          if (st >= 300 && st < 400 && st != 304 && loc != null) {
            url = new URL(u, loc).toString();
            if (st != 307 && st != 308 && !"GET".equals(method)) { method = "GET"; body = null; }
            continue;
          }
          JSONObject h = new JSONObject();
          for (Map.Entry<String, List<String>> e : f.entrySet()) {
            if (e.getKey() == null || e.getValue().isEmpty()) continue;
            String k = e.getKey().toLowerCase(Locale.ROOT);
            if (!k.equals("set-cookie")) h.put(k, e.getValue().get(0));
          }
          r.status = st; r.url = url; r.headers = h;
          InputStream in = st >= 400 ? c.getErrorStream() : c.getInputStream();
          r.text = in == null ? "" : read(in, c.getContentType());
          return r;
        } finally { g.cancel(false); try { c.disconnect(); } catch (Throwable t) { } }
      }
      r.error = "πολλές ανακατευθύνσεις";
    } catch (SocketTimeoutException e) { r.error = "δεν απάντησε εγκαίρως";
    } catch (UnknownHostException e) { r.error = "δίκτυο: δεν βρέθηκε το κατάστημα";
    } catch (java.net.ConnectException e) { r.error = "δίκτυο: δεν συνδέθηκε";
    } catch (Throwable e) { r.error = "δίκτυο: " + e.getClass().getSimpleName(); }
    return r;
  }

  /** Κατεβάζει ένα αρχείο όπως είναι, χωρίς cookies. Μόνο για τις ενημερώσεις. */
  static byte[] bytes(String url, int max) throws Exception {
    Exception last = null;
    for (int i = 0; i < 2; i++) {
      final HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
      ScheduledFuture<?> g = GUARD.schedule(new Runnable() { public void run() { try { c.disconnect(); } catch (Throwable t) { } } }, 40, TimeUnit.SECONDS);
      try {
        c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);
        c.setConnectTimeout(12000);
        c.setReadTimeout(25000);
        c.setRequestProperty("User-Agent", ua);
        if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
        InputStream in = c.getInputStream();
        ByteArrayOutputStream o = new ByteArrayOutputStream(65536);
        byte[] b = new byte[32768];
        int n;
        while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new Exception("μεγάλο"); }
        in.close();
        return o.toByteArray();
      } catch (Exception e) { last = e; } finally { g.cancel(false); try { c.disconnect(); } catch (Throwable t) { } }
    }
    throw last;
  }

  private static String read(InputStream in, String type) throws Exception {
    ByteArrayOutputStream o = new ByteArrayOutputStream(65536);
    byte[] b = new byte[32768];
    int n;
    while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > MAX) throw new Exception("πολύ μεγάλη απάντηση"); }
    in.close();
    Charset cs = Charset.forName("UTF-8");
    if (type != null) {
      int i = type.toLowerCase(Locale.ROOT).indexOf("charset=");
      if (i >= 0) { try { cs = Charset.forName(type.substring(i + 8).replaceAll("[\"' ;].*$", "").replace("\"", "").trim()); } catch (Exception e) { cs = Charset.forName("UTF-8"); } }
    }
    byte[] d = o.toByteArray();
    /* Μερικοί διακομιστές στέλνουν gzip χωρίς να το ζητήσουμε */
    if (d.length > 2 && d[0] == 0x1f && d[1] == (byte) 0x8b) {
      java.util.zip.GZIPInputStream z = new java.util.zip.GZIPInputStream(new java.io.ByteArrayInputStream(d));
      ByteArrayOutputStream p = new ByteArrayOutputStream(d.length * 4);
      while ((n = z.read(b)) > 0) { p.write(b, 0, n); if (p.size() > MAX) throw new Exception("πολύ μεγάλη απάντηση"); }
      d = p.toByteArray();
    }
    return new String(d, cs);
  }

  private static String base(String host) { return host.toLowerCase(Locale.ROOT).startsWith("www.") ? host.substring(4).toLowerCase(Locale.ROOT) : host.toLowerCase(Locale.ROOT); }

  private static void readCookies(String jar, String host, Map<String, String> into) {
    String h = base(host);
    synchronized (JARS) {
      Map<String, String> m = JARS.get(jar);
      if (m == null) return;
      for (Map.Entry<String, String> e : m.entrySet()) {
        int i = e.getKey().lastIndexOf('@');
        String d = e.getKey().substring(i + 1);
        if (h.equals(d) || h.endsWith("." + d)) into.put(e.getKey().substring(0, i), e.getValue());
      }
    }
  }

  private static void writeCookie(String jar, String host, String line) {
    String[] parts = line.split(";");
    int i = parts[0].indexOf('=');
    if (i <= 0) return;
    String name = parts[0].substring(0, i).trim(), val = parts[0].substring(i + 1).trim(), dom = base(host);
    boolean kill = val.isEmpty();
    for (int k = 1; k < parts.length; k++) {
      String p = parts[k].trim(), l = p.toLowerCase(Locale.ROOT);
      if (l.startsWith("domain=")) { String d = base(l.substring(7).replaceFirst("^\\.", "")); if (dom.equals(d) || dom.endsWith("." + d)) dom = d; }
      if (l.equals("max-age=0") || l.startsWith("max-age=-")) kill = true;
    }
    synchronized (JARS) {
      Map<String, String> m = JARS.get(jar);
      if (m == null) { m = new LinkedHashMap<String, String>(); JARS.put(jar, m); }
      if (kill) m.remove(name + "@" + dom); else m.put(name + "@" + dom, val);
    }
  }
}
