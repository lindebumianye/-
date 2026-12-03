package com.tencent.qingmao;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import com.taptap.sdk.core.TapTapRegion;
import com.taptap.sdk.core.TapTapSdk;
import com.taptap.sdk.core.TapTapSdkOptions;
import com.taptap.sdk.initializer.api.TapInitCallback;
import com.taptap.sdk.initializer.api.model.ScreenOrientation;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 蛊仙传 · TapSDK 基础初始化 + 登录适配层
 *
 * 【已按官方文档写死的部分】
 *   统一初始化：TapTapSdkOptions(clientId, clientToken, TapTapRegion.CN)
 *   + setScreenOrientation(LANDSCAPE) + setEnableLog(BuildConfig.DEBUG)
 *   + addInitCallback 取异步结果 + TapTapSdk.init(context, options) 主线程调用。
 *   区域固定 CN（中国区域名 open.tapapis.cn；海外才 open.tapapis.com）。
 *
 * 【刻意不写死的部分 —— 见 文档/待核对实现单.md】
 *   TapSDK「登录」章节的类名 / login 方法 / 静默登录调用 / Access Token scopes
 *   读取 / 登录错误码表，本轮未取到官方权威条目。按《客户端开发清单》第五节
 *   「本次检索没有命中登录专用错误码的独立条目 → 码值以官方登录文档为准，
 *   不要凭记忆写」以及补充条款 0.C，这里只定接口契约与状态机，不编类名、
 *   不造枚举、不串合规认证回调码（500 / 1000 / 1030 / 1050）。
 *
 * 【三条不可越过的边界】
 *   ① initOnce() 只能在用户点「确认」之后调用，且进程内只调用一次。
 *   ② Client ID / Client Token 从 BuildConfig 注入（来源 local.properties 或
 *      环境变量 / CI Secrets），**不在本文件、不在仓库里出现任何真值**。
 *   ③ 登录结果里的 openid 只是身份凭证，绝不当 accountId、不当文件名、
 *      不当会话凭证；服务端须自行用 Access Token 换 openid（见 tap_openapi.js）。
 */
public final class TapBridge {

    /** 登录适配层状态：PENDING 表示等官方登录章节补齐后填 TapLoginAdapter 实现 */
    public static final String ST_PENDING_DOC = "PENDING_OFFICIAL_DOC";
    public static final String ST_NOT_CONFIGURED = "NOT_CONFIGURED";
    public static final String ST_DISABLED = "PRIVACY_REJECTED";
    public static final String ST_INIT_FAIL = "INIT_FAILED";
    public static final String ST_CANCELLED = "CANCELLED";
    public static final String ST_ERROR = "ERROR";

    private static final String PREF = "qm_tap_session";
    private static final String K_SILENT = "silent_valid";
    private static final String K_SCOPES = "scopes";
    private static final String K_TS = "ts";

    private static final AtomicBoolean initialized = new AtomicBoolean(false);
    private static volatile boolean privacyAccepted = false;
    private static volatile boolean initOk = false;
    private static volatile String initState = "NOT_INITIALIZED";
    private static volatile int initErrorCode = 0;
    private static volatile String initErrorMsg = "";

    private TapBridge() { }

    public static void setPrivacyAccepted(boolean v) { privacyAccepted = v; }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    /** 凭证是否齐备（缺任一则跳过初始化，不抛 CONFIG_ERROR，也不阻断游戏） */
    public static boolean configured() {
        return !isBlank(BuildConfig.TAP_CLIENT_ID) && !isBlank(BuildConfig.TAP_CLIENT_TOKEN);
    }
    private static boolean isBlank(String s) { return s == null || s.trim().isEmpty(); }

    /** 同意隐私后、主线程调用一次。登录 / 内购等后续服务共用这一份基础初始化。 */
    public static void initOnce(final Activity act) {
        if (!privacyAccepted) { initState = ST_DISABLED; return; }
        if (!configured()) { initState = ST_NOT_CONFIGURED; return; }
        if (!initialized.compareAndSet(false, true)) return;      // 只做一次
        try {
            TapTapSdkOptions opt = new TapTapSdkOptions(
                    BuildConfig.TAP_CLIENT_ID,
                    BuildConfig.TAP_CLIENT_TOKEN,
                    TapTapRegion.CN);
            opt.setScreenOrientation(ScreenOrientation.LANDSCAPE);
            opt.setEnableLog(BuildConfig.DEBUG);

            // init() 是异步过程：注册回调拿真实结果，注册时机可在 init 前后任意时刻
            TapTapSdk.addInitCallback(new TapInitCallback() {
                @Override public void onInitSuccess() {
                    initOk = true; initState = "READY";
                }
                @Override public void onInitFail(int errorCode, String errorMsg) {
                    initOk = false; initState = ST_INIT_FAIL;
                    initErrorCode = errorCode;                 // 只透传，不造枚举
                    initErrorMsg = errorMsg == null ? "" : errorMsg;
                }
            });
            TapTapSdk.init(act.getApplicationContext(), opt);
            initState = "INITIALIZING";
        } catch (Throwable t) {
            initOk = false; initState = ST_INIT_FAIL;
            initErrorCode = 0;
            initErrorMsg = String.valueOf(t.getMessage());
        }
    }

    public static String state() { return initState; }
    public static boolean ready() { return initOk && privacyAccepted && configured(); }
    public static int initErrorCode() { return initErrorCode; }
    public static String initErrorMsg() { return initErrorMsg; }

    // ==================== 登录适配层（待官方登录章节补齐） ====================

    public interface LoginCallback {
        /** state 见上面的 ST_* 常量；code/msg 为平台原始值，只透传不解释 */
        void onResult(String state, int code, String msg, String accessToken, String scopes,
                      String openid, String unionid);
    }

    /**
     * 发起 Tap 登录。scope 只传 basic_info 或 public_profile，
     * 实际生效范围以返回的 Access Token 中 scopes 字段为准，不假设申请了就一定有。
     *
     * ⚠️ 本方法体是**适配点**：官方 Android「登录」章节的类名 / 方法名 / 回调 /
     * 错误码表尚未核对。补齐 文档/待核对实现单.md 的三项后，只改这一个方法体，
     * 前端 qm017Tap、PrivacyGate、TapBridge 其余部分、服务端 tap_login 链路
     * 一行都不用动。
     */
    public static void login(final Activity act, final String scope, final LoginCallback cb) {
        if (!privacyAccepted) { cb.onResult(ST_DISABLED, 0, "用户未同意隐私政策", null, null, null, null); return; }
        if (!configured()) { cb.onResult(ST_NOT_CONFIGURED, 0, "未配置 Client ID / Client Token", null, null, null, null); return; }
        if (!initOk) { cb.onResult(ST_INIT_FAIL, initErrorCode, initErrorMsg, null, null, null, null); return; }
        String s = ("public_profile".equals(scope)) ? "public_profile" : "basic_info";

        // >>> 适配点开始：此处粘贴官方「TapTap 登录 / Android」章节的登录调用 <<<
        // 必须满足：
        //   · 用户手动点按钮才拉起（本方法只由 qm017Tap 的按钮点击触发）
        //   · 成功回调里把 Access Token、实际 scopes 交给 cb.onResult(...)
        //   · 失败/取消只透传官方登录章节的 code/msg，不要复用合规认证回调码
        //   · 不要在这里直接把 openid 当 accountId 用（服务端自行换 openid）
        cb.onResult(ST_PENDING_DOC, 0,
                "官方登录章节待核对：未写死 SDK 类名/方法/错误码，按清单不凭记忆实现",
                null, s, null, null);
        // <<< 适配点结束 >>>
    }

    /**
     * 静默登录：下次启动先检查本机登录态是否有效，有效则免登录界面。
     * 同样留适配点：SDK 侧「校验本机登录态」的调用待官方文档补齐。
     * 当前实现只做本地态有效期判断，避免自动反复重试 / 死循环。
     */
    public static boolean silentReady(Context c) {
        if (!privacyAccepted || !configured() || !initOk) return false;
        SharedPreferences p = prefs(c);
        if (!p.getBoolean(K_SILENT, false)) return false;
        long ts = p.getLong(K_TS, 0L);
        // 本地态最长 30 天；过期清态，展示登录页，不自动重试
        if (ts <= 0L || System.currentTimeMillis() - ts > 30L * 24 * 3600 * 1000) {
            clearSilent(c);
            return false;
        }
        // >>> 适配点：此处调用官方「校验本机登录态是否有效」的 SDK 方法 <<<
        // 返回 false 时须 clearSilent(c)，展示登录页，不循环弹窗。
        return true;
    }

    public static String cachedScopes(Context c) { return prefs(c).getString(K_SCOPES, ""); }

    public static void markSilent(Context c, String scopes) {
        prefs(c).edit().putBoolean(K_SILENT, true)
                .putString(K_SCOPES, scopes == null ? "" : scopes)
                .putLong(K_TS, System.currentTimeMillis()).apply();
    }

    public static void clearSilent(Context c) {
        prefs(c).edit().remove(K_SILENT).remove(K_SCOPES).remove(K_TS).apply();
    }
}
