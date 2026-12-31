package gr.mpataries.eu;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

/** Ειδοποιήσεις */
final class Note {
  static final String CH = "times";

  static NotificationManager nm(Context cx) { return (NotificationManager) cx.getSystemService(Context.NOTIFICATION_SERVICE); }

  static void channel(Context cx) {
    NotificationChannel c = new NotificationChannel(CH, "Τιμές μπαταριών", NotificationManager.IMPORTANCE_DEFAULT);
    c.setDescription("Πτώσεις τιμών, στόχοι και νέες μπαταρίες");
    nm(cx).createNotificationChannel(c);
  }

  static boolean allowed(Context cx) { return nm(cx).areNotificationsEnabled(); }

  static void show(Context cx, String json) {
    if (!allowed(cx)) return;
    try {
      channel(cx);
      JSONObject q = new JSONObject(json);
      String id = q.optString("id", ""), title = q.optString("title", ""), text = q.optString("text", "");
      int n = q.optString("n", title).hashCode();
      Intent i = new Intent(cx, MainActivity.class).setAction("gr.mpataries.eu.OPEN").putExtra("id", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
      PendingIntent p = PendingIntent.getActivity(cx, n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      Notification b = new Notification.Builder(cx, CH).setSmallIcon(R.drawable.ic_stat).setColor(0xFF1746D1).setContentTitle(title).setContentText(text)
        .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(p).setAutoCancel(true).setShowWhen(true).build();
      nm(cx).notify(n, b);
    } catch (Exception e) { android.util.Log.w("mpataries", "notice", e); }
  }
}
