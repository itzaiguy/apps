package app.reel.mobile;
import android.os.Bundle;
import android.view.View;
import com.facebook.react.ReactActivity;
public class MainActivity extends ReactActivity {
 @Override protected String getMainComponentName(){return "HelloWorld";}
 @Override protected void onCreate(Bundle b){super.onCreate(null); immersive();}
 private void immersive(){
  getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
 }
 @Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)immersive();}
}
