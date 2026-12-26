package com.alian.ultra.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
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
import androidx.core.app.ServiceCompat
import com.alian.ultra.MainActivity
import com.alian.ultra.R
import com.alian.ultra.data.SensitivityPrefs
import kotlin.math.abs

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
    private var isExpanded = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        prefs = SensitivityPrefs(this)
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager

        val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, buildNotification(), fgType)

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
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val bounds = windowManager.currentWindowMetrics.bounds
            bounds.width() to bounds.height()
        } else {
            val dm = DisplayMetrics()
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.getRealMetrics(dm)
            dm.widthPixels to dm.heightPixels
        }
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

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }

        val bubble = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            background = makeRoundedBg("#E60A1324", "#9938BDF8", 16)
            setPadding(dp(6), dp(6), dp(6), dp(6))
            addView(ImageView(this@OverlayService).apply {
                layoutParams = LinearLayout.LayoutParams(dp(42), dp(42))
                scaleType = ImageView.ScaleType.CENTER_CROP
                setImageResource(R.drawable.alian_logo)
            })
        }

        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = makeRoundedBg("#EB0A1221", "#667DD3FC", 16)
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(dp(250), LinearLayout.LayoutParams.WRAP_CONTENT)
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 0, 0, dp(8))
        }
        val title = TextView(this).apply {
            text = "ALIAN ULTRA · ${config.mode}"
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

        panel.addView(TextView(this).apply {
            text = "DPI guía: ${config.dpiTarget} dp · Perfil: ${config.profileName}"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11f
            setPadding(0, dp(6), 0, dp(8))
        })

        panel.addView(Button(this).apply {
            text = if (config.crosshairEnabled) "Mira táctica: ACTIVA" else "Mira táctica: OFF"
            textSize = 11f
            isAllCaps = false
            setOnClickListener {
                val cur = prefs.load()
                val next = !cur.crosshairEnabled
                prefs.save(cur.copy(crosshairEnabled = next))
                text = if (next) "Mira táctica: ACTIVA" else "Mira táctica: OFF"
                if (next) showCrosshairOverlay() else removeCrosshairOverlay()
            }
        })

        val rowActions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(4), 0, 0)
        }
        rowActions.addView(Button(this).apply {
            text = "Abrir App"
            textSize = 11f
            isAllCaps = false
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener {
                startActivity(Intent(this@OverlayService, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                setExpandedState(false)
            }
        })
        rowActions.addView(Button(this).apply {
            text = "Cerrar"
            textSize = 11f
            isAllCaps = false
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener { stopSelf() }
        })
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
                    try {
                        rootView?.let { windowManager.updateViewLayout(it, params) }
                    } catch (_: IllegalArgumentException) {}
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
