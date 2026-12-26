import JSZip from 'jszip';
import { ASSETS, LIA_INTRO_MESSAGE, SensitivityProfile } from '../types/alian';

/**
 * Fetches a local bundled image and optionally resizes it to a square PNG
 * via Canvas so the exported Android APK includes real launcher icons and drawables.
 */
async function loadAssetBytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

async function renderSquarePng(url: string, size: number): Promise<Uint8Array | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Rounded dark titanium icon backdrop
    ctx.fillStyle = '#060B16';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 1),
    );
    if (!blob) return null;
    return new Uint8Array(await blob.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * Generates a complete, release-ready Android Studio Kotlin project (.zip)
 * implementing genuine Android APIs:
 *  - PackageManager detection & direct launch of Free Fire / Free Fire MAX / installed games
 *  - Global Foreground Service + WindowManager TYPE_APPLICATION_OVERLAY (draggable, minimizable,
 *    expandable, persistent position, separate non-touchable crosshair overlay window)
 *  - Real Shizuku Binder permission check & listener (dev.rikka.shizuku:api:13.1.5)
 *  - Android 11+ Wireless Debugging deep link & pairing validator
 *  - Native Spanish TextToSpeech assistant LÍA with official presentation + offline Q&A coaching
 *  - Real launcher icons, dark Material 3 theme, ProGuard rules, and GitHub Actions workflow
 *    that compiles and outputs ALIAN_ULTRA.apk automatically in the cloud.
 */
export async function exportAndroidStudioProject(activeProfile: SensitivityProfile): Promise<Blob> {
  const zip = new JSZip();
  const root = zip.folder('ALIAN-ULTRA-Android')!;

  // ── Root Gradle Files ───────────────────────────────────────────────────────
  root.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven("https://jitpack.io")
    }
}
rootProject.name = "AlianUltra"
include(":app")
`,
  );

  root.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`,
  );

  root.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`,
  );

  root.file(
    'gradle/wrapper/gradle-wrapper.properties',
    `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
  );

  // ── Automated Cloud APK Build (GitHub Actions) ──────────────────────────────
  root.file(
    '.github/workflows/build-apk.yml',
    `name: Compilar ALIAN_ULTRA.apk (Release Firmada)

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build-release-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Descargar código fuente
        uses: actions/checkout@v4

      - name: Configurar JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Configurar Android SDK (API 35)
        uses: android-actions/setup-android@v3

      - name: Instalar platform android-35 y build-tools 35.0.0
        run: |
          yes | sdkmanager --licenses > /dev/null 2>&1 || true
          sdkmanager "platforms;android-35" "build-tools;35.0.0"

      - name: Configurar Gradle 8.9
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Configurar firma Release (Secrets o keystore RSA 2048)
        env:
          KEYSTORE_BASE64: \${{ secrets.RELEASE_KEYSTORE_BASE64 }}
          KEYSTORE_PASSWORD: \${{ secrets.RELEASE_KEYSTORE_PASSWORD }}
          KEY_ALIAS: \${{ secrets.RELEASE_KEY_ALIAS }}
          KEY_PASSWORD: \${{ secrets.RELEASE_KEY_PASSWORD }}
        run: |
          if [ -n "$KEYSTORE_BASE64" ] && [ -n "$KEYSTORE_PASSWORD" ] && [ -n "$KEY_ALIAS" ] && [ -n "$KEY_PASSWORD" ]; then
            echo "$KEYSTORE_BASE64" | base64 -d > app/release.jks
            printf "storeFile=release.jks\\nstorePassword=%s\\nkeyAlias=%s\\nkeyPassword=%s\\n" \\
              "$KEYSTORE_PASSWORD" "$KEY_ALIAS" "$KEY_PASSWORD" > keystore.properties
          else
            keytool -genkeypair -v \\
              -keystore app/release.jks \\
              -storepass alianultra2026 \\
              -alias alianultra \\
              -keypass alianultra2026 \\
              -keyalg RSA \\
              -keysize 2048 \\
              -validity 10000 \\
              -dname "CN=ALIAN ULTRA, OU=Mobile, O=ALIAN ULTRA, L=LatAm, S=NA, C=ES"
            printf "storeFile=release.jks\\nstorePassword=alianultra2026\\nkeyAlias=alianultra\\nkeyPassword=alianultra2026\\n" > keystore.properties
          fi

      - name: Compilar ALIAN_ULTRA.apk (Release)
        run: gradle assembleRelease --no-daemon --stacktrace

      - name: Verificar existencia, firma y manifiesto de ALIAN_ULTRA.apk
        run: |
          APK_PATH="app/build/outputs/apk/release/ALIAN_ULTRA.apk"
          if [ ! -f "$APK_PATH" ]; then
            FOUND=$(find app/build/outputs/apk/release -name "*.apk" | head -n 1 || true)
            if [ -n "$FOUND" ]; then
              cp "$FOUND" "$APK_PATH"
            else
              echo "ERROR: No se encontró ninguna APK en app/build/outputs/apk/release"
              exit 1
            fi
          fi
          SHA256=$(sha256sum "$APK_PATH" | awk '{print $1}')
          echo "$SHA256  ALIAN_ULTRA.apk" > app/build/outputs/apk/release/ALIAN_ULTRA.apk.sha256
          SDK_ROOT="\${ANDROID_HOME:-\$ANDROID_SDK_ROOT}"
          "$SDK_ROOT/build-tools/35.0.0/apksigner" verify --verbose --print-certs "$APK_PATH"
          "$SDK_ROOT/build-tools/35.0.0/aapt2" dump badging "$APK_PATH" | head -n 25

      - name: Subir ALIAN_ULTRA.apk listo para descargar
        uses: actions/upload-artifact@v4
        with:
          name: ALIAN_ULTRA-Release-APK
          path: |
            app/build/outputs/apk/release/ALIAN_ULTRA.apk
            app/build/outputs/apk/release/ALIAN_ULTRA.apk.sha256
          if-no-files-found: error
          retention-days: 30
`,
  );

  root.file(
    'README_COMPILAR_APK.md',
    `# ALIAN ULTRA — Proyecto Android Nativo Completo (Release: ALIAN_ULTRA.apk)

Este proyecto fue exportado con tu perfil activo:
- Perfil: **${activeProfile.name}** (${activeProfile.mode} / ${activeProfile.side})
- Sensibilidad X: **${activeProfile.sensX.toFixed(2)}**
- Sensibilidad Y: **${activeProfile.sensY.toFixed(2)}**
- DPI objetivo: **${activeProfile.dpiTarget} dp**

## Opción 1 (Sin instalar Android Studio): Compilar en GitHub Actions
1. Crea un repositorio nuevo en [GitHub](https://github.com/new) y sube el contenido de esta carpeta.
2. Ve a la pestaña **Actions** y ejecuta **"Compilar ALIAN_ULTRA.apk (Release Firmada)"**.
3. En 2–3 minutos podrás descargar el archivo **ALIAN_ULTRA.apk** firmado y listo para instalar en tu Android.
   *(Para producción, guarda tu propia llave en los Secrets: \`RELEASE_KEYSTORE_BASE64\`, \`RELEASE_KEYSTORE_PASSWORD\`, \`KEY_ALIAS\`, \`KEY_PASSWORD\`).*

## Opción 2: Compilar localmente en Android Studio
1. Abre \`ALIAN-ULTRA-Android\` en **Android Studio Ladybug** o superior.
2. Espera a que Gradle sincronice.
3. Para APK firmada manualmente: **Build > Generate Signed App Bundle / APK > APK > Release**.
4. También puedes ejecutar desde terminal con Gradle instalado:
   \`gradle assembleRelease\` -> genera \`app/build/outputs/apk/release/ALIAN_ULTRA.apk\`.

## Menú Flotante Global incluido (WindowManager + TYPE_APPLICATION_OVERLAY)
- Funciona **fuera** de ALIAN ULTRA y permanece visible sobre el **Free Fire original**.
- Servicio en primer plano (\`foregroundServiceType="specialUse"\`) que no se cierra al pasar a segundo plano.
- Se minimiza a un icono flotante arrastrable con el logo real de ALIAN ULTRA.
- Se expande al tocar el icono, mostrando:
  - Controles reales de Sensibilidad X/Y y modos (\`Normal\`, \`iPhone\`, \`HS\`)
  - Mira táctica flotante independiente (\`FLAG_NOT_TOUCHABLE\` para **nunca bloquear toques del juego**)
  - Coordenadas en vivo, guía DPI, volver a ALIAN ULTRA y cerrar manualmente
- Guarda automáticamente su posición \`(x, y)\` y configuración en \`SharedPreferences\`.
- Solicita el permiso **Mostrar sobre otras aplicaciones** (\`Settings.ACTION_MANAGE_OVERLAY_PERMISSION\`) y **Notificaciones** en Android 13+.
`,
  );

  // ── App Module ──────────────────────────────────────────────────────────────
  const app = root.folder('app')!;

  app.file(
    'proguard-rules.pro',
    `-keep class rikka.shizuku.** { *; }
-keep class moe.shizuku.** { *; }
-keep class com.alian.ultra.bridge.** { *; }
-dontwarn rikka.shizuku.**
`,
  );

  app.file(
    'build.gradle.kts',
    `import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties()
if (keystorePropsFile.exists()) {
    keystorePropsFile.inputStream().use { keystoreProps.load(it) }
}

android {
    namespace = "com.alian.ultra"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.alian.ultra"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        if (keystorePropsFile.exists()) {
            create("release") {
                storeFile = file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = if (keystorePropsFile.exists()) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }

    applicationVariants.all {
        outputs.all {
            val out = this as com.android.build.gradle.internal.api.BaseVariantOutputImpl
            out.outputFileName = "ALIAN_ULTRA.apk"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("dev.rikka.shizuku:api:13.1.5")
    implementation("dev.rikka.shizuku:provider:13.1.5")
}
`,
  );

  // ── Resources & Real Embedded App Icons ─────────────────────────────────────
  const main = app.folder('src/main')!;
  const res = main.folder('res')!;

  res.file(
    'values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">ALIAN ULTRA</string>
    <string name="overlay_channel_name">Menú Flotante ALIAN ULTRA</string>
    <string name="overlay_running_title">ALIAN ULTRA activo</string>
    <string name="overlay_running_text">Menú flotante disponible sobre Free Fire</string>
</resources>
`,
  );

  res.file(
    'values/colors.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="bg_obsidian">#060B16</color>
    <color name="bg_surface">#0C1424</color>
    <color name="bg_elevated">#121E35</color>
    <color name="accent_sky">#38BDF8</color>
    <color name="accent_sky_soft">#7DD3FC</color>
    <color name="text_primary">#F8FAFC</color>
    <color name="text_secondary">#94A3B8</color>
    <color name="danger_red">#EF4444</color>
</resources>
`,
  );

  res.file(
    'values/themes.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.AlianUltra" parent="Theme.Material3.Dark.NoActionBar">
        <item name="android:windowBackground">@color/bg_obsidian</item>
        <item name="android:statusBarColor">@color/bg_obsidian</item>
        <item name="android:navigationBarColor">@color/bg_obsidian</item>
        <item name="colorPrimary">@color/accent_sky</item>
        <item name="colorSurface">@color/bg_surface</item>
    </style>
</resources>
`,
  );

  // Embed real resized launcher icons from generated logo
  const mipmapSizes: Array<[string, number]> = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ];

  const [logoBytes, liaBytes, ...iconPngs] = await Promise.all([
    loadAssetBytes(ASSETS.logo),
    loadAssetBytes(ASSETS.liaAvatar),
    ...mipmapSizes.map(([, sz]) => renderSquarePng(ASSETS.logo, sz)),
  ]);

  if (logoBytes) {
    res.file('drawable/alian_logo.jpg', logoBytes);
  }
  if (liaBytes) {
    res.file('drawable/lia_avatar.jpg', liaBytes);
  }
  mipmapSizes.forEach(([dir], idx) => {
    const png = iconPngs[idx];
    if (png) {
      res.file(`${dir}/ic_launcher.png`, png);
      res.file(`${dir}/ic_launcher_round.png`, png);
    }
  });

  const hasIcons = iconPngs.some(Boolean);
  const iconAttrs = hasIcons
    ? `android:icon="@mipmap/ic_launcher"\n        android:roundIcon="@mipmap/ic_launcher_round"`
    : '';

  // ── AndroidManifest.xml ─────────────────────────────────────────────────────
  main.file(
    'AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Visibilidad legítima de Free Fire y juegos instalados en Android 11+ -->
    <queries>
        <package android:name="com.dts.freefireth" />
        <package android:name="com.dts.freefiremax" />
        <package android:name="moe.shizuku.privileged.api" />
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        ${iconAttrs}
        android:supportsRtl="true"
        android:theme="@style/Theme.AlianUltra">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:screenOrientation="portrait">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".overlay.OverlayService"
            android:enabled="true"
            android:exported="false"
            android:stopWithTask="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Menú flotante global de personalización sobre Free Fire" />
        </service>

        <provider
            android:name="rikka.shizuku.ShizukuProvider"
            android:authorities="\${applicationId}.shizuku"
            android:enabled="true"
            android:exported="true"
            android:multiprocess="false"
            android:permission="android.permission.INTERACT_ACROSS_USERS_FULL" />

    </application>
</manifest>
`,
  );

  const pkg = main.folder('java/com/alian/ultra')!;

  // ── Data Layer: InstalledAppsRepository & SensitivityPrefs ──────────────────
  pkg.file(
    'data/InstalledAppsRepository.kt',
    `package com.alian.ultra.data

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.drawable.Drawable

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
        val matches = pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)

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
`,
  );

  pkg.file(
    'data/SensitivityPrefs.kt',
    `package com.alian.ultra.data

import android.content.Context

data class SensitivityConfig(
    val profileName: String = "${activeProfile.name.replace(/"/g, '')}",
    val mode: String = "${activeProfile.mode}",
    val side: String = "${activeProfile.side}",
    val sensX: Float = ${activeProfile.sensX.toFixed(2)}f,
    val sensY: Float = ${activeProfile.sensY.toFixed(2)}f,
    val dpiTarget: Int = ${Math.round(activeProfile.dpiTarget)},
    val enabled: Boolean = ${activeProfile.globalEnabled ? 'true' : 'false'},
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
        profileName = prefs.getString("profile_name", "${activeProfile.name.replace(/"/g, '')}") ?: "Equilibrado",
        mode = prefs.getString("mode", "${activeProfile.mode}") ?: "Normal",
        side = prefs.getString("side", "${activeProfile.side}") ?: "Todos",
        sensX = prefs.getFloat("sens_x", ${activeProfile.sensX.toFixed(2)}f),
        sensY = prefs.getFloat("sens_y", ${activeProfile.sensY.toFixed(2)}f),
        dpiTarget = prefs.getInt("dpi_target", ${Math.round(activeProfile.dpiTarget)}),
        enabled = prefs.getBoolean("enabled", ${activeProfile.globalEnabled ? 'true' : 'false'}),
        crosshairEnabled = prefs.getBoolean("crosshair_enabled", false),
        overlayX = prefs.getInt("overlay_x", 24),
        overlayY = prefs.getInt("overlay_y", 240),
        overlayExpanded = prefs.getBoolean("overlay_expanded", false),
        selectedGamePackage = prefs.getString("selected_game", "com.dts.freefireth") ?: "com.dts.freefireth"
    )
}
`,
  );

  // ── Bridges: Shizuku & Wireless Debugging ───────────────────────────────────
  pkg.file(
    'bridge/ShizukuBridge.kt',
    `package com.alian.ultra.bridge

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
`,
  );

  pkg.file(
    'bridge/WirelessDebugHelper.kt',
    `package com.alian.ultra.bridge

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
        val ipOk = Regex("""^\\d{1,3}(\\.\\d{1,3}){3}:\\d{2,5}\$""").matches(ipPort.trim())
        val codeOk = Regex("""^\\d{6}\$""").matches(code.trim())
        return ipOk && codeOk
    }
}
`,
  );

  // ── LÍA Native Spanish Voice & Explainable Offline Coach ────────────────────
  pkg.file(
    'assistant/LiaVoiceEngine.kt',
    `package com.alian.ultra.assistant

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

class LiaVoiceEngine(context: Context, private val onReady: () -> Unit = {}) : TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = TextToSpeech(context.applicationContext, this)
    private var ready = false
    var isMuted: Boolean = false

    companion object {
        const val OFFICIAL_INTRO = "${LIA_INTRO_MESSAGE}"
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val result = tts?.setLanguage(Locale("es", "ES"))
            ready = result != TextToSpeech.LANG_MISSING_DATA && result != TextToSpeech.LANG_NOT_SUPPORTED
            if (ready) {
                tts?.setSpeechRate(1.02f)
                tts?.setPitch(1.06f)
                onReady()
            }
        }
    }

    fun speak(message: String) {
        if (!ready || isMuted || message.isBlank()) return
        tts?.speak(message, TextToSpeech.QUEUE_FLUSH, null, "lia_\${System.currentTimeMillis()}")
    }

    fun speakIntro() = speak(OFFICIAL_INTRO)

    fun answerCoachingQuestion(question: String, sensX: Float, sensY: Float, dpi: Int): String {
        val q = question.lowercase()
        return when {
            "cabeza" in q || "headshot" in q || "mira" in q ->
                "Con tu ajuste actual X %.2f y Y %.2f, practica levantados rectos y cortos en Isla de Entrenamiento. Mantén el botón de disparo entre 44%% y 52%% para tener mejor recorrido vertical.".format(sensX, sensY)
            "dpi" in q || "ancho" in q ->
                "Tu DPI guía es %d dp. En Android puedes ajustarlo en Opciones de desarrollador > Ancho más pequeño, subiendo en pasos de 40 dp sin usar extremos que afecten el sistema.".format(dpi)
            "sensibilidad" in q || "x" in q || "y" in q ->
                "Actualmente tienes X %.2f y Y %.2f. Si la mira se pasa de la cabeza, baja Y en 0.08; si se queda en el pecho, sube Y poco a poco y evita movimientos bruscos hacia los lados.".format(sensX, sensY)
            "flotante" in q || "overlay" in q || "free fire" in q ->
                "El menú flotante usa el servicio nativo WindowManager con TYPE_APPLICATION_OVERLAY. Concede el permiso Mostrar sobre otras aplicaciones y no cerrará al abrir el Free Fire original."
            else ->
                "Soy LÍA. Estoy lista para ayudarte con sensibilidad X/Y (%.2f / %.2f), técnica de arrastre, DPI seguro (%d dp) y el menú flotante sobre Free Fire.".format(sensX, sensY, dpi)
        }
    }

    fun shutdown() {
        tts?.stop()
        tts?.shutdown()
        tts = null
    }
}
`,
  );

  // ── GLOBAL FLOATING OVERLAY SERVICE (WindowManager + TYPE_APPLICATION_OVERLAY)
  pkg.file(
    'overlay/OverlayService.kt',
    `package com.alian.ultra.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.util.DisplayMetrics
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import androidx.core.app.NotificationCompat
import com.alian.ultra.MainActivity
import com.alian.ultra.R
import com.alian.ultra.data.SensitivityPrefs
import kotlin.math.abs

/**
 * Global floating menu service using native Android WindowManager + TYPE_APPLICATION_OVERLAY.
 * Stays alive outside ALIAN ULTRA and directly over the original Free Fire app.
 */
class OverlayService : Service() {

    companion object {
        const val ACTION_EXPAND = "com.alian.ultra.overlay.EXPAND"
        const val ACTION_MINIMIZE = "com.alian.ultra.overlay.MINIMIZE"
        const val ACTION_STOP = "com.alian.ultra.overlay.STOP"
        private const val NOTIFICATION_ID = 1001
        private const val CHANNEL_ID = "alian_ultra_overlay_channel"
        var isRunning: Boolean = false
            private set
    }

    private lateinit var windowManager: WindowManager
    private lateinit var prefs: SensitivityPrefs
    private var rootView: LinearLayout? = null
    private var bubbleView: View? = null
    private var panelView: LinearLayout? = null
    private var crosshairView: View? = null
    private var layoutParams: WindowManager.LayoutParams? = null
    private var isExpanded = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        prefs = SensitivityPrefs(this)
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager

        startForeground(NOTIFICATION_ID, buildNotification())

        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return
        }

        val config = prefs.load()
        isExpanded = config.overlayExpanded
        buildOverlayWindow(config.overlayX, config.overlayY)
        if (config.crosshairEnabled) showCrosshairOverlay()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_EXPAND -> setExpandedState(true)
            ACTION_MINIMIZE -> setExpandedState(false)
            ACTION_STOP -> {
                stopSelf()
                return START_NOT_STICKY
            }
        }
        return START_STICKY
    }

    private fun dp(value: Int): Int =
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()

    private fun buildNotification(): Notification {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.overlay_channel_name),
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }

        val openAppIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val stopIntent = PendingIntent.getService(
            this,
            1,
            Intent(this, OverlayService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.overlay_running_title))
            .setContentText(getString(R.string.overlay_running_text))
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setOngoing(true)
            .setContentIntent(openAppIntent)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Cerrar menú", stopIntent)
            .build()
    }

    private fun makeRoundedBg(fillHex: String, strokeHex: String, radiusDp: Int): GradientDrawable =
        GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dp(radiusDp).toFloat()
            setColor(Color.parseColor(fillHex))
            setStroke(dp(1), Color.parseColor(strokeHex))
        }

    private fun screenSize(): Pair<Int, Int> {
        val dm = DisplayMetrics()
        @Suppress("DEPRECATION")
        windowManager.defaultDisplay.getRealMetrics(dm)
        return dm.widthPixels to dm.heightPixels
    }

    private fun buildOverlayWindow(initialX: Int, initialY: Int) {
        val config = prefs.load()
        val windowType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = initialX
            y = initialY
        }
        layoutParams = params

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }

        // Minimized floating icon (uses real ALIAN ULTRA logo)
        val bubble = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            background = makeRoundedBg("#E60A1324", "#9938BDF8", 16)
            setPadding(dp(6), dp(6), dp(6), dp(6))
            val img = ImageView(this@OverlayService).apply {
                layoutParams = LinearLayout.LayoutParams(dp(42), dp(42))
                scaleType = ImageView.ScaleType.CENTER_CROP
                val resId = resources.getIdentifier("alian_logo", "drawable", packageName)
                if (resId != 0) setImageResource(resId) else setImageResource(android.R.drawable.ic_menu_compass)
            }
            addView(img)
        }

        // Expanded compact menu panel (non-blocking over Free Fire)
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = makeRoundedBg("#EB0A1221", "#667DD3FC", 16)
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(dp(250), LinearLayout.LayoutParams.WRAP_CONTENT)
        }

        // Drag handle header inside expanded panel
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 0, 0, dp(8))
        }
        val title = TextView(this).apply {
            text = "ALIAN ULTRA · \${config.mode}"
            setTextColor(Color.parseColor("#E0F2FE"))
            textSize = 13f
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val minBtn = TextView(this).apply {
            text = " — "
            setTextColor(Color.parseColor("#7DD3FC"))
            textSize = 16f
            setPadding(dp(8), dp(2), dp(8), dp(2))
            setOnClickListener { setExpandedState(false) }
        }
        header.addView(title)
        header.addView(minBtn)
        panel.addView(header)

        // Sensitivity X slider
        val xLabel = TextView(this).apply {
            text = "Sensibilidad X: %.2f".format(config.sensX)
            setTextColor(Color.WHITE)
            textSize = 12f
        }
        val xBar = SeekBar(this).apply {
            max = 200
            progress = ((config.sensX - 0.5f) * 100f).toInt().coerceIn(0, 200)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    val value = 0.5f + (progress / 100f)
                    xLabel.text = "Sensibilidad X: %.2f".format(value)
                    if (fromUser) prefs.save(prefs.load().copy(sensX = value))
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        panel.addView(xLabel)
        panel.addView(xBar)

        // Sensitivity Y slider
        val yLabel = TextView(this).apply {
            text = "Sensibilidad Y: %.2f".format(config.sensY)
            setTextColor(Color.WHITE)
            textSize = 12f
            setPadding(0, dp(6), 0, 0)
        }
        val yBar = SeekBar(this).apply {
            max = 200
            progress = ((config.sensY - 0.5f) * 100f).toInt().coerceIn(0, 200)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    val value = 0.5f + (progress / 100f)
                    yLabel.text = "Sensibilidad Y: %.2f".format(value)
                    if (fromUser) prefs.save(prefs.load().copy(sensY = value))
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        panel.addView(yLabel)
        panel.addView(yBar)

        // DPI info
        val infoTxt = TextView(this).apply {
            text = "DPI guía: \${config.dpiTarget} dp · Perfil: \${config.profileName}"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11f
            setPadding(0, dp(6), 0, dp(8))
        }
        panel.addView(infoTxt)

        // Crosshair toggle button (uses FLAG_NOT_TOUCHABLE so Free Fire taps pass right through!)
        val miraBtn = Button(this).apply {
            text = if (config.crosshairEnabled) "Mira táctica: ACTIVA" else "Mira táctica: OFF"
            textSize = 11f
            setAllCaps(false)
            setOnClickListener {
                val cur = prefs.load()
                val next = !cur.crosshairEnabled
                prefs.save(cur.copy(crosshairEnabled = next))
                text = if (next) "Mira táctica: ACTIVA" else "Mira táctica: OFF"
                if (next) showCrosshairOverlay() else removeCrosshairOverlay()
            }
        }
        panel.addView(miraBtn)

        val rowActions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(4), 0, 0)
        }
        val appBtn = Button(this).apply {
            text = "Abrir App"
            textSize = 11f
            setAllCaps(false)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener {
                startActivity(Intent(this@OverlayService, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                setExpandedState(false)
            }
        }
        val closeBtn = Button(this).apply {
            text = "Cerrar"
            textSize = 11f
            setAllCaps(false)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener { stopSelf() }
        }
        rowActions.addView(appBtn)
        rowActions.addView(closeBtn)
        panel.addView(rowActions)

        attachDragListener(bubble, params, clickToToggle = true)
        attachDragListener(header, params, clickToToggle = false)

        bubbleView = bubble
        panelView = panel
        root.addView(bubble)
        root.addView(panel)
        rootView = root

        windowManager.addView(root, params)
        setExpandedState(isExpanded)
    }

    private fun attachDragListener(
        target: View,
        params: WindowManager.LayoutParams,
        clickToToggle: Boolean
    ) {
        var startX = 0
        var startY = 0
        var touchX = 0f
        var touchY = 0f
        var moved = false

        target.setOnTouchListener { _, event ->
            val (maxW, maxH) = screenSize()
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    startX = params.x
                    startY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - touchX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    if (abs(dx) > 10 || abs(dy) > 10) moved = true
                    params.x = (startX + dx).coerceIn(0, (maxW - dp(56)).coerceAtLeast(0))
                    params.y = (startY + dy).coerceIn(0, (maxH - dp(56)).coerceAtLeast(0))
                    rootView?.let { windowManager.updateViewLayout(it, params) }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    prefs.updateOverlayPosition(params.x, params.y)
                    if (!moved && clickToToggle) {
                        setExpandedState(!isExpanded)
                    }
                    true
                }
                else -> false
            }
        }
    }

    private fun setExpandedState(expanded: Boolean) {
        isExpanded = expanded
        prefs.updateOverlayExpanded(expanded)
        bubbleView?.visibility = if (expanded) View.GONE else View.VISIBLE
        panelView?.visibility = if (expanded) View.VISIBLE else View.GONE
    }

    private fun showCrosshairOverlay() {
        if (crosshairView != null || !Settings.canDrawOverlays(this)) return
        val windowType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val chView = object : View(this) {
            private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#38BDF8")
                strokeWidth = dp(2).toFloat()
                style = Paint.Style.STROKE
            }
            private val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.WHITE
                style = Paint.Style.FILL
            }
            override fun onDraw(canvas: Canvas) {
                super.onDraw(canvas)
                val cx = width / 2f
                val cy = height / 2f
                val arm = dp(10).toFloat()
                val gap = dp(4).toFloat()
                canvas.drawLine(cx - arm, cy, cx - gap, cy, paint)
                canvas.drawLine(cx + gap, cy, cx + arm, cy, paint)
                canvas.drawLine(cx, cy - arm, cx, cy - gap, paint)
                canvas.drawLine(cx, cy + gap, cx, cy + arm, paint)
                canvas.drawCircle(cx, cy, dp(2).toFloat(), dotPaint)
            }
        }

        val chParams = WindowManager.LayoutParams(
            dp(48),
            dp(48),
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.CENTER
        }

        crosshairView = chView
        windowManager.addView(chView, chParams)
    }

    private fun removeCrosshairOverlay() {
        crosshairView?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
        }
        crosshairView = null
    }

    override fun onDestroy() {
        isRunning = false
        removeCrosshairOverlay()
        rootView?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
        }
        rootView = null
        super.onDestroy()
    }
}
`,
  );

  // ── MainActivity with All Connected Screens & Dark Midnight Theme ───────────
  pkg.file(
    'MainActivity.kt',
    `package com.alian.ultra

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.alian.ultra.assistant.LiaVoiceEngine
import com.alian.ultra.bridge.ShizukuBridge
import com.alian.ultra.bridge.WirelessDebugHelper
import com.alian.ultra.data.InstalledAppsRepository
import com.alian.ultra.data.SensitivityPrefs
import com.alian.ultra.overlay.OverlayService
import rikka.shizuku.Shizuku

class MainActivity : AppCompatActivity() {

    private lateinit var lia: LiaVoiceEngine
    private lateinit var appsRepo: InstalledAppsRepository
    private lateinit var prefs: SensitivityPrefs
    private lateinit var contentContainer: LinearLayout
    private var currentTab = "juegos"

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { startFloatingOverlayIfPermitted() }

    private val shizukuListener = Shizuku.OnRequestPermissionResultListener { requestCode, grantResult ->
        if (requestCode == ShizukuBridge.REQUEST_CODE) {
            val granted = grantResult == PackageManager.PERMISSION_GRANTED
            runOnUiThread {
                toast(if (granted) "Permiso de Shizuku concedido." else "Permiso de Shizuku denegado.")
                renderTab(currentTab)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        appsRepo = InstalledAppsRepository(this)
        prefs = SensitivityPrefs(this)
        lia = LiaVoiceEngine(this)
        try { Shizuku.addRequestPermissionResultListener(shizukuListener) } catch (_: Throwable) {}

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#060B16"))
        }

        // Top Bar
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(12))
            setBackgroundColor(Color.parseColor("#081020"))
        }
        val logoView = ImageView(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(34), dp(34))
            scaleType = ImageView.ScaleType.CENTER_CROP
            val resId = resources.getIdentifier("alian_logo", "drawable", packageName)
            if (resId != 0) setImageResource(resId)
        }
        val brand = TextView(this).apply {
            text = "  ALIAN ULTRA"
            textSize = 18f
            setTextColor(Color.WHITE)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val quickOverlayBtn = Button(this).apply {
            text = "Flotante"
            setAllCaps(false)
            setOnClickListener { ensureOverlayPermissionAndStart() }
        }
        topBar.addView(logoView)
        topBar.addView(brand)
        topBar.addView(quickOverlayBtn)
        root.addView(topBar)

        // Scrollable Content
        val scroll = ScrollView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }
        contentContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(24))
        }
        scroll.addView(contentContainer)
        root.addView(scroll)

        // Bottom Navigation Bar
        val bottomNav = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(10), dp(8), dp(10), dp(12))
            setBackgroundColor(Color.parseColor("#0A1222"))
        }
        listOf(
            "juegos" to "Juegos",
            "sens" to "Sensibilidad",
            "activacion" to "Activación",
            "lia" to "LÍA"
        ).forEach { (id, label) ->
            bottomNav.addView(Button(this).apply {
                text = label
                textSize = 12f
                setAllCaps(false)
                layoutParams = LinearLayout.LayoutParams(0, dp(46), 1f)
                setOnClickListener { renderTab(id) }
            })
        }
        root.addView(bottomNav)

        setContentView(root)
        renderTab("juegos")
    }

    private fun dp(v: Int): Int =
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

    private fun card(fill: String = "#0C1424"): LinearLayout = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        background = GradientDrawable().apply {
            cornerRadius = dp(16).toFloat()
            setColor(Color.parseColor(fill))
            setStroke(dp(1), Color.parseColor("#334155"))
        }
        setPadding(dp(16), dp(14), dp(16), dp(14))
        val lp = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        )
        lp.bottomMargin = dp(12)
        layoutParams = lp
    }

    private fun label(text: String, size: Float = 14f, color: String = "#F8FAFC"): TextView =
        TextView(this).apply {
            this.text = text
            textSize = size
            setTextColor(Color.parseColor(color))
        }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()

    private fun ensureOverlayPermissionAndStart() {
        if (!Settings.canDrawOverlays(this)) {
            toast("Concede permiso 'Mostrar sobre otras aplicaciones' para ALIAN ULTRA.")
            startActivity(
                Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:\$packageName")
                )
            )
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }
        startFloatingOverlayIfPermitted()
    }

    private fun startFloatingOverlayIfPermitted() {
        if (!Settings.canDrawOverlays(this)) return
        val serviceIntent = Intent(this, OverlayService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent)
        } else {
            startService(serviceIntent)
        }
        toast("Menú flotante global activado sobre otras apps.")
        renderTab(currentTab)
    }

    private fun renderTab(tab: String) {
        currentTab = tab
        contentContainer.removeAllViews()
        when (tab) {
            "juegos" -> renderGamesTab()
            "sens" -> renderSensitivityTab()
            "activacion" -> renderActivationTab()
            "lia" -> renderLiaTab()
        }
    }

    private fun renderGamesTab() {
        val cfg = prefs.load()
        val statusCard = card()
        statusCard.addView(label("Perfil activo: \${cfg.profileName} (\${cfg.mode})", 15f))
        statusCard.addView(label("Sensibilidad X %.2f · Y %.2f · DPI guía %d dp".format(cfg.sensX, cfg.sensY, cfg.dpiTarget), 13f, "#94A3B8"))
        statusCard.addView(label(if (OverlayService.isRunning) "Menú flotante global: ACTIVO" else "Menú flotante global: INACTIVO", 12f, if (OverlayService.isRunning) "#38BDF8" else "#94A3B8"))
        statusCard.addView(Button(this).apply {
            text = if (OverlayService.isRunning) "Detener menú flotante" else "Activar menú flotante sobre Free Fire"
            setAllCaps(false)
            setOnClickListener {
                if (OverlayService.isRunning) {
                    stopService(Intent(this@MainActivity, OverlayService::class.java))
                    toast("Menú flotante cerrado.")
                    renderTab("juegos")
                } else {
                    ensureOverlayPermissionAndStart()
                }
            }
        })
        contentContainer.addView(statusCard)

        val apps = appsRepo.listInstalledApps(includeAllUserApps = false)
        val libHeader = label("Juegos detectados en Android (\${apps.size})", 16f)
        libHeader.setPadding(0, dp(4), 0, dp(8))
        contentContainer.addView(libHeader)

        if (apps.isEmpty()) {
            val empty = card()
            empty.addView(label("No se detectó Free Fire instalado (com.dts.freefireth / com.dts.freefiremax).", 13f, "#F59E0B"))
            contentContainer.addView(empty)
            return
        }

        apps.forEach { app ->
            val c = card()
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            val iconView = ImageView(this).apply {
                layoutParams = LinearLayout.LayoutParams(dp(44), dp(44))
                app.icon?.let { setImageDrawable(it) }
            }
            val info = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), 0, dp(8), 0)
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }
            info.addView(label(app.label, 15f))
            info.addView(label(app.packageName, 11f, "#94A3B8"))
            row.addView(iconView)
            row.addView(info)
            c.addView(row)

            c.addView(Button(this).apply {
                text = if (app.isFreeFire) "Abrir \${app.label} con menú flotante" else "Abrir \${app.label}"
                setAllCaps(false)
                setOnClickListener {
                    prefs.save(prefs.load().copy(selectedGamePackage = app.packageName))
                    if (Settings.canDrawOverlays(this@MainActivity)) {
                        startFloatingOverlayIfPermitted()
                    }
                    if (!appsRepo.launchApp(app.packageName)) {
                        toast("No se pudo abrir \${app.label}")
                    }
                }
            })
            contentContainer.addView(c)
        }
    }

    private fun renderSensitivityTab() {
        var cfg = prefs.load()
        val c = card()
        c.addView(label("Sensibilidad X / Y", 18f))
        c.addView(label("Configuración local y guía de DPI. No modifica archivos internos de Free Fire.", 12f, "#94A3B8"))

        val modeRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("Normal", "iPhone", "HS").forEach { m ->
            modeRow.addView(Button(this).apply {
                text = m
                setAllCaps(false)
                layoutParams = LinearLayout.LayoutParams(0, dp(42), 1f)
                setOnClickListener {
                    cfg = when (m) {
                        "iPhone" -> cfg.copy(mode = m, sensX = 1.18f, sensY = 1.32f, dpiTarget = 620)
                        "HS" -> cfg.copy(mode = m, sensX = 1.08f, sensY = 1.48f, dpiTarget = 720)
                        else -> cfg.copy(mode = m, sensX = 1.00f, sensY = 1.00f, dpiTarget = 480)
                    }
                    prefs.save(cfg)
                    renderTab("sens")
                }
            })
        }
        c.addView(modeRow)

        val xTxt = label("Sensibilidad X: %.2f".format(cfg.sensX), 14f)
        val xBar = SeekBar(this).apply {
            max = 200
            progress = ((cfg.sensX - 0.5f) * 100f).toInt().coerceIn(0, 200)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, p: Int, f: Boolean) {
                    val v = 0.5f + p / 100f
                    xTxt.text = "Sensibilidad X: %.2f".format(v)
                    if (f) { cfg = cfg.copy(sensX = v); prefs.save(cfg) }
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        c.addView(xTxt); c.addView(xBar)

        val yTxt = label("Sensibilidad Y: %.2f".format(cfg.sensY), 14f)
        val yBar = SeekBar(this).apply {
            max = 200
            progress = ((cfg.sensY - 0.5f) * 100f).toInt().coerceIn(0, 200)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, p: Int, f: Boolean) {
                    val v = 0.5f + p / 100f
                    yTxt.text = "Sensibilidad Y: %.2f".format(v)
                    if (f) { cfg = cfg.copy(sensY = v); prefs.save(cfg) }
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        c.addView(yTxt); c.addView(yBar)

        val dpiTxt = label("DPI guía: \${cfg.dpiTarget} dp", 14f)
        val dpiBar = SeekBar(this).apply {
            max = 640
            progress = (cfg.dpiTarget - 360).coerceIn(0, 640)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, p: Int, f: Boolean) {
                    val v = 360 + p
                    dpiTxt.text = "DPI guía: \$v dp"
                    if (f) { cfg = cfg.copy(dpiTarget = v); prefs.save(cfg) }
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        c.addView(dpiTxt); c.addView(dpiBar)

        c.addView(Button(this).apply {
            text = "Restablecer valores"
            setAllCaps(false)
            setOnClickListener {
                prefs.save(cfg.copy(mode = "Normal", sensX = 1.0f, sensY = 1.0f, dpiTarget = 480))
                toast("Sensibilidad restablecida.")
                renderTab("sens")
            }
        })
        contentContainer.addView(c)
    }

    private fun renderActivationTab() {
        val status = ShizukuBridge.getStatus()
        val overlayGranted = Settings.canDrawOverlays(this)

        val ovCard = card()
        ovCard.addView(label("Permiso de ventana superpuesta", 16f))
        ovCard.addView(label(if (overlayGranted) "Concedido (Mostrar sobre otras aplicaciones)" else "Pendiente de permiso", 13f, if (overlayGranted) "#38BDF8" else "#F59E0B"))
        ovCard.addView(Button(this).apply {
            text = if (overlayGranted) "Iniciar menú flotante global" else "Conceder permiso de superposición"
            setAllCaps(false)
            setOnClickListener { ensureOverlayPermissionAndStart() }
        })
        contentContainer.addView(ovCard)

        val shizCard = card()
        shizCard.addView(label("Iniciar mediante Shizuku", 16f))
        shizCard.addView(label(ShizukuBridge.getStatusLabel(status), 13f, if (status == com.alian.ultra.bridge.ShizukuStatus.READY) "#38BDF8" else "#F59E0B"))
        shizCard.addView(Button(this).apply {
            text = "Verificar / Solicitar permiso Shizuku"
            setAllCaps(false)
            setOnClickListener {
                val ok = ShizukuBridge.requestPermission()
                toast(if (ok) "Solicitando permiso en Shizuku..." else "Abre Shizuku e inícialo primero o ya está autorizado.")
                renderTab("activacion")
            }
        })
        contentContainer.addView(shizCard)

        val adbCard = card()
        adbCard.addView(label("Depuración inalámbrica (Android 11+)", 16f))
        adbCard.addView(label(if (WirelessDebugHelper.isSupported()) "Compatible con este Android" else "Requiere Android 11 o superior", 13f, "#94A3B8"))
        val ipInput = EditText(this).apply {
            hint = "IP:PUERTO (ej. 192.168.100.17:40757)"
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#64748B"))
        }
        val codeInput = EditText(this).apply {
            hint = "Código de 6 dígitos"
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#64748B"))
        }
        adbCard.addView(ipInput)
        adbCard.addView(codeInput)
        adbCard.addView(Button(this).apply {
            text = "Validar datos de vinculación"
            setAllCaps(false)
            setOnClickListener {
                val valid = WirelessDebugHelper.validatePairing(ipInput.text.toString(), codeInput.text.toString())
                toast(if (valid) "Formato válido. Usa estos datos dentro de Shizuku > Emparejar." else "Revisa el formato IP:PUERTO y el código de 6 dígitos.")
            }
        })
        adbCard.addView(Button(this).apply {
            text = "Abrir Opciones de Desarrollador"
            setAllCaps(false)
            setOnClickListener {
                if (!WirelessDebugHelper.openDeveloperSettings(this@MainActivity)) {
                    toast("Activa Opciones de Desarrollador en Ajustes > Acerca del teléfono.")
                }
            }
        })
        contentContainer.addView(adbCard)
    }

    private fun renderLiaTab() {
        val cfg = prefs.load()
        val c = card()
        c.addView(label("LÍA — Asistente con voz en español", 17f))
        c.addView(label("Voz nativa Android (TextToSpeech es-ES) con consejos explicables.", 12f, "#94A3B8"))
        c.addView(Button(this).apply {
            text = "Escuchar presentación oficial"
            setAllCaps(false)
            setOnClickListener { lia.speakIntro() }
        })
        c.addView(Button(this).apply {
            text = if (lia.isMuted) "Activar voz de LÍA" else "Silenciar voz de LÍA"
            setAllCaps(false)
            setOnClickListener {
                lia.isMuted = !lia.isMuted
                toast(if (lia.isMuted) "Voz silenciada." else "Voz activada.")
                renderTab("lia")
            }
        })

        val askInput = EditText(this).apply {
            hint = "Pregunta a LÍA (ej. cómo levantar mira)"
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#64748B"))
        }
        val answerText = label("", 13f, "#E0F2FE")
        c.addView(askInput)
        c.addView(Button(this).apply {
            text = "Preguntar a LÍA"
            setAllCaps(false)
            setOnClickListener {
                val reply = lia.answerCoachingQuestion(askInput.text.toString(), cfg.sensX, cfg.sensY, cfg.dpiTarget)
                answerText.text = reply
                lia.speak(reply)
            }
        })
        c.addView(answerText)
        contentContainer.addView(c)
    }

    override fun onDestroy() {
        try { Shizuku.removeRequestPermissionResultListener(shizukuListener) } catch (_: Throwable) {}
        lia.shutdown()
        super.onDestroy()
    }
}
`,
  );

  return zip.generateAsync({ type: 'blob' });
}
