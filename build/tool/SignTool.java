import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class SignTool {
  public static void main(String[] a) throws Exception {
    KeyStore ks = KeyStore.getInstance("PKCS12");
    char[] pw = a[3].toCharArray();
    ks.load(new FileInputStream(a[2]), pw);
    String al = ks.aliases().nextElement();
    PrivateKey k = (PrivateKey) ks.getKey(al, pw);
    List<X509Certificate> cs = new ArrayList<X509Certificate>();
    for (Certificate c : ks.getCertificateChain(al)) cs.add((X509Certificate) c);
    ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("MPATARIES", k, cs).build();
    new ApkSigner.Builder(Collections.singletonList(sc)).setInputApk(new File(a[0])).setOutputApk(new File(a[1])).setMinSdkVersion(26).setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
    ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[1])).setMinCheckedPlatformVersion(26).build().verify();
    System.out.println("verified=" + r.isVerified() + " v2=" + r.isVerifiedUsingV2Scheme() + " v3=" + r.isVerifiedUsingV3Scheme() + " errors=" + r.getErrors() + " warnings=" + r.getWarnings());
    if (!r.isVerified()) System.exit(2);
  }
}
