package com.alian.ultra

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
import com.alian.ultra.bridge.ShizukuStatus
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

        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(12))
            setBackgroundColor(Color.parseColor("#081020"))
        }
        topBar.addView(ImageView(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(34), dp(34))
            scaleType = ImageView.ScaleType.CENTER_CROP
            setImageResource(R.drawable.alian_logo)
        })
        topBar.addView(TextView(this).apply {
            text = "  ALIAN ULTRA"
            textSize = 18f
            setTextColor(Color.WHITE)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        })
        topBar.addView(Button(this).apply {
            text = "Flotante"
            isAllCaps = false
            setOnClickListener { ensureOverlayPermissionAndStart() }
        })
        root.addView(topBar)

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
                isAllCaps = false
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
        layoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(12) }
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
                    Uri.parse("package:$packageName")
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
        statusCard.addView(label("Perfil activo: ${cfg.profileName} (${cfg.mode})", 15f))
        statusCard.addView(label("Sensibilidad X %.2f · Y %.2f · DPI guía %d dp".format(cfg.sensX, cfg.sensY, cfg.dpiTarget), 13f, "#94A3B8"))
        statusCard.addView(label(if (OverlayService.isRunning) "Menú flotante global: ACTIVO" else "Menú flotante global: INACTIVO", 12f, if (OverlayService.isRunning) "#38BDF8" else "#94A3B8"))
        statusCard.addView(Button(this).apply {
            text = if (OverlayService.isRunning) "Detener menú flotante" else "Activar menú flotante sobre Free Fire"
            isAllCaps = false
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
        val libHeader = label("Juegos detectados en Android (${apps.size})", 16f)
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
                text = if (app.isFreeFire) "Abrir ${app.label} con menú flotante" else "Abrir ${app.label}"
                isAllCaps = false
                setOnClickListener {
                    prefs.save(prefs.load().copy(selectedGamePackage = app.packageName))
                    if (Settings.canDrawOverlays(this@MainActivity)) {
                        startFloatingOverlayIfPermitted()
                    }
                    if (!appsRepo.launchApp(app.packageName)) {
                        toast("No se pudo abrir ${app.label}")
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
                isAllCaps = false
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

        val dpiTxt = label("DPI guía: ${cfg.dpiTarget} dp", 14f)
        val dpiBar = SeekBar(this).apply {
            max = 640
            progress = (cfg.dpiTarget - 360).coerceIn(0, 640)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, p: Int, f: Boolean) {
                    val v = 360 + p
                    dpiTxt.text = "DPI guía: $v dp"
                    if (f) { cfg = cfg.copy(dpiTarget = v); prefs.save(cfg) }
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        c.addView(dpiTxt); c.addView(dpiBar)

        c.addView(Button(this).apply {
            text = "Restablecer valores"
            isAllCaps = false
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
            isAllCaps = false
            setOnClickListener { ensureOverlayPermissionAndStart() }
        })
        contentContainer.addView(ovCard)

        val shizCard = card()
        shizCard.addView(label("Iniciar mediante Shizuku", 16f))
        shizCard.addView(label(ShizukuBridge.getStatusLabel(status), 13f, if (status == ShizukuStatus.READY) "#38BDF8" else "#F59E0B"))
        shizCard.addView(Button(this).apply {
            text = "Verificar / Solicitar permiso Shizuku"
            isAllCaps = false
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
            isAllCaps = false
            setOnClickListener {
                val valid = WirelessDebugHelper.validatePairing(ipInput.text.toString(), codeInput.text.toString())
                toast(if (valid) "Formato válido. Usa estos datos dentro de Shizuku > Emparejar." else "Revisa el formato IP:PUERTO y el código de 6 dígitos.")
            }
        })
        adbCard.addView(Button(this).apply {
            text = "Abrir Opciones de Desarrollador"
            isAllCaps = false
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
            isAllCaps = false
            setOnClickListener { lia.speakIntro() }
        })
        c.addView(Button(this).apply {
            text = if (lia.isMuted) "Activar voz de LÍA" else "Silenciar voz de LÍA"
            isAllCaps = false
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
            isAllCaps = false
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
