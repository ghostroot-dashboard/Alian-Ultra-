package com.alian.ultra.bridge

import android.content.pm.PackageManager
import rikka.shizuku.Shizuku

enum class ShizukuStatus {
    DISCONNECTED,
    PERMISSION_REQUIRED,
    READY
}

object ShizukuBridge {
    const val REQUEST_CODE = 10042

    fun getStatus(): ShizukuStatus {
        return try {
            if (!Shizuku.pingBinder()) {
                ShizukuStatus.DISCONNECTED
            } else if (Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) {
                ShizukuStatus.READY
            } else {
                ShizukuStatus.PERMISSION_REQUIRED
            }
        } catch (_: Throwable) {
            ShizukuStatus.DISCONNECTED
        }
    }

    fun requestPermission(): Boolean {
        return try {
            if (Shizuku.pingBinder() && Shizuku.checkSelfPermission() != PackageManager.PERMISSION_GRANTED) {
                Shizuku.requestPermission(REQUEST_CODE)
                true
            } else {
                false
            }
        } catch (_: Throwable) {
            false
        }
    }

    fun getStatusLabel(status: ShizukuStatus): String = when (status) {
        ShizukuStatus.READY -> "Conectado y autorizado"
        ShizukuStatus.PERMISSION_REQUIRED -> "Shizuku activo · Falta conceder permiso"
        ShizukuStatus.DISCONNECTED -> "Desconectado (abre la app Shizuku)"
    }
}
