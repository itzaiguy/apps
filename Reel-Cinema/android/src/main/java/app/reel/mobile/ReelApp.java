package app.reel.mobile;
import android.app.Application;
import android.webkit.WebView;
import android.content.Context;
import com.facebook.react.*;
import com.facebook.react.bridge.*;
import com.facebook.react.uimanager.*;
import com.facebook.react.uimanager.annotations.ReactProp;
import com.facebook.react.shell.MainReactPackage;
import com.facebook.react.soloader.OpenSourceMergedSoMapping;
import com.facebook.soloader.SoLoader;
import java.util.*;
import java.security.SecureRandom;
import javax.crypto.*;
import javax.crypto.spec.PBEKeySpec;
public class ReelApp extends Application implements ReactApplication,ReactPackage {
 final ReactNativeHost host=new ReactNativeHost(this){
  public boolean getUseDeveloperSupport(){return false;}
  protected List<ReactPackage> getPackages(){return Arrays.asList(new MainReactPackage(),ReelApp.this);}
  protected JavaScriptExecutorFactory getJavaScriptExecutorFactory(){return new com.facebook.hermes.reactexecutor.HermesExecutorFactory();}
 };
 public ReactNativeHost getReactNativeHost(){return host;}
 public ReactHost getReactHost(){return null;}
 public void onCreate(){super.onCreate();try{SoLoader.init(this,OpenSourceMergedSoMapping.INSTANCE);}catch(Exception e){throw new RuntimeException(e);}}
 public List<NativeModule> createNativeModules(ReactApplicationContext ctx){return Collections.singletonList(new Store(ctx));}
 public List<ViewManager> createViewManagers(ReactApplicationContext ctx){return Collections.singletonList(new Theater());}
 public static class Store extends ReactContextBaseJavaModule {
  final android.content.SharedPreferences prefs;
  Store(ReactApplicationContext ctx){super(ctx);prefs=ctx.getSharedPreferences("reel",Context.MODE_PRIVATE);}
  public String getName(){return "ReelStore";}
  @ReactMethod public void get(String k,Promise p){p.resolve(prefs.getString(k,null));}
  @ReactMethod public void set(String k,String v,Promise p){if(prefs.edit().putString(k,v).commit())p.resolve(true);else p.reject("save","Could not save to device");}
  @ReactMethod public void random(Promise p){byte[] data=new byte[16];new SecureRandom().nextBytes(data);p.resolve(android.util.Base64.encodeToString(data,2));}
  @ReactMethod public void derive(String password,String salt,Promise p){
   try{byte[] out=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new PBEKeySpec(password.toCharArray(),salt.getBytes("UTF-8"),600000,256)).getEncoded();p.resolve(android.util.Base64.encodeToString(out,2));}catch(Exception e){p.reject("hash",e);}
  }
 }
 public static class Theater extends SimpleViewManager<WebView>{
  public String getName(){return "ReelTheater";}
  protected WebView createViewInstance(ThemedReactContext c){
   WebView w=new WebView(c);w.setWebViewClient(new android.webkit.WebViewClient(){public void onPageFinished(WebView w,String url){if(w.getTag(R.id.reel_seat)!=null)position(w,(String)w.getTag(R.id.reel_seat));}});w.setBackgroundColor(0xff101013);w.getSettings().setJavaScriptEnabled(true);w.getSettings().setAllowFileAccess(false);w.getSettings().setAllowContentAccess(false);return w;
  }
  @ReactProp(name="position") public void position(WebView w,String p){
   if(p!=null&&p.matches("[A-G][1-8]")){w.setTag(R.id.reel_seat,p);w.evaluateJavascript("if(window.move) window.move('"+p+"')",null);}
  }
  @ReactProp(name="scene") public void scene(WebView w,String html){w.loadDataWithBaseURL("https://reel.invalid/",html,"text/html","UTF-8",null);}
  public void onDropViewInstance(WebView w){super.onDropViewInstance(w);w.destroy();}
 }
}
