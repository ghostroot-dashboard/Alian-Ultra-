package com.alian.ultra.data

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.drawable.Drawable
import android.os.Build

data class DetectedApp(
    val label: String,
    val packageName: String,
    val isFreeFire: Boolean,
    val isGame: Boolean,
    val icon: Drawable?
)

class InstalledAppsRepository(private val context: Context) {

    private val freeFirePackages = setOf(
        "com.dts.freefireth",
        "com.dts.freefiremax"
    )

    fun listInstalledApps(includeAllUserApps: Boolean = false): List<DetectedApp> {
        val pm = context.packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val matches = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong()))
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
        }

        return matches
            .mapNotNull { info ->
                val appInfo = info.activityInfo?.applicationInfo ?: return@mapNotNull null
                val pkgName = appInfo.packageName
                if (pkgName == context.packageName) return@mapNotNull null

                val isFreeFire = freeFirePackages.contains(pkgName)
                val isGame = (appInfo.category == ApplicationInfo.CATEGORY_GAME) || isFreeFire
                val isUserApp = (appInfo.flags and ApplicationInfo.FLAG_SYSTEM) == 0

                if (!isGame && !(includeAllUserApps && isUserApp)) return@mapNotNull null

                DetectedApp(
                    label = pm.getApplicationLabel(appInfo).toString(),
                    packageName = pkgName,
                    isFreeFire = isFreeFire,
                    isGame = isGame,
                    icon = try { pm.getApplicationIcon(pkgName) } catch (_: Exception) { null }
                )
            }
            .distinctBy { it.packageName }
            .sortedWith(
                compareByDescending<DetectedApp> { it.isFreeFire }
                    .thenByDescending { it.isGame }
                    .thenBy { it.label.lowercase() }
            )
    }

    fun launchApp(packageName: String): Boolean {
        return try {
            val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
                ?: return false
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(launchIntent)
            true
        } catch (_: Exception) {
            false
        }
    }
}
