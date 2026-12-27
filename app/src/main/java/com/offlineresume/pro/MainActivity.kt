package com.offlineresume.pro

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.exifinterface.media.ExifInterface
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import kotlin.math.min

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private var printWebView: WebView? = null
    private var pendingMediaTarget: String = "photo"
    private var pendingCameraUri: Uri? = null

    private val galleryLauncher =
        registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
            if (uri != null) {
                handlePickedUri(uri)
            }
        }

    private val cameraLauncher =
        registerForActivityResult(ActivityResultContracts.TakePicture()) { success ->
            val uri = pendingCameraUri
            if (success && uri != null) {
                handlePickedUri(uri)
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            settings.cacheMode = WebSettings.LOAD_NO_CACHE
            settings.builtInZoomControls = false
            settings.displayZoomControls = false
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?,
                ): Boolean = true
            }
            addJavascriptInterface(AndroidBridge(), "AndroidBridge")
        }
        setContentView(webView)
        webView.loadUrl("file:///android_asset/www/index.html")

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    webView.evaluateJavascript(
                        "(function(){ return window.__handleBack ? window.__handleBack() : 'EXIT'; })()",
                    ) { result ->
                        if (result == "\"EXIT\"" || result == "EXIT" || result == "null") {
                            isEnabled = false
                            onBackPressedDispatcher.onBackPressed()
                        }
                    }
                }
            },
        )
    }

    private fun handlePickedUri(uri: Uri) {
        val target = pendingMediaTarget
        Thread {
            try {
                val raw = contentResolver.openInputStream(uri)?.use { it.readBytes() }
                if (raw == null) return@Thread
                val b64 = if (target == "signature") {
                    processSignature(raw)
                } else {
                    processPassportPhoto(raw)
                }
                if (b64 != null) {
                    val safeB64 = JSONObject.quote(b64)
                    val safeTarget = JSONObject.quote(target)
                    runOnUiThread {
                        webView.evaluateJavascript(
                            "window.__onMediaPicked && window.__onMediaPicked($safeTarget, $safeB64);",
                            null,
                        )
                    }
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this, "Could not process image: ${e.message}", Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }

    private fun decodeOrientedBitmap(raw: ByteArray, maxDim: Int): Bitmap? {
        val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(raw, 0, raw.size, opts)
        var sample = 1
        while (opts.outWidth / sample > maxDim * 2 || opts.outHeight / sample > maxDim * 2) {
            sample *= 2
        }
        val decOpts = BitmapFactory.Options().apply { inSampleSize = sample }
        val bmp = BitmapFactory.decodeByteArray(raw, 0, raw.size, decOpts) ?: return null

        val orientation = try {
            ExifInterface(ByteArrayInputStream(raw)).getAttributeInt(
                ExifInterface.TAG_ORIENTATION,
                ExifInterface.ORIENTATION_NORMAL,
            )
        } catch (_: Exception) {
            ExifInterface.ORIENTATION_NORMAL
        }
        val matrix = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
            ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
            ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
        }
        return if (!matrix.isIdentity) {
            val rotated = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, matrix, true)
            if (rotated != bmp) bmp.recycle()
            rotated
        } else {
            bmp
        }
    }

    private fun processPassportPhoto(raw: ByteArray): String? {
        val oriented = decodeOrientedBitmap(raw, 1200) ?: return null
        val targetAspect = 7f / 9f
        val curAspect = oriented.width.toFloat() / oriented.height.toFloat()

        var cropX = 0
        var cropY = 0
        var cropW = oriented.width
        var cropH = oriented.height
        if (curAspect > targetAspect) {
            cropW = (oriented.height * targetAspect).toInt().coerceIn(1, oriented.width)
            cropX = (oriented.width - cropW) / 2
        } else if (curAspect < targetAspect) {
            cropH = (oriented.width / targetAspect).toInt().coerceIn(1, oriented.height)
            cropY = (oriented.height - cropH) / 3
        }

        val cropped = Bitmap.createBitmap(oriented, cropX, cropY, cropW, cropH)
        if (cropped != oriented) oriented.recycle()
        val scaled = Bitmap.createScaledBitmap(cropped, 350, 450, true)
        if (scaled != cropped) cropped.recycle()

        val baos = ByteArrayOutputStream()
        scaled.compress(Bitmap.CompressFormat.JPEG, 88, baos)
        scaled.recycle()
        return Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
    }

    private fun processSignature(raw: ByteArray): String? {
        val oriented = decodeOrientedBitmap(raw, 600) ?: return null
        val scale = min(1f, 400f / oriented.width)
        val w = (oriented.width * scale).toInt().coerceAtLeast(1)
        val h = (oriented.height * scale).toInt().coerceAtLeast(1)
        val scaled = if (scale < 1f) Bitmap.createScaledBitmap(oriented, w, h, true) else oriented
        if (scaled != oriented) oriented.recycle()

        val baos = ByteArrayOutputStream()
        scaled.compress(Bitmap.CompressFormat.PNG, 100, baos)
        scaled.recycle()
        return Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
    }

    private fun saveToDownloads(
        fileName: String,
        mimeType: String,
        bytes: ByteArray,
    ): Pair<String, String> {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = contentResolver
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
                put(
                    MediaStore.MediaColumns.RELATIVE_PATH,
                    "${Environment.DIRECTORY_DOWNLOADS}/OfflineResumePro",
                )
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Could not create Downloads file")
            resolver.openOutputStream(itemUri)?.use {
                it.write(bytes)
                it.flush()
            } ?: throw IllegalStateException("Could not write file")
            values.clear()
            values.put(MediaStore.MediaColumns.IS_PENDING, 0)
            resolver.update(itemUri, values, null, null)
            return itemUri.toString() to "Downloads/OfflineResumePro/$fileName"
        } else {
            @Suppress("DEPRECATION")
            val downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            val dir = File(downloads, "OfflineResumePro")
            val outDir = if (dir.exists() || dir.mkdirs()) {
                dir
            } else {
                File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: filesDir, "OfflineResumePro").apply { mkdirs() }
            }
            val outFile = File(outDir, fileName)
            FileOutputStream(outFile).use {
                it.write(bytes)
                it.flush()
            }
            return outFile.absolutePath to outFile.absolutePath
        }
    }

    private fun openUriOrPath(uriOrPath: String, mimeType: String) {
        val uri = if (uriOrPath.startsWith("content://")) {
            Uri.parse(uriOrPath)
        } else {
            FileProvider.getUriForFile(this, "$packageName.export_provider", File(uriOrPath))
        }
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, mimeType)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        startActivity(Intent.createChooser(intent, "Open Resume With"))
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun pickPhoto(source: String) {
            pendingMediaTarget = "photo"
            runOnUiThread {
                if (source == "camera") {
                    val file = File(cacheDir, "cam_${System.currentTimeMillis()}.jpg")
                    val uri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "$packageName.export_provider",
                        file,
                    )
                    pendingCameraUri = uri
                    cameraLauncher.launch(uri)
                } else {
                    galleryLauncher.launch("image/*")
                }
            }
        }

        @JavascriptInterface
        fun pickSignature() {
            pendingMediaTarget = "signature"
            runOnUiThread {
                galleryLauncher.launch("image/*")
            }
        }

        @JavascriptInterface
        fun saveResumesStore(jsonString: String) {
            try {
                File(filesDir, "resumes_v1.json").writeText(jsonString, Charsets.UTF_8)
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun loadResumesStore(): String {
            return try {
                val f = File(filesDir, "resumes_v1.json")
                if (f.exists()) f.readText(Charsets.UTF_8) else "[]"
            } catch (_: Exception) {
                "[]"
            }
        }

        @JavascriptInterface
        fun printA4(standaloneHtml: String, jobTitle: String) {
            runOnUiThread {
                val pwv = WebView(this@MainActivity)
                printWebView = pwv
                pwv.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        val pm = getSystemService(Context.PRINT_SERVICE) as PrintManager
                        val safeTitle = jobTitle.ifBlank { "Resume_A4" }
                        val adapter = pwv.createPrintDocumentAdapter(safeTitle)
                        val attrs = PrintAttributes.Builder()
                            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                            .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                            .build()
                        pm.print(safeTitle, adapter, attrs)
                    }
                }
                pwv.loadDataWithBaseURL(null, standaloneHtml, "text/html", "UTF-8", null)
            }
        }

        @JavascriptInterface
        fun savePdfA4(resumeJson: String, fileName: String) {
            exportFileAsync("pdf", resumeJson, fileName)
        }

        @JavascriptInterface
        fun saveDocxA4(resumeJson: String, fileName: String) {
            exportFileAsync("docx", resumeJson, fileName)
        }

        private fun exportFileAsync(format: String, resumeJson: String, fileName: String) {
            Thread {
                try {
                    val model = ResumeModel.fromJson(resumeJson)
                    val (bytes, mime) = if (format == "docx") {
                        NativeDocxGenerator.generate(model) to
                            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    } else {
                        NativePdfGenerator.generate(model) to "application/pdf"
                    }
                    val (uriOrPath, displayPath) = saveToDownloads(fileName, mime, bytes)
                    val payload = JSONObject().apply {
                        put("ok", true)
                        put("format", format)
                        put("fileName", fileName)
                        put("mimeType", mime)
                        put("uriOrPath", uriOrPath)
                        put("displayPath", displayPath)
                    }.toString()
                    runOnUiThread {
                        webView.evaluateJavascript(
                            "window.__onExportDone && window.__onExportDone(${JSONObject.quote(payload)});",
                            null,
                        )
                    }
                } catch (e: Exception) {
                    val err = JSONObject().apply {
                        put("ok", false)
                        put("error", e.message ?: "Export error")
                    }.toString()
                    runOnUiThread {
                        webView.evaluateJavascript(
                            "window.__onExportDone && window.__onExportDone(${JSONObject.quote(err)});",
                            null,
                        )
                    }
                }
            }.start()
        }

        @JavascriptInterface
        fun openExportedFile(uriOrPath: String, mimeType: String) {
            runOnUiThread {
                try {
                    openUriOrPath(uriOrPath, mimeType)
                } catch (e: Exception) {
                    Toast.makeText(
                        this@MainActivity,
                        "No viewer app found. Saved in Downloads/OfflineResumePro.",
                        Toast.LENGTH_LONG,
                    ).show()
                }
            }
        }

        @JavascriptInterface
        fun shareExportedFile(format: String, resumeJson: String, fileName: String) {
            Thread {
                try {
                    val model = ResumeModel.fromJson(resumeJson)
                    val (bytes, mime) = if (format == "docx") {
                        NativeDocxGenerator.generate(model) to
                            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    } else {
                        NativePdfGenerator.generate(model) to "application/pdf"
                    }
                    val tmpFile = File(cacheDir, fileName)
                    tmpFile.writeBytes(bytes)
                    val uri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "$packageName.export_provider",
                        tmpFile,
                    )
                    runOnUiThread {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = mime
                            putExtra(Intent.EXTRA_STREAM, uri)
                            putExtra(Intent.EXTRA_SUBJECT, fileName)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        startActivity(Intent.createChooser(shareIntent, "Share Resume"))
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(this@MainActivity, "Share failed: ${e.message}", Toast.LENGTH_SHORT).show()
                    }
                }
            }.start()
        }
    }
}
