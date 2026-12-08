package online.webguruji.news

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.ViewGroup
import android.webkit.*
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private lateinit var swipe: SwipeRefreshLayout
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private val homeUrl = "https://news.webguruji.online/"
    private val authScheme = "gurunews"
    private val authCallbackUrl = "gurunews://auth-callback"

    private val fileChooser = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        val uris = WebChromeClient.FileChooserParams.parseResult(res.resultCode, res.data)
        filePathCallback?.onReceiveValue(uris)
        filePathCallback = null
    }

    private fun authPrefs() = getSharedPreferences("hg_persistent_auth", MODE_PRIVATE)

    private fun hasSavedAuth(): Boolean {
        val p = authPrefs()
        return !p.getString("access_token", null).isNullOrBlank() &&
               !p.getString("refresh_token", null).isNullOrBlank()
    }

    private fun clearSavedAuth() {
        authPrefs().edit().clear().apply()
    }

    private fun handleAuthIntent(intent: Intent?): Boolean {
        val data = intent?.data ?: return false
        if (data.scheme == authScheme && data.host == "auth-callback") {
            val fragment = data.encodedFragment ?: data.encodedQuery ?: return false
            val params = mutableMapOf<String, String>()
            for (pair in fragment.split("&")) {
                val idx = pair.indexOf('=')
                if (idx > 0) {
                    val k = Uri.decode(pair.substring(0, idx))
                    val v = Uri.decode(pair.substring(idx + 1))
                    params[k] = v
                }
            }
            val accessToken = params["access_token"]
            val refreshToken = params["refresh_token"]
            if (!accessToken.isNullOrBlank() && !refreshToken.isNullOrBlank()) {
                authPrefs().edit()
                    .putString("access_token", accessToken)
                    .putString("refresh_token", refreshToken)
                    .putString("user_id", params["user_id"] ?: "")
                    .putString("email", params["email"] ?: "")
                    .putString("name", params["name"] ?: "")
                    .putString("avatar_url", params["avatar_url"] ?: "")
                    .apply()
                if (::webView.isInitialized) {
                    injectSavedSessionIntoWebView()
                    webView.loadUrl(homeUrl)
                }
                return true
            }
        }
        return false
    }

    private fun injectSavedSessionIntoWebView() {
        val p = authPrefs()
        val accessToken = p.getString("access_token", null) ?: return
        val refreshToken = p.getString("refresh_token", null) ?: return
        val email = p.getString("email", "") ?: ""
        val name = p.getString("name", "") ?: ""
        val userId = p.getString("user_id", "") ?: ""
        val avatarUrl = p.getString("avatar_url", "") ?: ""

        val summary = JSONObject().apply {
            put("id", userId)
            put("email", email)
            put("name", if (name.isNotBlank()) name else email.substringBefore("@"))
            put("avatar_url", if (avatarUrl.isNotBlank()) avatarUrl else JSONObject.NULL)
            put("golden_tick", false)
            put("updated_at", System.currentTimeMillis())
        }.toString()

        val cm = CookieManager.getInstance()
        cm.setAcceptCookie(true)
        cm.setCookie("https://webguruji.online", "hg_user_session=; domain=.webguruji.online; path=/; max-age=31536000; SameSite=Lax; secure")
        cm.flush()

        val js = """
            (function() {
              try {
                var at = ;
                var rt = ;
                if (window.supabaseClient && window.supabaseClient.auth && !window.__hgInjected) {
                  window.__hgInjected = true;
                  window.supabaseClient.auth.getSession().then(function(res) {
                    if (!res || !res.data || !res.data.session) {
                      window.supabaseClient.auth.setSession({ access_token: at, refresh_token: rt }).then(function() {
                        if (typeof window.refreshNavbarAuth === 'function') window.refreshNavbarAuth();
                      });
                    }
                  });
                }
              } catch (e) {}
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleAuthIntent(intent)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#0B1020")

        swipe = SwipeRefreshLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        }
        webView = WebView(this).apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = true
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)

            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val url = request?.url?.toString() ?: return false
                    if (url.startsWith("http://") || url.startsWith("https://")) {
                        val parsed = Uri.parse(url)
                        val host = parsed.host ?: ""
                        if (host == "login.webguruji.online") {
                            if (url.contains("logout=1") || url.contains("force=1")) {
                                clearSavedAuth()
                            } else if (hasSavedAuth()) {
                                injectSavedSessionIntoWebView()
                                view?.loadUrl(homeUrl)
                                return true
                            }
                            val targetUri = parsed.buildUpon()
                                .appendQueryParameter("app_scheme", authCallbackUrl)
                                .build()
                            CustomTabsIntent.Builder().build().launchUrl(this@MainActivity, targetUri)
                            return true
                        }
                        if (host.endsWith("google.com") || host.endsWith("googleusercontent.com")) {
                            CustomTabsIntent.Builder().build().launchUrl(this@MainActivity, parsed)
                            return true
                        }
                        if (host.endsWith("webguruji.online")) return false
                    }
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                        true
                    } catch (_: Exception) { true }
                }
                override fun onPageFinished(view: WebView?, url: String?) {
                    swipe.isRefreshing = false
                    CookieManager.getInstance().flush()
                    if (hasSavedAuth()) {
                        injectSavedSessionIntoWebView()
                    }
                }
                override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                    if (request?.isForMainFrame == true) {
                        swipe.isRefreshing = false
                        val html = "<html><body style='background:#0B1020;color:#fff;font-family:sans-serif;text-align:center;padding:60px 24px;'><h2>Offline</h2><p style='color:#9AA8BD;'>Please check your internet connection and pull down to retry.</p><button onclick=\"location.href=''\" style='padding:12px 24px;border-radius:999px;border:none;background:#775BFF;color:#fff;font-weight:700;'>Retry</button></body></html>"
                        view?.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(wv: WebView?, cb: ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = cb
                    return try {
                        fileChooser.launch(params?.createIntent())
                        true
                    } catch (_: Exception) {
                        filePathCallback = null
                        false
                    }
                }
            }

            setDownloadListener { url, ua, cd, mime, _ ->
                try {
                    val req = DownloadManager.Request(Uri.parse(url)).apply {
                        setMimeType(mime)
                        addRequestHeader("User-Agent", ua)
                        setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, URLUtil.guessFileName(url, cd, mime))
                    }
                    (getSystemService(DOWNLOAD_SERVICE) as DownloadManager).enqueue(req)
                    Toast.makeText(this@MainActivity, "Downloading...", Toast.LENGTH_SHORT).show()
                } catch (_: Exception) {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                }
            }
        }

        swipe.addView(webView)
        swipe.setOnRefreshListener { webView.reload() }
        setContentView(swipe)
        if (!handleAuthIntent(intent)) {
            if (hasSavedAuth()) injectSavedSessionIntoWebView()
            webView.loadUrl(homeUrl)
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }
}