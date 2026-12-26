package com.alian.ultra.assistant

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

class LiaVoiceEngine(context: Context, private val onReady: () -> Unit = {}) : TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = TextToSpeech(context.applicationContext, this)
    private var ready = false
    var isMuted: Boolean = false

    companion object {
        const val OFFICIAL_INTRO =
            "Esta es ALIAN ULTRA, una herramienta creada para llevar la personalización y la experiencia de Free Fire a otro nivel. Nunca antes visto. Gracias a Alian Ultra, fue posible."
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val result = tts?.setLanguage(Locale.forLanguageTag("es-ES"))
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
        tts?.speak(message, TextToSpeech.QUEUE_FLUSH, null, "lia_${System.currentTimeMillis()}")
    }

    fun speakIntro() = speak(OFFICIAL_INTRO)

    fun answerCoachingQuestion(question: String, sensX: Float, sensY: Float, dpi: Int): String {
        val q = question.lowercase(Locale.ROOT)
        return when {
            "cabeza" in q || "headshot" in q || "mira" in q ->
                "Con tu ajuste actual X %.2f y Y %.2f, practica levantados rectos y cortos en Isla de Entrenamiento. Mantén el botón de disparo entre 44%% y 52%% para tener mejor recorrido vertical.".format(sensX, sensY)
            "dpi" in q || "ancho" in q ->
                "Tu DPI guía es %d dp. En Android puedes ajustarlo en Opciones de desarrollador > Ancho más pequeño, subiendo en pasos de 40 dp sin usar extremos que afecten el sistema.".format(dpi)
            "sensibilidad" in q || "x" in q || "y" in q ->
                "Actualmente tienes X %.2f y Y %.2f. Si la mira se pasa de la cabeza, baja Y en 0.08; si se queda en el pecho, sube Y poco a poco y evita movimientos bruscos hacia los lados.".format(sensX, sensY)
            "flotante" in q || "overlay" in q || "free fire" in q ->
                "El menú flotante usa el servicio nativo WindowManager con TYPE_APPLICATION_OVERLAY. Concede el permiso Mostrar sobre otras aplicaciones y no se cerrará al abrir el Free Fire original."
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
