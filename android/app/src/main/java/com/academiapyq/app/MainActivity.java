package com.academiapyq.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {

    private static final int MIC_PERMISSION_REQUEST_CODE = 1001;

    private long enqueueDownload(String url, String userAgent, String contentDisposition, String mimeType, boolean openAfterDownload) {
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
        if (mimeType != null && !mimeType.isEmpty()) {
            request.setMimeType(mimeType);
        }
        String cookies = CookieManager.getInstance().getCookie(url);
        if (cookies != null) {
            request.addRequestHeader("cookie", cookies);
        }
        if (userAgent != null && !userAgent.isEmpty()) {
            request.addRequestHeader("User-Agent", userAgent);
        }
        String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
        request.setTitle(fileName);
        request.setDescription(openAfterDownload ? "Opening from AcademiaPYQ..." : "Downloading from AcademiaPYQ...");
        request.allowScanningByMediaScanner();
        request.setNotificationVisibility(
            openAfterDownload
                ? DownloadManager.Request.VISIBILITY_VISIBLE
                : DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
        );
        request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);

        DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
        if (dm == null) return -1L;

        long downloadId = dm.enqueue(request);
        Toast.makeText(
            getApplicationContext(),
            (openAfterDownload ? "Opening " : "Downloading ") + fileName + "...",
            Toast.LENGTH_SHORT
        ).show();

        if (openAfterDownload) {
            BroadcastReceiver onComplete = new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent intent) {
                    long completedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                    if (completedId != downloadId) return;
                    try {
                        unregisterReceiver(this);
                    } catch (Exception ignored) {}

                    try {
                        Uri fileUri = dm.getUriForDownloadedFile(downloadId);
                        String resolvedMime = dm.getMimeTypeForDownloadedFile(downloadId);
                        if (fileUri != null) {
                            Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                            viewIntent.setDataAndType(fileUri, resolvedMime != null ? resolvedMime : "application/pdf");
                            viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(Intent.createChooser(viewIntent, "Open with"));
                        }
                    } catch (Exception e) {
                        Toast.makeText(getApplicationContext(), "No app found to open this file. Check your Downloads folder.", Toast.LENGTH_LONG).show();
                    }
                }
            };
            IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(onComplete, filter, Context.RECEIVER_EXPORTED);
            } else {
                registerReceiver(onComplete, filter);
            }
        }
        return downloadId;
    }

    public class AcademiaNativeBridge {
        @JavascriptInterface
        public void openFile(String url, String mimeType) {
            runOnUiThread(() -> {
                try {
                    String ua = bridge != null && bridge.getWebView() != null
                        ? bridge.getWebView().getSettings().getUserAgentString()
                        : "Mozilla/5.0";
                    enqueueDownload(url, ua, null, mimeType != null && !mimeType.isEmpty() ? mimeType : "application/pdf", true);
                } catch (Exception e) {
                    Toast.makeText(getApplicationContext(), "Unable to open file: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void shareText(String title, String text) {
            runOnUiThread(() -> {
                try {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("text/plain");
                    if (title != null && !title.isEmpty()) {
                        sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                    }
                    sendIntent.putExtra(Intent.EXTRA_TEXT, text != null ? text : "");
                    Intent chooser = Intent.createChooser(sendIntent, "Share AcademiaPYQ via");
                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(chooser);
                } catch (Exception e) {
                    Toast.makeText(getApplicationContext(), "Unable to open share sheet", Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    @SuppressLint("JavascriptInterface")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.RECORD_AUDIO},
                MIC_PERMISSION_REQUEST_CODE
            );
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.addJavascriptInterface(new AcademiaNativeBridge(), "AcademiaNative");

            webView.setWebChromeClient(new BridgeWebChromeClient(this.bridge) {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> request.grant(request.getResources()));
                }
            });

            webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
                try {
                    enqueueDownload(url, userAgent, contentDisposition, mimeType, false);
                } catch (Exception e) {
                    Toast.makeText(getApplicationContext(), "Download failed: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }
    }
}
