package com.alian.ultra.bridge

import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings

object WirelessDebugHelper {
    fun isSupported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R

    fun openDeveloperSettings(context: Context): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    fun validatePairing(ipPort: String, code: String): Boolean {
        val ipOk = Regex("""^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$""").matches(ipPort.trim())
        val codeOk = Regex("""^\d{6}$""").matches(code.trim())
        return ipOk && codeOk
    }
}
