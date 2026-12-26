# ALIAN ULTRA — Proyecto Android Nativo (`android/`)

Este directorio contiene la aplicación Android nativa completa en **Kotlin + Gradle 8.9 + Android SDK 35** lista para compilar **`ALIAN_ULTRA.apk` (Release firmada)** automáticamente mediante **GitHub Actions** (`.github/workflows/build-apk.yml`).

## Cómo descargar `ALIAN_ULTRA.apk`
1. Conecta y sube este proyecto a GitHub (con el botón **GitHub** de AI Studio).
2. En tu repositorio de GitHub, abre la pestaña **Actions**.
3. Selecciona **Compilar ALIAN_ULTRA.apk (Release Firmada)** y pulsa **Run workflow** (o se ejecuta automáticamente al hacer push en `android/**`).
4. Cuando finalice en verde, baja a **Artifacts → ALIAN_ULTRA-Release-APK** para descargar `ALIAN_ULTRA.apk` y su verificación `ALIAN_ULTRA.apk.sha256`.

## Funciones nativas reales incluidas
- **Menú flotante global (`OverlayService.kt`)**: usa `WindowManager` + `TYPE_APPLICATION_OVERLAY` + `ServiceCompat.startForeground(..., FOREGROUND_SERVICE_TYPE_SPECIAL_USE)`. Permanece sobre Free Fire, se minimiza a burbuja arrastrable con el logo real, se expande al tocar, guarda su posición `(x, y)` y mira no bloqueante (`FLAG_NOT_TOUCHABLE`).
- **Detección y lanzamiento real de Free Fire (`InstalledAppsRepository.kt`)**: `PackageManager.queryIntentActivities` con `<queries>` para `com.dts.freefireth` y `com.dts.freefiremax`.
- **Shizuku real (`ShizukuBridge.kt`)**: `dev.rikka.shizuku:api:13.1.5` con `pingBinder()`, `checkSelfPermission()` y listener de autorización.
- **Depuración inalámbrica (`WirelessDebugHelper.kt`)**: acceso directo a Opciones de Desarrollador y validador IP:PUERTO + código de 6 dígitos.
- **Asistente LÍA (`LiaVoiceEngine.kt`)**: voz nativa en español (`TextToSpeech` `es-ES`) con la presentación oficial y consejos explicables.
