package com.guandi.lingqian;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * 关帝灵签：把单文件网页版（assets/index.html）装进 WebView，
 * 离线可用；导出签图与复制签文通过 JS 桥接到原生。
 */
public class MainActivity extends Activity {

    private static final int REQ_STORAGE = 1001;
    private static final String PAPER = "#f3ead6";

    private WebView web;
    private long lastBackAt = 0L;

    private String pendingName;
    private byte[] pendingBytes;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        int paper = Color.parseColor(PAPER);
        Window win = getWindow();
        win.setStatusBarColor(paper);
        win.setNavigationBarColor(paper);
        int uiFlags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            uiFlags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        win.getDecorView().setSystemUiVisibility(uiFlags);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(paper);
        root.setFitsSystemWindows(true);

        web = new WebView(this);
        web.setBackgroundColor(paper);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "GuandiAndroid");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript(SHIM, null);
            }
        });
        web.loadUrl("file:///android_asset/index.html");
    }

    /**
     * 页面加载完成后注入：
     * 1) 拦截「导出签」的 <a download>（blob:/data:image），交给原生保存到相册；
     * 2) 把 navigator.clipboard.writeText 接到原生剪贴板（WebView 的 file:// 页面不可用）。
     */
    private static final String SHIM =
            "(function(){" +
            "if(window.__guandiShim) return; window.__guandiShim = true;" +
            "var B = window.GuandiAndroid; if(!B) return;" +
            "try{" +
            "  var p = HTMLAnchorElement.prototype, orig = p.click;" +
            "  p.click = function(){" +
            "    try{" +
            "      var href = this.href || '', dl = this.getAttribute('download');" +
            "      if(dl && B.saveImage && (href.indexOf('blob:') === 0 || href.indexOf('data:image') === 0)){" +
            "        if(href.indexOf('blob:') === 0){" +
            "          var x = new XMLHttpRequest();" +
            "          x.open('GET', href, true); x.responseType = 'blob';" +
            "          x.onload = function(){ var f = new FileReader();" +
            "            f.onload = function(){ try{ B.saveImage(String(f.result), dl); }catch(e){ alert('签图保存失败'); } };" +
            "            f.onerror = function(){ alert('签图保存失败'); };" +
            "            f.readAsDataURL(x.response); };" +
            "          x.onerror = function(){ alert('签图保存失败'); };" +
            "          x.send();" +
            "        } else { B.saveImage(href, dl); }" +
            "        return;" +
            "      }" +
            "    }catch(e){}" +
            "    return orig.apply(this, arguments);" +
            "  };" +
            "}catch(e){}" +
            "try{" +
            "  if(B.copyText){ Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {" +
            "    writeText: function(t){ try{ B.copyText(String(t)); return Promise.resolve(); }catch(e){ return Promise.reject(e); } }" +
            "  } }); }" +
            "}catch(e){}" +
            "})();";

    /* ---------- 返回键：非首页先回首页，首页双击退出 ---------- */

    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{var g=window.__gd;" +
                "if(g&&g.state&&g.state.view&&g.state.view!=='home'){g.show('home');return '1';}" +
                "}catch(e){}return '0';})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (value != null && value.indexOf("1") >= 0) {
                            return;
                        }
                        long now = System.currentTimeMillis();
                        if (now - lastBackAt < 2000L) {
                            finish();
                        } else {
                            lastBackAt = now;
                            Toast.makeText(MainActivity.this, "再按一次退出", Toast.LENGTH_SHORT).show();
                        }
                    }
                });
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.setVisibility(View.GONE);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /* ---------- 原生桥 ---------- */

    private class Bridge {
        @JavascriptInterface
        public void saveImage(final String dataUrl, final String filename) {
            if (dataUrl == null) {
                return;
            }
            final String name = sanitizeName(filename);
            final byte[] bytes;
            try {
                int comma = dataUrl.indexOf(',');
                if (comma < 0) {
                    return;
                }
                String meta = dataUrl.substring(0, comma);
                String payload = dataUrl.substring(comma + 1);
                if (meta.indexOf("base64") >= 0) {
                    bytes = Base64.decode(payload, Base64.DEFAULT);
                } else {
                    bytes = Uri.decode(payload).getBytes("UTF-8");
                }
            } catch (Throwable t) {
                toastOnUi("签图保存失败");
                return;
            }
            if (Build.VERSION.SDK_INT < 29
                    && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                    != PackageManager.PERMISSION_GRANTED) {
                pendingName = name;
                pendingBytes = bytes;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        requestPermissions(
                                new String[]{android.Manifest.permission.WRITE_EXTERNAL_STORAGE},
                                REQ_STORAGE);
                    }
                });
                return;
            }
            toastOnUi(saveToGallery(name, bytes));
        }

        @JavascriptInterface
        public void copyText(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        ClipboardManager cm =
                                (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        cm.setPrimaryClip(ClipData.newPlainText("关帝灵签", text == null ? "" : text));
                    } catch (Throwable ignored) {
                    }
                }
            });
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_STORAGE) {
            return;
        }
        boolean granted = grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED;
        if (granted && pendingBytes != null) {
            final String msg = saveToGallery(pendingName, pendingBytes);
            pendingName = null;
            pendingBytes = null;
            toastOnUi(msg);
        } else {
            pendingName = null;
            pendingBytes = null;
            toastOnUi("未授予存储权限，签图未保存");
        }
    }

    private void toastOnUi(final String msg) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show();
            }
        });
    }

    private static String sanitizeName(String name) {
        if (name == null || name.length() == 0) {
            return "关帝灵签.png";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < name.length(); i++) {
            char c = name.charAt(i);
            if (c < 32 || c == '/' || c == '\\' || c == ':' || c == '*' || c == '?'
                    || c == '"' || c == '<' || c == '>' || c == '|') {
                continue;
            }
            sb.append(c);
        }
        String s = sb.toString().trim();
        if (s.length() == 0) {
            s = "关帝灵签";
        }
        if (!s.toLowerCase().endsWith(".png")) {
            s = s + ".png";
        }
        return s;
    }

    /** 保存 PNG：Android 10+ 写入 MediaStore 的 Pictures/关帝灵签；旧版写入公共 Pictures 目录。 */
    private String saveToGallery(String name, byte[] bytes) {
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = getContentResolver();
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                cv.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                cv.put(MediaStore.Images.Media.RELATIVE_PATH,
                        Environment.DIRECTORY_PICTURES + "/关帝灵签");
                cv.put(MediaStore.Images.Media.IS_PENDING, 1);
                Uri uri = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) {
                    return "签图保存失败";
                }
                OutputStream os = null;
                try {
                    os = cr.openOutputStream(uri);
                    os.write(bytes);
                    os.flush();
                } finally {
                    if (os != null) {
                        os.close();
                    }
                }
                cv.clear();
                cv.put(MediaStore.Images.Media.IS_PENDING, 0);
                cr.update(uri, cv, null, null);
                return "签图已保存到相册（Pictures/关帝灵签）";
            } else {
                File dir = new File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                        "关帝灵签");
                if (!dir.exists() && !dir.mkdirs()) {
                    return "签图保存失败";
                }
                File out = new File(dir, name);
                FileOutputStream fos = new FileOutputStream(out);
                try {
                    fos.write(bytes);
                    fos.flush();
                } finally {
                    fos.close();
                }
                sendBroadcast(new Intent(
                        Intent.ACTION_MEDIA_SCANNER_SCAN_FILE, Uri.fromFile(out)));
                return "签图已保存到相册（Pictures/关帝灵签）";
            }
        } catch (Throwable t) {
            return "签图保存失败";
        }
    }
}
