# ALIAN ULTRA

Proyecto completo de **ALIAN ULTRA**:
- **Aplicación web / PWA** (`src/`, `server.ts`) con interfaz de referencia, sensibilidad X/Y, calibrador táctil real y asistente inteligente **LÍA** con voz en español.
- **Proyecto Android nativo** (`android/`) en Kotlin + Gradle 8.9 + Android SDK 35, con:
  - Menú flotante global (`OverlayService.kt` con `WindowManager` + `TYPE_APPLICATION_OVERLAY` + `FOREGROUND_SERVICE_TYPE_SPECIAL_USE`).
  - Detección y lanzamiento real de Free Fire / Free Fire MAX (`PackageManager`).
  - Puente real de **Shizuku** (`13.1.5`) y guía de depuración inalámbrica Android 11+.
  - Asistente **LÍA** con voz nativa (`TextToSpeech` `es-ES`).
  - Iconos reales (`mipmap-*` y `drawable/`).
- **Compilación automática APK Release** (`.github/workflows/build-apk.yml`): genera, firma, verifica (`apksigner` + `aapt2` + SHA-256) y sube **`ALIAN_ULTRA.apk`** en **Actions → Artifacts → ALIAN_ULTRA-Release-APK**.
