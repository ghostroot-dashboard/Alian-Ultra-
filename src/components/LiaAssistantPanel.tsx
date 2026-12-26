import { useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Send,
  X,
  Play,
  Square,
  SlidersHorizontal,
  MessageSquare,
} from 'lucide-react';
import {
  ASSETS,
  ChatMessage,
  DragCalibrationSample,
  LIA_INTRO_MESSAGE,
  LiaSettings,
  SensitivityProfile,
} from '../types/alian';
import { speakWithLia, stopLiaSpeech } from '../utils/liaVoice';

interface LiaAssistantProps {
  settings: LiaSettings;
  onUpdateSettings: (patch: Partial<LiaSettings>) => void;
  showConfirmModal: boolean;
  onConfirmAnswer: (accepted: boolean, dontShowAgain: boolean) => void;
  showSettingsModal: boolean;
  onCloseSettingsModal: () => void;
  chatOpen: boolean;
  onCloseChat: () => void;
  onOpenChat: () => void;
  onOpenSettingsModal: () => void;
  activeProfile: SensitivityProfile;
  lastSample: DragCalibrationSample | null;
  onNotify: (msg: string) => void;
}

const QUICK_PROMPTS = [
  '¿Cómo ajusto mi sensibilidad X/Y para levantado rápido?',
  'Explícame qué DPI seguro usar en Android para Free Fire.',
  'Dame un entrenamiento de 10 minutos para mejorar precisión.',
  '¿Qué tamaño de botón de disparo me recomiendas?',
];

export function LiaAssistantPanel({
  settings,
  onUpdateSettings,
  showConfirmModal,
  onConfirmAnswer,
  showSettingsModal,
  onCloseSettingsModal,
  chatOpen,
  onCloseChat,
  onOpenChat,
  onOpenSettingsModal,
  activeProfile,
  lastSample,
  onNotify,
}: LiaAssistantProps) {
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEngineLabel, setVoiceEngineLabel] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'lia-welcome',
      role: 'assistant',
      text: LIA_INTRO_MESSAGE,
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const playVoice = async (text: string) => {
    if (settings.muted) {
      onNotify('La voz de LÍA está silenciada. Actívala para escuchar.');
      return;
    }
    const result = await speakWithLia(text, {
      volume: settings.volume,
      muted: settings.muted,
      preferServerVoice: settings.preferServerVoice,
      onStart: (engine) => {
        setSpeaking(true);
        setVoiceEngineLabel(engine === 'gemini-tts' ? 'Voz neuronal' : 'Voz local');
      },
      onEnd: () => {
        setSpeaking(false);
      },
    });
    if (result === 'failed') {
      setSpeaking(false);
      onNotify('Tu navegador bloqueó o no soporta síntesis de voz en español.');
    }
  };

  const handleStopVoice = () => {
    stopLiaSpeech();
    setSpeaking(false);
  };

  const handleSend = async (preset?: string) => {
    const query = (preset ?? inputText).trim();
    if (!query || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
      timestamp: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText('');
    setSending(true);
    window.setTimeout(() => scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);

    try {
      const res = await fetch('/api/lia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          context: {
            profile: activeProfile.name,
            mode: activeProfile.mode,
            side: activeProfile.side,
            sensX: activeProfile.sensX,
            sensY: activeProfile.sensY,
            dpi: activeProfile.dpiTarget,
            dragVelocity: lastSample ? `${Math.round(lastSample.velocityPxPerSec)} px/s` : 'no medida',
          },
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Error al obtener respuesta de LÍA.');
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, botMsg]);
      window.setTimeout(() => scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);

      if (!settings.muted && settings.enabled) {
        playVoice(data.reply);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No fue posible conectar con LÍA.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: message,
          timestamp: Date.now(),
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating LÍA Avatar (exact bottom-right placement matching Video 2) */}
      {settings.enabled && settings.visible && !chatOpen && (
        <div className="fixed right-2 bottom-[78px] z-30 flex flex-col items-end pointer-events-none select-none">
          <div className="pointer-events-auto relative group">
            <button
              type="button"
              onClick={onOpenChat}
              aria-label="Abrir asistente LÍA"
              className="relative block w-[124px] sm:w-[144px] h-[178px] sm:h-[205px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl overflow-visible"
            >
              <img
                src={ASSETS.liaAvatar}
                alt="Asistente inteligente LÍA"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain object-bottom mix-blend-lighten lia-float drop-shadow-[0_0_24px_rgba(56,189,248,0.28)]"
              />
              {speaking && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-sky-500/85 text-[10px] font-medium text-white shadow">
                  Hablando...
                </span>
              )}
            </button>
            <div className="absolute -left-2 bottom-3 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => (speaking ? handleStopVoice() : playVoice(LIA_INTRO_MESSAGE))}
                aria-label={speaking ? 'Detener voz de LÍA' : 'Escuchar presentación de LÍA'}
                className="w-8 h-8 rounded-full bg-[#0d1629]/90 border border-sky-400/50 text-sky-200 hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                {speaking ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={onOpenSettingsModal}
                aria-label="Abrir ajustes de LÍA"
                className="w-8 h-8 rounded-full bg-[#0d1629]/90 border border-slate-500/50 text-slate-200 hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog matching Screenshot 3 EXACTLY */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-[360px] rounded-2xl bg-[#f8fafc] text-slate-900 p-6 shadow-2xl">
            <h3 className="text-xl font-semibold text-slate-900">Activar Asistente de IA?</h3>
            <p className="text-sm text-slate-700 leading-relaxed mt-3">
              Lía aparece dentro de ALIAN ULTRA. Usa voz en español y respuestas de IA; no graba ni observa otros juegos.
            </p>
            <label className="mt-4 flex items-center gap-3 text-sm text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="w-4 h-4 rounded border-slate-400 accent-sky-600"
              />
              <span>No mostrar otra vez</span>
            </label>
            <div className="mt-6 flex items-center justify-end gap-6">
              <button
                type="button"
                onClick={() => onConfirmAnswer(false, dontShowAgain)}
                className="min-h-[40px] px-3 text-sm font-semibold tracking-wide text-slate-800 hover:text-slate-950 cursor-pointer"
              >
                NO
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirmAnswer(true, dontShowAgain);
                  playVoice(LIA_INTRO_MESSAGE);
                }}
                className="min-h-[40px] px-3 text-sm font-semibold tracking-wide text-slate-950 hover:text-sky-700 cursor-pointer"
              >
                SÍ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ajustes de Lía Modal matching Video 2 EXACTLY */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-[380px] rounded-2xl border border-slate-500/35 bg-[#10141c] text-slate-100 p-5 shadow-2xl space-y-4">
            <h3 className="text-lg font-semibold text-white">Ajustes de Lía</h3>

            <button
              type="button"
              onClick={() => onUpdateSettings({ enabled: !settings.enabled, visible: !settings.enabled })}
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-500/40 bg-[#171d29] hover:border-sky-300/60 flex items-center justify-between text-sm font-medium text-white cursor-pointer"
            >
              <span>Asistente Lía</span>
              <span className="text-xs text-sky-300">{settings.enabled ? 'Activa' : 'Desactivada'}</span>
            </button>

            <p className="text-xs text-slate-400 px-1">
              Activar equivale a elegir SÍ en el aviso inicial. Este cambio se guarda en tu dispositivo.
            </p>

            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ hideIntroPrompt: false });
                onNotify('El aviso de LÍA volverá a mostrarse al iniciar.');
              }}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-500/40 bg-[#171d29] hover:border-sky-300/60 text-sm font-medium text-white cursor-pointer"
            >
              Volver a mostrar el aviso al iniciar
            </button>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-200">Volumen: {settings.volume}%</span>
                {voiceEngineLabel && (
                  <span className="text-[11px] text-slate-400">{voiceEngineLabel}</span>
                )}
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.volume}
                onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                className="alian-slider"
              />
            </div>

            <label className="w-full min-h-[48px] px-4 rounded-xl border border-slate-500/40 bg-[#171d29] flex items-center gap-3 text-sm font-medium text-white cursor-pointer">
              <input
                type="checkbox"
                checked={settings.muted}
                onChange={(e) => {
                  const nextMuted = e.target.checked;
                  onUpdateSettings({ muted: nextMuted });
                  if (nextMuted) handleStopVoice();
                }}
                className="w-4 h-4 accent-sky-400"
              />
              <span>Silenciar voz</span>
            </label>

            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ visible: !settings.visible });
                onNotify(settings.visible ? 'LÍA ocultada.' : 'LÍA visible.');
              }}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-500/40 bg-[#171d29] hover:border-sky-300/60 text-sm font-medium text-white cursor-pointer"
            >
              {settings.visible ? 'Ocultar Lía' : 'Mostrar Lía'}
            </button>

            <button
              type="button"
              onClick={() => {
                playVoice(LIA_INTRO_MESSAGE);
              }}
              className="w-full min-h-[46px] px-4 rounded-xl border border-sky-400/50 bg-[#14233c] hover:bg-[#1a2e4d] text-sm font-medium text-sky-100 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Escuchar presentación oficial</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleStopVoice();
                onUpdateSettings({ enabled: false, visible: false });
                onCloseSettingsModal();
              }}
              className="w-full min-h-[46px] px-4 rounded-xl border border-rose-500/45 bg-[#1b1419] hover:bg-[#2a1922] text-sm font-medium text-rose-200 cursor-pointer"
            >
              Desactivar Lía
            </button>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onCloseSettingsModal}
                className="min-h-[42px] px-5 rounded-xl border border-slate-500/40 bg-[#181e2a] hover:bg-[#222a3a] text-sm font-medium text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full LÍA AI Chat Sheet */}
      {chatOpen && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-[540px] h-[86vh] sm:h-[680px] rounded-t-3xl sm:rounded-2xl border border-slate-500/35 bg-[#080f1d] flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-700/50 bg-[#0c162b]">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={ASSETS.liaAvatar}
                  alt="LÍA"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover object-top border border-sky-400/50 bg-[#060b16] shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                    <span>LÍA — Asistente IA</span>
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    Perfil activo: {activeProfile.name} · X {activeProfile.sensX.toFixed(2)} / Y {activeProfile.sensY.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = !settings.muted;
                    onUpdateSettings({ muted: next });
                    if (next) handleStopVoice();
                  }}
                  aria-label={settings.muted ? 'Activar voz' : 'Silenciar voz'}
                  className="w-9 h-9 rounded-xl border border-slate-600/50 bg-[#101c34] text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  {settings.muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
                </button>
                <button
                  type="button"
                  onClick={onOpenSettingsModal}
                  aria-label="Ajustes de LÍA"
                  className="w-9 h-9 rounded-xl border border-slate-600/50 bg-[#101c34] text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleStopVoice();
                    onCloseChat();
                  }}
                  aria-label="Cerrar chat con LÍA"
                  className="w-9 h-9 rounded-xl border border-slate-600/50 bg-[#101c34] text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-sky-500/20 border border-sky-400/35 text-sky-50'
                        : msg.error
                          ? 'bg-rose-950/50 border border-rose-500/40 text-rose-200'
                          : 'bg-[#101a2f] border border-slate-700/60 text-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                    {msg.role === 'assistant' && !msg.error && (
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => playVoice(msg.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Reproducir voz</span>
                        </button>
                        {speaking && (
                          <button
                            type="button"
                            onClick={handleStopVoice}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-white cursor-pointer"
                          >
                            <Square className="w-3 h-3" />
                            <span>Detener</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-4 py-2.5 bg-[#101a2f] border border-slate-700/60 text-xs text-slate-300 inline-flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-sky-300" />
                    <span>LÍA está pensando...</span>
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Quick Coaching Suggestions */}
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  disabled={sending}
                  className="shrink-0 px-3 py-1.5 rounded-xl border border-slate-600/50 bg-[#0e1930] hover:border-sky-400/60 text-xs text-slate-200 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 border-t border-slate-700/50 bg-[#0b1325] flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Pregúntale a LÍA sobre sensibilidad, DPI o entrenamiento..."
                className="flex-1 min-h-[44px] px-4 rounded-xl border border-slate-700 bg-[#070d19] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                aria-label="Enviar mensaje a LÍA"
                className="w-11 h-11 rounded-xl bg-white hover:bg-sky-100 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
