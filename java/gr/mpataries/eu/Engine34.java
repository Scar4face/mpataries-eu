package gr.mpataries.eu;

import android.annotation.TargetApi;
import android.content.Context;
import android.net.http.HttpEngine;
import java.net.URL;
import java.net.URLConnection;

/** Το δίκτυο του Android 14 και μετά. Ξεχωριστή κλάση ώστε σε παλιότερα κινητά να μη φορτώνεται ποτέ. */
@TargetApi(34)
final class Engine34 {
  static Object make(Context cx) { return new HttpEngine.Builder(cx).setEnableHttp2(true).setEnableQuic(true).setEnableBrotli(true).build(); }
  static URLConnection open(Object e, URL u) throws Exception { return ((HttpEngine) e).openConnection(u); }
}
