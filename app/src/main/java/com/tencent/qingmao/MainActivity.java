package com.tencent.qingmao;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * 蛊仙传 · 联机版安卓壳（v0.1.0 热更新底座）
 *
 * 页面资源优先取 filesDir/web/current/（热更新），没有则回退 APK 内置 assets/。
 * 热更新清单走 RSA 签名 + 逐文件 sha256 + 双目录原子切换 + 启动自检回滚，
 * 私钥永不打包；原生层（本文件 / Manifest / 签名）不变时前端可无限次热更。
 */
public class MainActivity extends Activity {

    private static final String HOST = "qm.local";
    private static final String BASE = "http://" + HOST + "/";
    /** 允许从 current/assets 提供的资源后缀（禁止目录穿越与私钥/脚本外泄） */
    private static final Set<String> ALLOW_EXT = new HashSet<>(Arrays.asList(
            ".html", ".js", ".json", ".css", ".png", ".jpg", ".jpeg", ".gif", ".ico", ".woff2"));

    /** 热更新公钥（X.509 SubjectPublicKeyInfo / DER / base64）；私钥只在出包机 tools/hotfix_keys/ */
    private static final String HOTFIX_PUB =
        ""
        + "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxru3Wk3vLpS7lR0LQrCl"
        + "dNpFx+XHz0It4NNoQNdqttNthStvOhIQ1ehR8JKvRLrwPVMYqXMON917PYFJzbQ+"
        + "5UhiHCgl9HZB+imBR5xQ5PICe+inaMdo43dah11Fii9uKULooZgAC2UUeNxIqVn2"
        + "AYps2yioULNjx1nyL/JvsKCCM4h3sra+DDukMvOTWNc1ZGaZ3EngAHd3sbStaViR"
        + "Yc9cUbYMg6oxkrQ5SUJgA72YoaGYkRf3gZ9ADn2bjNsda0Q1aDXjfrYRNYZ1CK91"
        + "INP9S8ptjO3wLSGXMSJKZBsBf4K0Q7ea3qih5IRelcB4Cu7wa/uSZaZZJ0bUCLAt"
        + "7QIDAQAB";

    private static final String PREF = "qm_hotfix";
    private static final String K_APPLIED = "applied";
    private static final String K_PENDING = "pending_verify";
    private static final String K_STATUS = "status";

    private WebView web;
    private SharedPreferences prefs;
    private volatile String hotfixStatus = "内置版本";
    private volatile String hotfixVersion = BuildConfig.QM_APP_VERSION;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREF, MODE_PRIVATE);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0e1114"));
        setContentView(web);
        hideSystemUI();
        web.setOnSystemUiVisibilityChangeListener(v -> { if (v == 0) hideSystemUI(); });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        // 明文 WebSocket 与 TLS WebSocket 都放行，避免不同服务器地址下出现连接错误
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " QingMao/" + BuildConfig.QM_APP_VERSION);

        web.addJavascriptInterface(new QmBridge(), "QMApp");
        web.setWebViewClient(new LocalClient());
        web.setWebChromeClient(new WebChromeClient());

        // —— 启动自检：上一版热更加载后若没走到 hotfixHealthy()，说明崩了，立即回退 ——
        if (prefs.getBoolean(K_PENDING, false)) {
            deleteDir(currentDir());
            prefs.edit().remove(K_APPLIED).putBoolean(K_PENDING, false)
                    .putString(K_STATUS, "上一版热更异常，已回退内置版本").apply();
            hotfixStatus = "已回退内置版本（上版异常）";
        }
        String applied = prefs.getString(K_APPLIED, "");
        if (!applied.isEmpty()) { hotfixVersion = applied; hotfixStatus = "热更 " + applied; }
        else hotfixVersion = BuildConfig.QM_APP_VERSION;

        web.loadUrl(BASE + "client.html");
        new Thread(this::checkHotfix, "qm-hotfix").start();
    }

    private File webRoot() { return new File(getFilesDir(), "web"); }
    private File currentDir() { return new File(webRoot(), "current"); }
    private File pendingDir() { return new File(webRoot(), "pending"); }

    /** 从内置 ws:// 地址推导热更源；换机只改 QM_SERVER_URL 即可，不用改原生代码 */
    private String hotfixBase() {
        try {
            Uri u = Uri.parse(BuildConfig.QM_SERVER_URL);
            String h = u.getHost();
            int p = u.getPort();
            if (h == null || h.isEmpty()) return null;
            return "http://" + h + (p > 0 ? ":" + p : "") + "/hotfix/";
        } catch (Exception e) { return null; }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        return o.toByteArray();
    }
    private static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x & 0xff));
        return s.toString();
    }
    private static String sha256(byte[] b) throws Exception {
        return hex(MessageDigest.getInstance("SHA-256").digest(b));
    }
    private static void deleteDir(File d) {
        if (d == null || !d.exists()) return;
        File[] fs = d.listFiles();
        if (fs != null) for (File f : fs) { if (f.isDirectory()) deleteDir(f); else f.delete(); }
        d.delete();
    }
    private static boolean endsAllowed(String n) {
        String l = n.toLowerCase();
        for (String e : ALLOW_EXT) if (l.endsWith(e)) return true;
        return false;
    }
    private static boolean safeName(String n) {
        return n != null && !n.isEmpty() && !n.contains("/") && !n.contains("\\")
                && !n.contains("..") && endsAllowed(n) && !n.startsWith("private");
    }

    private PublicKey publicKey() throws Exception {
        byte[] der = Base64.decode(HOTFIX_PUB, Base64.DEFAULT);
        return KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(der));
    }

    /** 后台拉清单 → 验签 → 下载 → 校验 → 原子切换 → reload */
    private void checkHotfix() {
        String base = hotfixBase();
        if (base == null) { setStatus("热更源不可用，使用内置版本"); return; }
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "manifest.json").openConnection();
            c.setConnectTimeout(6000); c.setReadTimeout(8000);
            c.setRequestProperty("Cache-Control", "no-cache");
            if (c.getResponseCode() != 200) { setStatus("热更清单不可达，使用内置版本"); return; }
            byte[] raw = readAll(c.getInputStream());
            JSONObject man = new JSONObject(new String(raw, "UTF-8"));
            String payload = man.getString("payload");
            String sig = man.getString("sig");
            Signature vf = Signature.getInstance("SHA256withRSA");
            vf.initVerify(publicKey());
            vf.update(payload.getBytes("UTF-8"));
            if (!vf.verify(Base64.decode(sig, Base64.DEFAULT))) {
                setStatus("热更签名校验失败，已拒绝"); return;
            }
            JSONObject o = new JSONObject(payload);
            if (o.optBoolean("disabled", false)) {
                deleteDir(currentDir());
                prefs.edit().remove(K_APPLIED).putBoolean(K_PENDING, false).apply();
                hotfixVersion = BuildConfig.QM_APP_VERSION;
                setStatus("热更已停用，回退内置版本");
                reload(); return;
            }
            int minNative = o.optInt("min_native", 1);
            if (minNative > BuildConfig.VERSION_CODE) { setStatus("本壳版本过旧，跳过热更"); return; }
            String ver = o.getString("version");
            if (ver.equals(prefs.getString(K_APPLIED, ""))) { setStatus("已是最新 " + ver); return; }
            String zipName = o.optString("zip", "");
            if (zipName.isEmpty() || !zipName.endsWith(".zip") || zipName.contains("/") || zipName.contains("..")) {
                setStatus("基线 " + ver + "（无热更包）"); return;
            }
            String zipSha = o.optString("zip_sha256", "");
            HttpURLConnection z = (HttpURLConnection) new URL(base + zipName).openConnection();
            z.setConnectTimeout(8000); z.setReadTimeout(20000);
            if (z.getResponseCode() != 200) { setStatus("热更包下载失败，使用内置版本"); return; }
            byte[] zb = readAll(z.getInputStream());
            if (!sha256(zb).equals(zipSha)) { setStatus("热更包 sha256 不符，已拒绝"); return; }

            // 解压到 pending，逐文件校验
            File pd = pendingDir(); deleteDir(pd); pd.mkdirs();
            Map<String, String> want = new HashMap<>();
            org.json.JSONArray fs = o.optJSONArray("files");
            if (fs != null) for (int i = 0; i < fs.length(); i++) {
                JSONObject f = fs.getJSONObject(i);
                want.put(f.getString("path"), f.getString("sha256"));
            }
            ZipInputStream zin = new ZipInputStream(new ByteArrayInputStream(zb));
            ZipEntry e; int count = 0;
            while ((e = zin.getNextEntry()) != null) {
                String n = e.getName();
                if (!safeName(n) || !want.containsKey(n)) { zin.closeEntry(); continue; }
                byte[] data = readAll(zin);
                if (!sha256(data).equals(want.get(n))) {
                    zin.close(); deleteDir(pd); setStatus("热更文件校验失败，已拒绝"); return;
                }
                FileOutputStream out = new FileOutputStream(new File(pd, n));
                out.write(data); out.close(); count++; zin.closeEntry();
            }
            zin.close();
            if (count == 0 || count != want.size()) {
                deleteDir(pd); setStatus("热更文件不全，已拒绝"); return;
            }
            // 原子切换：current → backup，pending → current，失败回退
            File cd = currentDir(), bak = new File(webRoot(), "backup");
            deleteDir(bak);
            if (cd.exists() && !cd.renameTo(bak)) { deleteDir(pd); setStatus("切换失败，使用内置版本"); return; }
            if (!pd.renameTo(cd)) {
                if (bak.exists()) bak.renameTo(cd);
                deleteDir(pd); setStatus("切换失败，使用内置版本"); return;
            }
            deleteDir(bak);
            prefs.edit().putString(K_APPLIED, ver).putBoolean(K_PENDING, true).apply();
            hotfixVersion = ver;
            setStatus("已热更 " + ver);
            reload();
        } catch (Exception ex) {
            setStatus("热更检查异常，使用内置版本");
        } finally { if (c != null) c.disconnect(); }
    }

    private void setStatus(String s) {
        hotfixStatus = s;
        prefs.edit().putString(K_STATUS, s).apply();
    }
    private void reload() {
        runOnUiThread(() -> { web.clearCache(true); web.reload(); });
    }

    /** 沉浸式全屏，状态栏与导航栏自动收缩 */
    private void hideSystemUI() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) { if (hasFocus) hideSystemUI(); super.onWindowFocusChanged(hasFocus); }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }

    /** 页面同步调用：默认地址 / 版本 / 热更状态 / 手动检查 / 健康上报 */
    private final class QmBridge {
        @JavascriptInterface public String getServerUrl() { return BuildConfig.QM_SERVER_URL; }
        @JavascriptInterface public String getAppVersion() { return BuildConfig.QM_APP_VERSION; }
        @JavascriptInterface public String getHotfixVersion() { return hotfixVersion; }
        @JavascriptInterface public String getHotfixStatus() { return hotfixStatus; }
        @JavascriptInterface public String getHotfixBase() { String b = hotfixBase(); return b == null ? "" : b; }
        @JavascriptInterface public void checkHotfix() { new Thread(MainActivity.this::checkHotfix, "qm-hotfix-manual").start(); }
        /** 页面收到 hello_ack / snapshot 后调用，清掉「上版可能崩了」标记 */
        @JavascriptInterface public void hotfixHealthy() {
            if (prefs.getBoolean(K_PENDING, false)) prefs.edit().putBoolean(K_PENDING, false).apply();
        }
    }

    private final class LocalClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (u == null || !HOST.equals(u.getHost())) return empty(404);
            String p = u.getPath();
            if (p == null || p.isEmpty() || "/".equals(p)) p = "/client.html";
            String name = p.startsWith("/") ? p.substring(1) : p;
            if (!safeName(name)) return empty(404);
            // 1) 热更新目录优先
            File f = new File(currentDir(), name);
            if (f.isFile()) {
                try {
                    return new WebResourceResponse(mime(name), "utf-8", 200, "OK",
                            noStore(), new FileInputStream(f));
                } catch (IOException ignored) { }
            }
            // 2) 回退 APK 内置 assets
            try {
                InputStream in = getAssets().open(name);
                return new WebResourceResponse(mime(name), "utf-8", 200, "OK", noStore(), in);
            } catch (IOException e) { return empty(404); }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (u == null) return true;
            return !HOST.equals(u.getHost());
        }
    }

    private static Map<String, String> noStore() {
        Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store"); return h;
    }
    private static String mime(String n) {
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "application/javascript";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }
    /** 空 404 响应：避免未命中 assets 的请求落到真实网络 */
    private static WebResourceResponse empty(int code) {
        return new WebResourceResponse("text/plain", "utf-8", code,
                code == 200 ? "OK" : "Not Found",
                Collections.<String, String>emptyMap(),
                new ByteArrayInputStream(new byte[0]));
    }
}
