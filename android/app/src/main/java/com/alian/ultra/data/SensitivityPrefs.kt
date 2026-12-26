package com.alian.ultra.data

import android.content.Context

data class SensitivityConfig(
    val profileName: String = "Equilibrado",
    val mode: String = "Normal",
    val side: String = "Todos",
    val sensX: Float = 1.00f,
    val sensY: Float = 1.00f,
    val dpiTarget: Int = 480,
    val enabled: Boolean = true,
    val crosshairEnabled: Boolean = false,
    val overlayX: Int = 24,
    val overlayY: Int = 240,
    val overlayExpanded: Boolean = false,
    val selectedGamePackage: String = "com.dts.freefireth"
)

class SensitivityPrefs(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("alian_ultra_prefs", Context.MODE_PRIVATE)

    fun save(config: SensitivityConfig) {
        prefs.edit()
            .putString("profile_name", config.profileName)
            .putString("mode", config.mode)
            .putString("side", config.side)
            .putFloat("sens_x", config.sensX.coerceIn(0.5f, 2.5f))
            .putFloat("sens_y", config.sensY.coerceIn(0.5f, 2.5f))
            .putInt("dpi_target", config.dpiTarget.coerceIn(360, 1200))
            .putBoolean("enabled", config.enabled)
            .putBoolean("crosshair_enabled", config.crosshairEnabled)
            .putInt("overlay_x", config.overlayX)
            .putInt("overlay_y", config.overlayY)
            .putBoolean("overlay_expanded", config.overlayExpanded)
            .putString("selected_game", config.selectedGamePackage)
            .apply()
    }

    fun updateOverlayPosition(x: Int, y: Int) {
        prefs.edit().putInt("overlay_x", x).putInt("overlay_y", y).apply()
    }

    fun updateOverlayExpanded(expanded: Boolean) {
        prefs.edit().putBoolean("overlay_expanded", expanded).apply()
    }

    fun load(): SensitivityConfig = SensitivityConfig(
        profileName = prefs.getString("profile_name", "Equilibrado") ?: "Equilibrado",
        mode = prefs.getString("mode", "Normal") ?: "Normal",
        side = prefs.getString("side", "Todos") ?: "Todos",
        sensX = prefs.getFloat("sens_x", 1.00f),
        sensY = prefs.getFloat("sens_y", 1.00f),
        dpiTarget = prefs.getInt("dpi_target", 480),
        enabled = prefs.getBoolean("enabled", true),
        crosshairEnabled = prefs.getBoolean("crosshair_enabled", false),
        overlayX = prefs.getInt("overlay_x", 24),
        overlayY = prefs.getInt("overlay_y", 240),
        overlayExpanded = prefs.getBoolean("overlay_expanded", false),
        selectedGamePackage = prefs.getString("selected_game", "com.dts.freefireth") ?: "com.dts.freefireth"
    )
}
