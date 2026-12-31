package gr.mpataries.eu;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

/** Ο έλεγχος με κλειστή την εφαρμογή: η ίδια μηχανή τρέχει σε μια αόρατη σελίδα. */
public class RefreshJob extends JobService {
  private static final int ID = 7;
  private static RefreshJob running;

  private final Handler h = new Handler(Looper.getMainLooper());
  private WebView web;
  private Bridge bridge;
  private JobParameters params;
  private final Runnable limit = new Runnable() { public void run() { end(false); } };

  static void schedule(Context cx, int hours) {
    int hh = hours < 1 ? 12 : Math.min(hours, 48);
    JobScheduler s = (JobScheduler) cx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
    long per = hh * 3600000L;
    JobInfo old = s.getPendingJob(ID);
    if (old != null && old.getIntervalMillis() == per) return;
    s.schedule(new JobInfo.Builder(ID, new ComponentName(cx, RefreshJob.class)).setPeriodic(per, per / 3).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
  }

  /** Όταν ανοίγει η εφαρμογή, ο κρυφός έλεγχος σταματά για να μη γράφουν δύο μαζί. */
  static void stopRunning() { if (running != null) running.end(false); }

  @Override public boolean onStartJob(JobParameters p) {
    if (MainActivity.active || running != null || System.currentTimeMillis() - Bridge.uiBusySince < 600000L) return false;
    params = p;
    running = this;
    try {
      web = new WebView(getApplicationContext());
      bridge = new Bridge(this, null, this);
      bridge.attach(web);
      Web.setup(getApplicationContext(), web, bridge, false, new Web.Gone() { public void gone() { end(false); } });
      web.loadUrl(Web.BASE + "bg.html");
      h.postDelayed(limit, 9 * 60000L);
      return true;
    } catch (Throwable t) { android.util.Log.w("mpataries", "job", t); clean(); return false; }
  }

  void end(boolean again) {
    if (params == null) return;
    JobParameters p = params;
    params = null;
    clean();
    jobFinished(p, again);
  }

  private void clean() {
    h.removeCallbacks(limit);
    if (running == this) running = null;
    if (bridge != null) { bridge.kill(); bridge = null; }
    if (web != null) { try { web.stopLoading(); web.destroy(); } catch (Throwable t) { } web = null; }
  }

  @Override public boolean onStopJob(JobParameters p) { params = null; clean(); return true; }
}
