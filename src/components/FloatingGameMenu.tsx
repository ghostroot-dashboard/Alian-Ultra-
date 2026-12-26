import { useEffect, useState } from 'react';
import {
  Hand,
  Settings,
  Activity,
  Crosshair,
  Spline,
  Square,
  RotateCw,
  Target,
  CircleDashed,
  Trash2,
  LogOut,
  Power,
  Share2,
  CloudDownload,
  Minus,
  Plus,
  X,
  Check,
  Copy,
} from 'lucide-react';
import {
  ASSETS,
  OverlayState,
  SensMode,
  SensSide,
  SensitivityProfile,
  encodePresetCode,
  decodePresetCode,
} from '../types/alian';

interface FloatingGameMenuProps {
  open: boolean;
  onClose: () => void;
  onMinimize: () => void;
  activeProfile: SensitivityProfile;
  onSaveProfile: (profile: SensitivityProfile) => void;
  overlay: OverlayState;
  onUpdateOverlay: (patch: Partial<OverlayState>) => void;
  volume: number;
  onChangeVolume: (val: number) => void;
  onOpenFullSensitivity: () => void;
  onOpenSettings: () => void;
  onNotify: (msg: string) => void;
}

type SubPanel = 'none' | 'sensitivity' | 'resolution' | 'monitor' | 'load_preset';

export function FloatingGameMenu({
  open,
  onClose,
  onMinimize,
  activeProfile,
  onSaveProfile,
  overlay,
  onUpdateOverlay,
  volume,
  onChangeVolume,
  onOpenFullSensitivity,
  onOpenSettings,
  onNotify,
}: FloatingGameMenuProps) {
  const [nowText, setNowText] = useState('');
  const [fps, setFps] = useState(0);
  const [memoryPct, setMemoryPct] = useState<number | null>(null);
  const [cpuCores, setCpuCores] = useState<number | null>(null);
  const [subPanel, setSubPanel] = useState<SubPanel>('none');

  // Local draft state for the Sensibilidad global subpanel (matches Video 1)
  const [draftMode, setDraftMode] = useState<SensMode>(activeProfile.mode);
  const [draftSide, setDraftSide] = useState<SensSide>(activeProfile.side);
  const [draftGlobal, setDraftGlobal] = useState<boolean>(activeProfile.globalEnabled);
  const [draftX, setDraftX] = useState<number>(activeProfile.sensX);
  const [draftY, setDraftY] = useState<number>(activeProfile.sensY);
  const [presetInput, setPresetInput] = useState('');
  const [presetError, setPresetError] = useState('');
  const [dpiCalc, setDpiCalc] = useState(activeProfile.dpiTarget);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftMode(activeProfile.mode);
      setDraftSide(activeProfile.side);
      setDraftGlobal(activeProfile.globalEnabled);
      setDraftX(activeProfile.sensX);
      setDraftY(activeProfile.sensY);
      setDpiCalc(activeProfile.dpiTarget);
    }
  }, [open, activeProfile]);

  // Live clock matching reference top-right HH:MM PM
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setNowText(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      );
    };
    updateClock();
    const t = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(t);
  }, []);

  // Real browser FPS via requestAnimationFrame & real hardware info (no fake 100% metrics)
  useEffect(() => {
    if (!open) return;

    if (typeof navigator !== 'undefined' && 'hardwareConcurrency' in navigator) {
      setCpuCores(navigator.hardwareConcurrency || null);
    }

    let frameCount = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frameCount += 1;
      const elapsed = now - lastTime;
      if (elapsed >= 800) {
        setFps(Math.round((frameCount * 1000) / elapsed));
        frameCount = 0;
        lastTime = now;

        const perfAny = performance as Performance & {
          memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
        };
        if (perfAny.memory && perfAny.memory.jsHeapSizeLimit > 0) {
          setMemoryPct(Math.round((perfAny.memory.usedJSHeapSize / perfAny.memory.jsHeapSizeLimit) * 100));
        } else {
          setMemoryPct(null);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  if (!open) return null;

  const handleSharePreset = async () => {
    const code = encodePresetCode(activeProfile);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      onNotify(`Código copiado: ${code.slice(0, 18)}...`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify(`Código generado: ${code}`);
    }
  };

  const handleLoadPreset = () => {
    setPresetError('');
    const decoded = decodePresetCode(presetInput);
    if (!decoded) {
      setPresetError('Código inválido. Debe comenzar con AU- y provenir de ALIAN ULTRA.');
      return;
    }
    onSaveProfile(decoded);
    setSubPanel('none');
    setPresetInput('');
    onNotify(`Preset "${decoded.name}" cargado.`);
  };

  const handleClearTemp = () => {
    try {
      sessionStorage.clear();
      if (typeof caches !== 'undefined') {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
      }
      onNotify('Caché temporal de la sesión web limpiada. (El navegador no controla la RAM de otras apps Android).');
    } catch {
      onNotify('Limpieza completada en la sesión actual.');
    }
  };

  const handleOrientation = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orient = screen.orientation as ScreenOrientation & { lock?: (t: string) => Promise<void> };
      if (orient && typeof orient.lock === 'function') {
        const next = window.innerHeight > window.innerWidth ? 'landscape' : 'portrait';
        await orient.lock(next);
        onNotify(`Orientación cambiada a ${next === 'landscape' ? 'horizontal' : 'vertical'}.`);
      } else {
        onNotify('Gira el teléfono para cambiar entre modo horizontal y vertical.');
      }
    } catch {
      onNotify('Tu navegador no permite bloquear orientación sin instalar la app nativa.');
    }
  };

  const handleSaveSensDraft = () => {
    onSaveProfile({
      ...activeProfile,
      mode: draftMode,
      side: draftSide,
      globalEnabled: draftGlobal,
      sensX: Number(draftX.toFixed(2)),
      sensY: Number(draftY.toFixed(2)),
      updatedAt: Date.now(),
    });
    setSubPanel('none');
    onNotify(`Perfil guardado: ${draftMode} · X ${draftX.toFixed(2)} / Y ${draftY.toFixed(2)}`);
  };

  const tileBase =
    'min-h-[68px] rounded-xl border border-slate-500/35 bg-[#12161f]/90 hover:bg-[#1a2232] hover:border-sky-300/60 active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 text-white cursor-pointer';
  const tileActive = 'border-sky-300/90 bg-[#1e2c44] shadow-[0_0_16px_rgba(125,211,252,0.16)]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-[920px] max-h-[94vh] overflow-y-auto rounded-2xl border border-slate-400/25 bg-[#0e1118]/96 shadow-[0_28px_80px_rgba(0,0,0,0.8)] text-slate-100">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 pt-4 pb-3 border-b border-slate-700/45">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={ASSETS.logo}
              alt="ALIAN ULTRA"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover border border-sky-400/30 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-semibold tracking-[0.06em] text-white leading-tight truncate">
                ALIAN ULTRA
              </h2>
              <p className="text-[11px] tracking-[0.14em] text-slate-400 font-medium">
                MENÚ DE JUEGO
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-display font-mono-num text-base sm:text-lg text-slate-100 tracking-wide whitespace-nowrap">
              {nowText || '12:00 PM'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú flotante"
              className="w-9 h-9 rounded-lg border border-slate-600/50 bg-[#151a26] hover:bg-[#1e2636] flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Reference Grid: 01 CONTROLES | RENDIMIENTO | 02 SISTEMA */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_144px_1fr] gap-4 items-stretch">
            {/* 01 CONTROLES */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs tracking-[0.12em] font-semibold">
                <span className="text-slate-400 font-mono-num">01</span>
                <span className="text-slate-100">CONTROLES</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullSensitivity();
                  }}
                  className={tileBase}
                >
                  <Hand className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Controles</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className={tileBase}
                >
                  <Settings className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Ajustes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubPanel(subPanel === 'monitor' ? 'none' : 'monitor')}
                  className={`${tileBase} ${subPanel === 'monitor' ? tileActive : ''}`}
                >
                  <Activity className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Monitor</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !overlay.crosshairEnabled;
                    onUpdateOverlay({ crosshairEnabled: next });
                    onNotify(next ? 'Mira táctica activada en pantalla.' : 'Mira táctica desactivada.');
                  }}
                  className={`${tileBase} ${overlay.crosshairEnabled ? tileActive : ''}`}
                >
                  <Crosshair className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Mira</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubPanel(subPanel === 'sensitivity' ? 'none' : 'sensitivity')}
                  className={`${tileBase} ${subPanel === 'sensitivity' ? tileActive : ''}`}
                >
                  <Spline className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Sensibilidad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubPanel(subPanel === 'resolution' ? 'none' : 'resolution')}
                  className={`${tileBase} ${subPanel === 'resolution' ? tileActive : ''}`}
                >
                  <Square className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Resolución</span>
                </button>
              </div>
            </div>

            {/* CENTER RENDIMIENTO (honest real browser telemetry) */}
            <div className="rounded-xl border border-slate-500/35 bg-[#10141e] px-3 py-4 flex flex-row lg:flex-col items-center justify-around lg:justify-center gap-3 text-center">
              <p className="text-[10px] tracking-[0.16em] text-slate-400 font-semibold hidden lg:block">
                RENDIMIENTO
              </p>
              <div>
                <p className="font-display font-mono-num text-4xl font-semibold text-white leading-none">
                  {fps > 0 ? fps : '--'}
                </p>
                <p className="text-[11px] tracking-[0.12em] text-slate-400 mt-1">FPS</p>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full max-w-[160px] pt-1 border-t-0 lg:border-t border-slate-700/50">
                <div>
                  <p className="font-mono-num text-xs font-semibold text-white">
                    {cpuCores ? `${cpuCores}C` : 'N/D'}
                  </p>
                  <p className="text-[10px] text-slate-400 tracking-wide">CPU</p>
                </div>
                <div>
                  <p className="font-mono-num text-xs font-semibold text-white">
                    {memoryPct !== null ? `${memoryPct}%` : 'N/D'}
                  </p>
                  <p className="text-[10px] text-slate-400 tracking-wide">JS RAM</p>
                </div>
              </div>
            </div>

            {/* 02 SISTEMA */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs tracking-[0.12em] font-semibold">
                <span className="text-slate-400 font-mono-num">02</span>
                <span className="text-slate-100">SISTEMA</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={handleOrientation} className={tileBase}>
                  <RotateCw className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Orientación</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !overlay.coordinatesEnabled;
                    onUpdateOverlay({ coordinatesEnabled: next });
                    onNotify(next ? 'Coordenadas X/Y en vivo activadas.' : 'Coordenadas desactivadas.');
                  }}
                  className={`${tileBase} ${overlay.coordinatesEnabled ? tileActive : ''}`}
                >
                  <Target className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Coordenadas</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !overlay.touchVisualizerEnabled;
                    onUpdateOverlay({ touchVisualizerEnabled: next });
                    onNotify(next ? 'Visualizador de toques activado.' : 'Visualizador de toques desactivado.');
                  }}
                  className={`${tileBase} ${overlay.touchVisualizerEnabled ? tileActive : ''}`}
                >
                  <CircleDashed className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Toques</span>
                </button>
                <button type="button" onClick={handleClearTemp} className={tileBase}>
                  <Trash2 className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Limpiar caché</span>
                </button>
                <button type="button" onClick={onClose} className={tileBase}>
                  <LogOut className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Volver a la app</span>
                </button>
                <button type="button" onClick={onMinimize} className={tileBase}>
                  <Power className="w-4 h-4 text-slate-200" />
                  <span className="text-xs font-medium whitespace-nowrap">Minimizar</span>
                </button>
              </div>
            </div>
          </div>

          {/* 03 PRESETS POR CÓDIGO */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs tracking-[0.12em] font-semibold">
              <span className="text-slate-400 font-mono-num">03</span>
              <span className="text-slate-100">PRESETS POR CÓDIGO</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleSharePreset}
                className="min-h-[48px] rounded-xl border border-slate-500/35 bg-[#12161f]/90 hover:bg-[#1b2435] hover:border-sky-300/60 transition-colors flex items-center justify-center gap-2.5 text-sm font-medium text-white cursor-pointer"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
                <span>{copiedCode ? 'Código copiado' : 'Compartir Preset'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSubPanel(subPanel === 'load_preset' ? 'none' : 'load_preset')}
                className="min-h-[48px] rounded-xl border border-slate-500/35 bg-[#12161f]/90 hover:bg-[#1b2435] hover:border-sky-300/60 transition-colors flex items-center justify-center gap-2.5 text-sm font-medium text-white cursor-pointer"
              >
                <CloudDownload className="w-4 h-4" />
                <span>Cargar Preset</span>
              </button>
            </div>
          </div>

          {/* Bottom Sliders: Brillo & Volumen (real CSS screen dimmer + real LÍA audio volume) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <label className="flex items-center gap-3 text-sm text-slate-200">
              <span className="w-16 shrink-0 font-medium">Brillo</span>
              <input
                type="range"
                min={35}
                max={100}
                value={overlay.brightnessLevel}
                onChange={(e) => onUpdateOverlay({ brightnessLevel: Number(e.target.value) })}
                className="alian-slider flex-1"
              />
              <span className="font-mono-num text-xs text-slate-400 w-9 text-right">
                {overlay.brightnessLevel}%
              </span>
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-200">
              <span className="w-16 shrink-0 font-medium">Volumen</span>
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                className="alian-slider flex-1"
              />
              <span className="font-mono-num text-xs text-slate-400 w-9 text-right">{volume}%</span>
            </label>
          </div>
        </div>

        {/* Subpanel: Sensibilidad global (EXACT replica of Video 1) */}
        {subPanel === 'sensitivity' && (
          <div className="border-t border-slate-700/60 bg-[#0d111a] p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-white">Sensibilidad global</h3>
                <p className="text-xs text-slate-400 mt-0.5 max-w-xl">
                  Configura tu perfil X/Y y zona táctil. Nota honesta: el navegador guarda y calcula tu configuración; para usar el servicio flotante sobre Free Fire exporta el proyecto Android nativo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="w-8 h-8 rounded-lg border border-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode selector: Normal / iPhone / HS */}
            <div className="grid grid-cols-3 gap-2">
              {(['Normal', 'iPhone', 'HS'] as SensMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setDraftMode(m);
                    if (m === 'Normal') {
                      setDraftX(1.0);
                      setDraftY(1.0);
                    } else if (m === 'iPhone') {
                      setDraftX(1.18);
                      setDraftY(1.32);
                    } else {
                      setDraftX(1.08);
                      setDraftY(1.48);
                    }
                  }}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    draftMode === m
                      ? 'border-sky-300 bg-[#1a2740] text-white'
                      : 'border-slate-700 bg-[#131823] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Toggle row */}
            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-slate-700/70 bg-[#111722]">
              <span className="text-sm font-medium text-white">Sensibilidad global</span>
              <button
                type="button"
                role="switch"
                aria-checked={draftGlobal}
                onClick={() => setDraftGlobal(!draftGlobal)}
                className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer ${
                  draftGlobal ? 'bg-sky-400' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    draftGlobal ? 'left-6' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Interactive Zone Preview: Izquierda / Todos / Derecha */}
            <div className="rounded-xl border border-slate-700/70 bg-[#0b101b] p-3 space-y-3">
              <div className="relative h-20 rounded-lg overflow-hidden border border-slate-700/60 bg-[#060a14]">
                <img
                  src={ASSETS.freeFireBanner}
                  alt="Vista previa de zona táctil"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-35"
                />
                <div className="absolute inset-0 grid grid-cols-2">
                  <div
                    className={`border-r border-slate-500/40 flex items-center justify-center text-xs font-medium transition-colors ${
                      draftSide === 'Izquierda' || draftSide === 'Todos'
                        ? 'bg-sky-400/20 text-sky-100'
                        : 'bg-black/40 text-slate-500'
                    }`}
                  >
                    Zona izquierda
                  </div>
                  <div
                    className={`flex items-center justify-center text-xs font-medium transition-colors ${
                      draftSide === 'Derecha' || draftSide === 'Todos'
                        ? 'bg-sky-400/20 text-sky-100'
                        : 'bg-black/40 text-slate-500'
                    }`}
                  >
                    Zona disparo / cámara
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Izquierda', 'Todos', 'Derecha'] as SensSide[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setDraftSide(s)}
                    className={`min-h-[40px] rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      draftSide === s
                        ? 'border-sky-300 bg-[#1a2740] text-white'
                        : 'border-slate-700 bg-[#131823] text-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Y & X Sliders */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-white">Sensibilidad Y:</span>
                  <span className="font-mono-num font-semibold text-sky-200">{draftY.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.02}
                    value={draftY}
                    onChange={(e) => setDraftY(Number(e.target.value))}
                    className="alian-slider flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setDraftY((v) => Math.max(0.5, Number((v - 0.05).toFixed(2))))}
                    aria-label="Reducir Sensibilidad Y"
                    className="w-10 h-10 rounded-xl border border-slate-600/60 bg-[#141a27] hover:bg-[#1e273a] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftY((v) => Math.min(2.5, Number((v + 0.05).toFixed(2))))}
                    aria-label="Aumentar Sensibilidad Y"
                    className="w-10 h-10 rounded-xl border border-slate-600/60 bg-[#141a27] hover:bg-[#1e273a] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-white">Sensibilidad X:</span>
                  <span className="font-mono-num font-semibold text-sky-200">{draftX.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.02}
                    value={draftX}
                    onChange={(e) => setDraftX(Number(e.target.value))}
                    className="alian-slider flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setDraftX((v) => Math.max(0.5, Number((v - 0.05).toFixed(2))))}
                    aria-label="Reducir Sensibilidad X"
                    className="w-10 h-10 rounded-xl border border-slate-600/60 bg-[#141a27] hover:bg-[#1e273a] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftX((v) => Math.min(2.5, Number((v + 0.05).toFixed(2))))}
                    aria-label="Aumentar Sensibilidad X"
                    className="w-10 h-10 rounded-xl border border-slate-600/60 bg-[#141a27] hover:bg-[#1e273a] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="min-h-[46px] rounded-xl border border-slate-600/60 bg-[#131823] hover:bg-[#1c2333] text-sm font-medium text-slate-200 cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="button"
                onClick={handleSaveSensDraft}
                className="min-h-[46px] rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-sm font-semibold cursor-pointer"
              >
                GUARDAR
              </button>
            </div>
          </div>
        )}

        {/* Subpanel: Monitor real */}
        {subPanel === 'monitor' && (
          <div className="border-t border-slate-700/60 bg-[#0d111a] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Monitor real del entorno</h3>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="rounded-xl border border-slate-700/60 bg-[#111722] p-3">
                <p className="text-xs text-slate-400">Tasa de cuadros</p>
                <p className="font-mono-num text-lg font-semibold text-white mt-0.5">{fps} FPS</p>
              </div>
              <div className="rounded-xl border border-slate-700/60 bg-[#111722] p-3">
                <p className="text-xs text-slate-400">Resolución viewport</p>
                <p className="font-mono-num text-lg font-semibold text-white mt-0.5">
                  {typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : 'N/D'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700/60 bg-[#111722] p-3">
                <p className="text-xs text-slate-400">Hilos CPU reportados</p>
                <p className="font-mono-num text-lg font-semibold text-white mt-0.5">
                  {cpuCores ?? 'N/D'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700/60 bg-[#111722] p-3">
                <p className="text-xs text-slate-400">Memoria JS usada</p>
                <p className="font-mono-num text-lg font-semibold text-white mt-0.5">
                  {memoryPct !== null ? `${memoryPct}%` : 'N/D'}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              Estos valores provienen directamente de las APIs públicas del navegador (`requestAnimationFrame`, `hardwareConcurrency`, `performance.memory`). No son datos simulados.
            </p>
          </div>
        )}

        {/* Subpanel: Resolución / DPI calculator */}
        {subPanel === 'resolution' && (
          <div className="border-t border-slate-700/60 bg-[#0d111a] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Calculadora de DPI (Ancho mínimo Android)</h3>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Ancho mínimo objetivo</span>
                  <span className="font-mono-num font-semibold text-sky-200">{dpiCalc} dp</span>
                </div>
                <input
                  type="range"
                  min={360}
                  max={1000}
                  step={10}
                  value={dpiCalc}
                  onChange={(e) => setDpiCalc(Number(e.target.value))}
                  className="alian-slider"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onSaveProfile({ ...activeProfile, dpiTarget: dpiCalc, updatedAt: Date.now() });
                  onNotify(`DPI guía actualizado a ${dpiCalc} dp.`);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-white text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Guardar DPI guía
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Para aplicarlo legítimamente en Android: Ajustes &gt; Opciones de desarrollador &gt; Ancho más pequeño. No superes valores extremos para evitar reinicios de pantalla.
            </p>
          </div>
        )}

        {/* Subpanel: Cargar Preset por código */}
        {subPanel === 'load_preset' && (
          <div className="border-t border-slate-700/60 bg-[#0d111a] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Cargar Preset por código</h3>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={presetInput}
                onChange={(e) => {
                  setPresetInput(e.target.value);
                  setPresetError('');
                }}
                placeholder="Pega tu código AU-..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-700 bg-[#090d16] text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={handleLoadPreset}
                className="min-h-[44px] px-5 rounded-xl bg-white text-slate-950 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                Aplicar código
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
              <span>Tu código actual: {encodePresetCode(activeProfile).slice(0, 26)}...</span>
              <button
                type="button"
                onClick={handleSharePreset}
                className="text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar actual
              </button>
            </div>
            {presetError && <p className="text-xs text-rose-400">{presetError}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
