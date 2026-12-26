import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Gamepad2,
  User,
  Settings,
  Volume2,
  VolumeX,
  Plus,
  MessageSquare,
  Sliders,
  Download,
  ExternalLink,
  Copy,
  Check,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  ASSETS,
  AppView,
  DEFAULT_GAMES,
  DEFAULT_PROFILES,
  DragCalibrationSample,
  InstalledGameEntry,
  LiaSettings,
  OverlayState,
  SensitivityProfile,
  buildAndroidLaunchIntent,
  generateUserId,
} from './types/alian';
import { SnowOverlay } from './components/SnowOverlay';
import { AppDrawer } from './components/AppDrawer';
import { FloatingGameMenu } from './components/FloatingGameMenu';
import { LiaAssistantPanel } from './components/LiaAssistantPanel';
import { SensitivityStudio } from './components/SensitivityStudio';
import { ActivationHub } from './components/ActivationHub';
import {
  AgregarJuegoView,
  AjustesView,
  CuentaView,
  EntrenamientoView,
  GestionAppsView,
  PresetsView,
} from './components/LibraryViews';
import { exportAndroidStudioProject } from './utils/androidExporter';
import { stopLiaSpeech } from './utils/liaVoice';

const STORAGE_KEY = 'alian_ultra_state_v1';

function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    if (Array.isArray(fallback)) return (Array.isArray(parsed) ? parsed : fallback) as T;
    if (typeof fallback === 'object' && fallback !== null) {
      return { ...fallback, ...parsed } as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export default function App() {
  // Core persistent states
  const [userId] = useState<string>(() => {
    try {
      const existing = localStorage.getItem('alian_ultra_uid');
      if (existing) return existing;
      const created = generateUserId();
      localStorage.setItem('alian_ultra_uid', created);
      return created;
    } catch {
      return generateUserId();
    }
  });

  const [profiles, setProfiles] = useState<SensitivityProfile[]>(() =>
    loadPersisted(`${STORAGE_KEY}_profiles`, DEFAULT_PROFILES),
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      return localStorage.getItem(`${STORAGE_KEY}_active_profile`) || DEFAULT_PROFILES[0].id;
    } catch {
      return DEFAULT_PROFILES[0].id;
    }
  });
  const [games, setGames] = useState<InstalledGameEntry[]>(() =>
    loadPersisted(`${STORAGE_KEY}_games`, DEFAULT_GAMES),
  );
  const [liaSettings, setLiaSettings] = useState<LiaSettings>(() =>
    loadPersisted<LiaSettings>(`${STORAGE_KEY}_lia`, {
      enabled: true,
      visible: true,
      muted: false,
      volume: 100,
      hideIntroPrompt: false,
      introPlayedOnce: false,
      preferServerVoice: true,
    }),
  );
  const [overlay, setOverlay] = useState<OverlayState>(() =>
    loadPersisted<OverlayState>(`${STORAGE_KEY}_overlay`, {
      crosshairEnabled: false,
      crosshairStyle: 'cross',
      crosshairSize: 22,
      crosshairColor: '#38bdf8',
      coordinatesEnabled: false,
      touchVisualizerEnabled: false,
      brightnessLevel: 100,
      showSnow: true,
    }),
  );
  const [lastSample, setLastSample] = useState<DragCalibrationSample | null>(null);

  // Navigation & UI overlays
  const [view, setView] = useState<AppView>('juegos');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const [floatingBubbleVisible, setFloatingBubbleVisible] = useState(false);
  const [bubblePos, setBubblePos] = useState({ x: 16, y: 120 });
  const bubbleDragRef = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);

  const [liaConfirmOpen, setLiaConfirmOpen] = useState(false);
  const [liaSettingsOpen, setLiaSettingsOpen] = useState(false);
  const [liaChatOpen, setLiaChatOpen] = useState(false);

  const [pingMs, setPingMs] = useState<number | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Real pointer coordinate & touch ripple trackers
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const enabledGames = games.filter((g) => g.enabled);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_profiles`, JSON.stringify(profiles));
      localStorage.setItem(`${STORAGE_KEY}_active_profile`, activeProfileId);
      localStorage.setItem(`${STORAGE_KEY}_games`, JSON.stringify(games));
      localStorage.setItem(`${STORAGE_KEY}_lia`, JSON.stringify(liaSettings));
      localStorage.setItem(`${STORAGE_KEY}_overlay`, JSON.stringify(overlay));
    } catch {
      // Ignore quota errors
    }
  }, [profiles, activeProfileId, games, liaSettings, overlay]);

  // Show LÍA confirmation dialog after load only if not suppressed
  useEffect(() => {
    if (!liaSettings.hideIntroPrompt && !liaSettings.introPlayedOnce) {
      const t = window.setTimeout(() => {
        setLiaConfirmOpen(true);
      }, 600);
      return () => window.clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real server latency check (GET /api/health)
  useEffect(() => {
    let active = true;
    const measurePing = async () => {
      try {
        const t0 = performance.now();
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (res.ok && active) {
          setPingMs(Math.max(1, Math.round(performance.now() - t0)));
        } else if (active) {
          setPingMs(null);
        }
      } catch {
        if (active) setPingMs(null);
      }
    };
    measurePing();
    const interval = window.setInterval(measurePing, 20000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  // Real pointer tracking for Coordenadas & Toques overlays
  useEffect(() => {
    if (!overlay.coordinatesEnabled && !overlay.touchVisualizerEnabled) return;

    const handleMove = (e: PointerEvent) => {
      if (overlay.coordinatesEnabled) {
        setCoords({ x: Math.round(e.clientX), y: Math.round(e.clientY) });
      }
    };
    const handleDown = (e: PointerEvent) => {
      if (overlay.touchVisualizerEnabled) {
        const id = Date.now() + Math.random();
        setRipples((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY }]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((r) => r.id !== id));
        }, 560);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerdown', handleDown);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
    };
  }, [overlay.coordinatesEnabled, overlay.touchVisualizerEnabled]);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(userId);
      setCopiedUid(true);
      notify('ID copiado al portapapeles.');
      window.setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      notify(userId);
    }
  };

  const handleSaveProfile = (updated: SensitivityProfile) => {
    setProfiles((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (exists) return prev.map((p) => (p.id === updated.id ? updated : p));
      return [updated, ...prev];
    });
    setActiveProfileId(updated.id);
  };

  const handleCreateProfile = (name: string) => {
    const newProf: SensitivityProfile = {
      ...activeProfile,
      id: `custom-${Date.now()}`,
      name,
      active: true,
      updatedAt: Date.now(),
    };
    setProfiles((prev) => [newProf, ...prev]);
    setActiveProfileId(newProf.id);
    notify(`Perfil "${name}" creado.`);
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activeProfileId === id && next[0]) setActiveProfileId(next[0].id);
      return next.length > 0 ? next : DEFAULT_PROFILES;
    });
    notify('Perfil eliminado.');
  };

  const handleResetProfile = (id: string) => {
    const base = DEFAULT_PROFILES.find((p) => p.id === id) || DEFAULT_PROFILES[0];
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              sensX: base.sensX,
              sensY: base.sensY,
              dpiTarget: base.dpiTarget,
              fireButtonSize: base.fireButtonSize,
              updatedAt: Date.now(),
            }
          : p,
      ),
    );
    notify('Valores restablecidos.');
  };

  const handleToggleGame = (id: string) => {
    setGames((prev) => prev.map((g) => (g.id === id ? { ...g, enabled: !g.enabled } : g)));
  };

  const handleAddCustomGame = (name: string, packageName: string) => {
    setGames((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name,
        packageName,
        category: 'custom',
        enabled: true,
        description: 'Paquete Android registrado manualmente',
      },
    ]);
  };

  const handleExportAndroid = async () => {
    try {
      setExporting(true);
      const blob = await exportAndroidStudioProject(activeProfile);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ALIAN-ULTRA-Android.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify('Proyecto Android Studio descargado (ALIAN-ULTRA-Android.zip).');
    } catch {
      notify('Error al generar el archivo ZIP de Android.');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmLia = (accepted: boolean, dontShowAgain: boolean) => {
    setLiaConfirmOpen(false);
    setLiaSettings((prev) => ({
      ...prev,
      enabled: accepted,
      visible: accepted,
      hideIntroPrompt: dontShowAgain ? true : prev.hideIntroPrompt,
      introPlayedOnce: true,
    }));
    if (!accepted) {
      stopLiaSpeech();
    }
  };

  const handleBubbleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    bubbleDragRef.current = {
      dx: e.clientX - bubblePos.x,
      dy: e.clientY - bubblePos.y,
      moved: false,
    };
  };

  const handleBubbleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!bubbleDragRef.current) return;
    const nx = Math.max(8, Math.min(window.innerWidth - 64, e.clientX - bubbleDragRef.current.dx));
    const ny = Math.max(8, Math.min(window.innerHeight - 64, e.clientY - bubbleDragRef.current.dy));
    if (Math.abs(nx - bubblePos.x) > 4 || Math.abs(ny - bubblePos.y) > 4) {
      bubbleDragRef.current.moved = true;
    }
    setBubblePos({ x: nx, y: ny });
  };

  const handleBubbleUp = () => {
    const moved = bubbleDragRef.current?.moved;
    bubbleDragRef.current = null;
    if (!moved) {
      setFloatingBubbleVisible(false);
      setFloatingMenuOpen(true);
    }
  };

  return (
    <div className="min-h-screen alian-backdrop text-slate-100 relative overflow-x-hidden flex flex-col">
      <SnowOverlay enabled={overlay.showSnow} />

      {/* Real Screen Brightness Dimmer */}
      {overlay.brightnessLevel < 100 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[90] bg-black transition-opacity"
          style={{ opacity: Math.min(0.65, (100 - overlay.brightnessLevel) / 100) }}
        />
      )}

      {/* Real Crosshair Overlay (Mira) */}
      {overlay.crosshairEnabled && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center">
          <svg
            width={overlay.crosshairSize * 2}
            height={overlay.crosshairSize * 2}
            viewBox="0 0 40 40"
            className="drop-shadow-[0_0_6px_rgba(0,0,0,0.9)]"
          >
            <line x1="20" y1="4" x2="20" y2="15" stroke={overlay.crosshairColor} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="20" y1="25" x2="20" y2="36" stroke={overlay.crosshairColor} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="4" y1="20" x2="15" y2="20" stroke={overlay.crosshairColor} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="25" y1="20" x2="36" y2="20" stroke={overlay.crosshairColor} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="20" cy="20" r="2.2" fill="#ffffff" />
          </svg>
        </div>
      )}

      {/* Real Pointer Coordinates Overlay */}
      {overlay.coordinatesEnabled && (
        <div className="pointer-events-none fixed top-16 right-4 z-[85] px-3 py-1.5 rounded-lg border border-sky-400/40 bg-[#070f20]/90 font-mono-num text-xs text-sky-200 shadow-lg">
          X: {coords.x} · Y: {coords.y}
        </div>
      )}

      {/* Real Touch Visualizer Ripples */}
      {overlay.touchVisualizerEnabled &&
        ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            className="pointer-events-none fixed z-[84] w-10 h-10 rounded-full border-2 border-sky-300 bg-sky-400/20 touch-ripple"
            style={{ left: r.x, top: r.y }}
          />
        ))}

      {/* Draggable Floating ALIAN ULTRA Bubble (when minimized from Game Menu) */}
      {floatingBubbleVisible && !floatingMenuOpen && (
        <button
          type="button"
          onPointerDown={handleBubbleDown}
          onPointerMove={handleBubbleMove}
          onPointerUp={handleBubbleUp}
          aria-label="Restaurar menú flotante ALIAN ULTRA"
          style={{ left: bubblePos.x, top: bubblePos.y }}
          className="fixed z-[75] w-14 h-14 rounded-2xl border border-sky-300/70 bg-[#091326]/92 shadow-[0_0_24px_rgba(56,189,248,0.4)] p-1.5 touch-none cursor-grab active:cursor-grabbing"
        >
          <img
            src={ASSETS.logo}
            alt="ALIAN ULTRA"
            referrerPolicy="no-referrer"
            className="w-full h-full rounded-xl object-cover pointer-events-none"
          />
        </button>
      )}

      {/* Top Bar — Exact Reference Layout */}
      <header className="sticky top-0 z-30 h-[58px] px-3 sm:px-6 bg-[#070d1d]/82 backdrop-blur-md border-b border-slate-700/35">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={ASSETS.logo}
              alt="ALIAN ULTRA"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-sky-400/40 shrink-0"
            />
            <span className="font-display text-sm sm:text-base font-semibold tracking-wide text-white whitespace-nowrap shrink-0">
              ALIAN ULTRA
            </span>
            <button
              type="button"
              onClick={() => setFloatingMenuOpen(true)}
              title="Abrir menú flotante de juego"
              className="px-3 py-1 rounded-full border border-sky-400/70 bg-[#10203a] hover:bg-[#193056] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Menú
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyUid}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-600/60 bg-[#0b1325] text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer max-w-[155px]"
            >
              <span className="truncate">{userId}</span>
              {copiedUid ? <Check className="w-3 h-3 text-emerald-300 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
            </button>

            <span
              title={pingMs !== null ? 'Latencia real del servidor ALIAN ULTRA' : 'Sin conexión con servidor'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-600/60 bg-[#0b1325] font-mono-num text-[11px] font-medium text-white whitespace-nowrap shrink-0"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  pingMs !== null ? 'bg-emerald-400' : 'bg-rose-500'
                }`}
              />
              <span>{pingMs !== null ? `${pingMs}ms` : 'Offline'}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-[110px]">
        {view === 'juegos' && (
          <div className="space-y-5">
            {/* Compact Status & Sensitivity Overview Cards (replacing fake credits with real X/Y telemetry) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="rounded-2xl border border-slate-600/35 bg-[#0c111d]/92 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Perfil de sensibilidad activo</p>
                    <p className="font-display font-mono-num text-2xl sm:text-3xl font-semibold text-white mt-1">
                      X {activeProfile.sensX.toFixed(2)} <span className="text-slate-500">/</span> Y {activeProfile.sensY.toFixed(2)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('sensibilidad')}
                    className="min-h-[38px] px-3.5 rounded-xl border border-slate-600/60 bg-[#141c2e] hover:border-sky-300 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
                  >
                    Ajustar
                  </button>
                </div>

                {/* Progress bar showing Y ratio */}
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-200 transition-all"
                    style={{ width: `${Math.min(100, Math.round(((activeProfile.sensY - 0.5) / 2) * 100))}%` }}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  {activeProfile.name} · {activeProfile.mode} · Zona {activeProfile.side} · DPI guía {activeProfile.dpiTarget} dp
                </p>
              </section>

              <section className="rounded-2xl border border-slate-600/35 bg-[#0c111d]/92 p-5 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Conexión Android nativa</p>
                    <p className="font-display text-xl font-semibold text-white mt-1">
                      Shizuku / Depuración inalámbrica
                    </p>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Entorno web activo (sin simulación). Descarga el proyecto Kotlin nativo para detectar Free Fire real y usar el servicio flotante sobre el juego.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setView('activacion')}
                    className="min-h-[38px] px-4 rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Configurar conexión
                  </button>
                  <button
                    type="button"
                    onClick={() => setFloatingMenuOpen(true)}
                    className="min-h-[38px] px-4 rounded-xl border border-slate-600/60 bg-[#141c2e] hover:border-sky-300 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Menú flotante</span>
                  </button>
                </div>
              </section>
            </div>

            {/* BIBLIOTECA DE JUEGOS (exact match Screenshot 1 & Video 2) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-sm sm:text-base font-semibold tracking-[0.08em] text-white">
                  BIBLIOTECA DE JUEGOS
                </h2>
                <button
                  type="button"
                  onClick={() => setView('agregar_juego')}
                  className="min-h-[38px] px-4 rounded-xl border border-slate-600/60 bg-[#0d1424] hover:border-sky-300/70 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar juego</span>
                </button>
              </div>

              {enabledGames.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0b1222]/80 p-8 text-center space-y-2">
                  <p className="text-sm text-slate-300">No hay juegos activos en tu biblioteca.</p>
                  <button
                    type="button"
                    onClick={() => setView('agregar_juego')}
                    className="text-xs font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    + Agregar Free Fire ahora
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {enabledGames.map((game) => (
                    <article
                      key={game.id}
                      className="rounded-2xl border border-slate-600/40 bg-[#0d1424]/92 overflow-hidden flex flex-col"
                    >
                      <div className="relative h-32 bg-[#060b16] overflow-hidden">
                        {game.bannerUrl ? (
                          <img
                            src={game.bannerUrl}
                            alt={game.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-900/40 to-slate-900">
                            <Gamepad2 className="w-10 h-10 text-sky-300/70" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0d1424] via-transparent to-transparent" />
                      </div>

                      <div className="p-4 pt-2 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-white">{game.name}</h3>
                          <p className="text-xs font-mono text-slate-400 truncate mt-0.5">
                            {game.packageName}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={buildAndroidLaunchIntent(game.packageName)}
                            onClick={() =>
                              notify(
                                `Intent Android enviado para ${game.name}. En PC o iOS usa el proyecto Android nativo.`,
                              )
                            }
                            className="min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Abrir</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => setFloatingMenuOpen(true)}
                            className="min-h-[40px] px-3 rounded-xl border border-slate-600/60 bg-[#142038] hover:border-sky-300 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Menú</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Bottom quick row matching Screenshot 1 (Chat / Inventario -> Real tools) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-[540px] pt-2">
              <button
                type="button"
                onClick={() => setLiaChatOpen(true)}
                className="min-h-[54px] px-4 rounded-2xl border border-slate-600/45 bg-[#0e1422]/92 hover:border-sky-300/70 text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-sky-300" />
                <span>Chat LÍA</span>
              </button>
              <button
                type="button"
                onClick={() => setView('sensibilidad')}
                className="min-h-[54px] px-4 rounded-2xl border border-slate-600/45 bg-[#0e1422]/92 hover:border-sky-300/70 text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-cyan-300" />
                <span>Sensibilidad</span>
              </button>
              <button
                type="button"
                onClick={handleExportAndroid}
                disabled={exporting}
                className="col-span-2 sm:col-span-1 min-h-[54px] px-4 rounded-2xl border border-slate-600/45 bg-[#0e1422]/92 hover:border-sky-300/70 text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-amber-300" />
                <span>{exporting ? 'Exportando...' : 'APK Nativo'}</span>
              </button>
            </div>
          </div>
        )}

        {view === 'sensibilidad' && (
          <SensitivityStudio
            profiles={profiles}
            activeProfile={activeProfile}
            onSelectProfile={setActiveProfileId}
            onSaveProfile={handleSaveProfile}
            onCreateProfile={handleCreateProfile}
            onDeleteProfile={handleDeleteProfile}
            onResetProfile={handleResetProfile}
            onBack={() => setView('juegos')}
            onAskLia={() => setLiaChatOpen(true)}
            lastSample={lastSample}
            onCalibrationSample={setLastSample}
            onNotify={notify}
          />
        )}

        {view === 'activacion' && (
          <ActivationHub
            onBack={() => setView('ajustes')}
            onExportAndroid={handleExportAndroid}
            exporting={exporting}
            activeProfile={activeProfile}
            onNotify={notify}
          />
        )}

        {view === 'agregar_juego' && (
          <AgregarJuegoView
            games={games}
            onToggleGame={handleToggleGame}
            onAddCustomGame={handleAddCustomGame}
            onBack={() => setView('juegos')}
            onNotify={notify}
          />
        )}

        {view === 'gestion_apps' && (
          <GestionAppsView
            onBack={() => setView('ajustes')}
            onOpenExport={() => setView('activacion')}
          />
        )}

        {view === 'ajustes' && (
          <AjustesView
            overlay={overlay}
            onUpdateOverlay={(patch) => setOverlay((prev) => ({ ...prev, ...patch }))}
            onOpenActivation={() => setView('activacion')}
            onOpenSensitivity={() => setView('sensibilidad')}
            onOpenGestionApps={() => setView('gestion_apps')}
            onOpenLiaSettings={() => setLiaSettingsOpen(true)}
            onExportAndroid={handleExportAndroid}
          />
        )}

        {view === 'cuenta' && (
          <CuentaView
            userId={userId}
            onOpenActivation={() => setView('activacion')}
            onOpenSensitivity={() => setView('sensibilidad')}
            onNotify={notify}
          />
        )}

        {view === 'entrenamiento' && (
          <EntrenamientoView
            onBack={() => setView('juegos')}
            onAskLia={() => setLiaChatOpen(true)}
          />
        )}

        {view === 'presets' && (
          <PresetsView
            profiles={profiles}
            activeProfile={activeProfile}
            onSaveProfile={handleSaveProfile}
            onBack={() => setView('juegos')}
            onNotify={notify}
          />
        )}
      </main>

      {/* Bottom Navigation Bar — Exact Match to Reference APK */}
      <footer className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-gradient-to-t from-[#04070e] via-[#04070e]/95 to-transparent pt-2 pb-3 px-3">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2.5">
          {/* Left Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menú lateral"
            className="w-12 h-12 rounded-2xl border border-slate-700/70 bg-[#0d1424]/95 hover:border-sky-400/60 text-sky-300 flex items-center justify-center shrink-0 shadow-lg cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Central Pill Tabs: Juegos / Mi cuenta / Ajustes */}
          <nav className="flex-1 h-12 rounded-2xl border border-slate-700/70 bg-[#0d1424]/95 p-1 grid grid-cols-3 gap-1 shadow-lg">
            <button
              type="button"
              onClick={() => setView('juegos')}
              className={`rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                view === 'juegos' || view === 'agregar_juego' || view === 'sensibilidad' || view === 'entrenamiento' || view === 'presets'
                  ? 'border border-slate-400/50 bg-[#182236] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4 shrink-0" />
              <span className="truncate">Juegos</span>
            </button>
            <button
              type="button"
              onClick={() => setView('cuenta')}
              className={`rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                view === 'cuenta'
                  ? 'border border-slate-400/50 bg-[#182236] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate">Cuenta</span>
            </button>
            <button
              type="button"
              onClick={() => setView('ajustes')}
              className={`rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                view === 'ajustes' || view === 'activacion' || view === 'gestion_apps'
                  ? 'border border-slate-400/50 bg-[#182236] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">Ajustes</span>
            </button>
          </nav>

          {/* Right Action Button: Mute/Unmute or LÍA trigger */}
          <button
            type="button"
            onClick={() => {
              if (!liaSettings.enabled) {
                setLiaConfirmOpen(true);
              } else {
                const next = !liaSettings.muted;
                setLiaSettings((prev) => ({ ...prev, muted: next }));
                if (next) stopLiaSpeech();
                notify(next ? 'Voz de LÍA silenciada.' : 'Voz de LÍA activada.');
              }
            }}
            aria-label={liaSettings.muted ? 'Activar voz de LÍA' : 'Silenciar voz de LÍA'}
            className="w-12 h-12 rounded-2xl border border-slate-700/70 bg-[#0d1424]/95 hover:border-sky-400/60 text-white flex items-center justify-center shrink-0 shadow-lg cursor-pointer"
          >
            {liaSettings.muted ? (
              <VolumeX className="w-5 h-5 text-slate-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-white" />
            )}
          </button>
        </div>
      </footer>

      {/* Drawer Menu */}
      <AppDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={setView}
        onOpenFloatingMenu={() => setFloatingMenuOpen(true)}
        onOpenLiaChat={() => setLiaChatOpen(true)}
        onExportAndroid={handleExportAndroid}
        exporting={exporting}
      />

      {/* Landscape Floating Game Menu (Screenshot 6 + Video 1) */}
      <FloatingGameMenu
        open={floatingMenuOpen}
        onClose={() => setFloatingMenuOpen(false)}
        onMinimize={() => {
          setFloatingMenuOpen(false);
          setFloatingBubbleVisible(true);
          notify('Menú minimizado a burbuja flotante arrastrable.');
        }}
        activeProfile={activeProfile}
        onSaveProfile={handleSaveProfile}
        overlay={overlay}
        onUpdateOverlay={(patch) => setOverlay((prev) => ({ ...prev, ...patch }))}
        volume={liaSettings.volume}
        onChangeVolume={(val) => setLiaSettings((prev) => ({ ...prev, volume: val }))}
        onOpenFullSensitivity={() => setView('sensibilidad')}
        onOpenSettings={() => setView('ajustes')}
        onNotify={notify}
      />

      {/* LÍA AI Assistant, Confirm Modal, Ajustes de Lía, and Floating Character */}
      <LiaAssistantPanel
        settings={liaSettings}
        onUpdateSettings={(patch) => setLiaSettings((prev) => ({ ...prev, ...patch }))}
        showConfirmModal={liaConfirmOpen}
        onConfirmAnswer={handleConfirmLia}
        showSettingsModal={liaSettingsOpen}
        onCloseSettingsModal={() => setLiaSettingsOpen(false)}
        chatOpen={liaChatOpen}
        onCloseChat={() => setLiaChatOpen(false)}
        onOpenChat={() => setLiaChatOpen(true)}
        onOpenSettingsModal={() => setLiaSettingsOpen(true)}
        activeProfile={activeProfile}
        lastSample={lastSample}
        onNotify={notify}
      />

      {/* Clean In-App Toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] px-4 py-2.5 rounded-xl border border-sky-400/45 bg-[#0b162c]/95 text-xs sm:text-sm text-white shadow-2xl text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
