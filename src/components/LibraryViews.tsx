import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  AlertTriangle,
  Copy,
  Check,
  Plus,
  ExternalLink,
  Download,
  Share2,
  Sparkles,
  Target,
  Crosshair,
  ShieldCheck,
} from 'lucide-react';
import {
  ASSETS,
  InstalledGameEntry,
  OverlayState,
  SensitivityProfile,
  buildAndroidLaunchIntent,
  decodePresetCode,
  encodePresetCode,
} from '../types/alian';

/* ---------------- AGREGAR JUEGO (Screenshot 9) ---------------- */
export function AgregarJuegoView({
  games,
  onToggleGame,
  onAddCustomGame,
  onBack,
  onNotify,
}: {
  games: InstalledGameEntry[];
  onToggleGame: (id: string) => void;
  onAddCustomGame: (name: string, packageName: string) => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const [customPkg, setCustomPkg] = useState('');

  const filtered = games.filter(
    (g) =>
      g.name.toLowerCase().includes(query.toLowerCase()) ||
      g.packageName.toLowerCase().includes(query.toLowerCase()),
  );

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customName.trim();
    const cleanPkg = customPkg.trim();
    if (!cleanName || !/^[a-zA-Z0-9._-]+$/.test(cleanPkg) || !cleanPkg.includes('.')) {
      onNotify('Ingresa un nombre válido y un paquete Android real (ej. com.dts.freefireth).');
      return;
    }
    onAddCustomGame(cleanName, cleanPkg);
    setCustomName('');
    setCustomPkg('');
    onNotify(`${cleanName} agregado a la biblioteca.`);
  };

  return (
    <div className="space-y-4 pb-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-white hover:text-sky-200 min-h-[44px] cursor-pointer"
      >
        <ChevronLeft className="w-6 h-6" />
        <span className="text-xl font-medium">Agregar juego</span>
      </button>

      <div className="flex items-center gap-2.5 px-4 min-h-[48px] rounded-2xl border border-slate-700/70 bg-[#0b1325]">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar juegos para agregar"
          className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      <p className="text-xs text-slate-400 leading-relaxed px-1">
        En navegador web, la detección automática completa del sistema Android está bloqueada por seguridad; puedes activar Free Fire / Free Fire MAX o añadir cualquier paquete instalado manualmente. Para escanear automáticamente todas tus apps usa el proyecto Kotlin descargable en <strong className="text-slate-200">Activación</strong>.
      </p>

      <div className="space-y-2.5">
        {filtered.map((game) => (
          <div
            key={game.id}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-slate-700/50 bg-[#0c1424]/90"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {game.bannerUrl ? (
                <img
                  src={game.bannerUrl}
                  alt={game.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-600/40"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-400/35 flex items-center justify-center font-display font-bold text-sky-200 shrink-0">
                  {game.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-white truncate">{game.name}</p>
                <p className="text-xs font-mono text-slate-400 truncate">{game.packageName}</p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={game.enabled}
              onClick={() => onToggleGame(game.id)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                game.enabled ? 'bg-sky-400' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  game.enabled ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {/* Add custom Android package */}
      <form
        onSubmit={handleAddCustom}
        className="rounded-2xl border border-slate-700/60 bg-[#0b1325] p-4 space-y-3"
      >
        <h3 className="text-sm font-semibold text-white inline-flex items-center gap-2">
          <Plus className="w-4 h-4 text-sky-300" />
          <span>Registrar otro paquete Android</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Nombre (ej. Call of Duty Mobile)"
            className="min-h-[42px] px-3 rounded-xl border border-slate-700 bg-[#060b16] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
          <input
            type="text"
            value={customPkg}
            onChange={(e) => setCustomPkg(e.target.value)}
            placeholder="Paquete (ej. com.activision.callofduty.shooter)"
            className="min-h-[42px] px-3 rounded-xl border border-slate-700 bg-[#060b16] text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
        </div>
        <button
          type="submit"
          className="min-h-[42px] px-5 rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-xs font-semibold cursor-pointer"
        >
          Agregar a la biblioteca
        </button>
      </form>
    </div>
  );
}

/* ---------------- GESTIÓN DE APLICACIONES (Screenshot 4) ---------------- */
export function GestionAppsView({
  onBack,
  onOpenExport,
}: {
  onBack: () => void;
  onOpenExport: () => void;
}) {
  const apps = [
    { name: 'ALIAN ULTRA', pkg: 'com.alian.ultra', active: true, note: 'Autorizada en el proyecto Kotlin nativo' },
    { name: 'Free Fire', pkg: 'com.dts.freefireth', active: false, note: 'Solo lectura de lanzamiento vía <queries>' },
    { name: 'Free Fire MAX', pkg: 'com.dts.freefiremax', active: false, note: 'Solo lectura de lanzamiento vía <queries>' },
    { name: 'Shizuku', pkg: 'moe.shizuku.privileged.api', active: false, note: 'Requerido en Android para permisos avanzados' },
  ];

  return (
    <div className="space-y-4 pb-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-white hover:text-sky-200 min-h-[44px] cursor-pointer"
      >
        <ChevronLeft className="w-6 h-6" />
        <span className="text-xl font-medium">Gestión de aplicaciones</span>
      </button>

      <div className="rounded-2xl border border-slate-700/60 bg-[#0d1526] divide-y divide-slate-800 overflow-hidden">
        {apps.map((app) => (
          <div key={app.pkg} className="flex items-center justify-between gap-3 px-4 py-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#16223a] border border-slate-600/40 flex items-center justify-center shrink-0 overflow-hidden">
                {app.pkg === 'com.alian.ultra' ? (
                  <img
                    src={ASSETS.logo}
                    alt="ALIAN ULTRA"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-sky-300" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{app.name}</p>
                <p className="text-xs font-mono text-slate-400 truncate">{app.pkg}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{app.note}</p>
              </div>
            </div>
            <span className={`text-xs font-medium shrink-0 ${app.active ? 'text-sky-300' : 'text-slate-400'}`}>
              {app.active ? 'Lista' : 'Nativo'}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onOpenExport}
        className="w-full min-h-[48px] rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Ir a Activación / Descargar APK Nativo</span>
      </button>
    </div>
  );
}

/* ---------------- AJUSTES (Screenshot 5) ---------------- */
export function AjustesView({
  overlay,
  onUpdateOverlay,
  onOpenActivation,
  onOpenSensitivity,
  onOpenGestionApps,
  onOpenLiaSettings,
  onExportAndroid,
}: {
  overlay: OverlayState;
  onUpdateOverlay: (patch: Partial<OverlayState>) => void;
  onOpenActivation: () => void;
  onOpenSensitivity: () => void;
  onOpenGestionApps: () => void;
  onOpenLiaSettings: () => void;
  onExportAndroid: () => void;
}) {
  return (
    <div className="space-y-4 pb-12">
      {/* Activación requerida banner (exact match Screenshot 5) */}
      <button
        type="button"
        onClick={onOpenActivation}
        className="w-full min-h-[58px] px-4 rounded-2xl border border-slate-700/65 bg-[#121620] hover:border-amber-400/50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
      >
        <span className="flex items-center gap-3 text-white font-medium text-[15px]">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <span>Activación requerida</span>
        </span>
        <ChevronRight className="w-5 h-5 text-slate-400" />
      </button>

      {/* Ajustes básicos card (exact match Screenshot 5) */}
      <section className="rounded-2xl border border-slate-700/65 bg-[#121620] p-4 space-y-1">
        <p className="text-sm text-slate-400 px-1 pb-2">Ajustes básicos</p>

        <button
          type="button"
          onClick={onOpenSensitivity}
          className="w-full min-h-[50px] px-1 flex items-center justify-between text-[15px] font-medium text-white hover:text-sky-200 border-b border-slate-800/70 cursor-pointer"
        >
          <span>Administrar controles y sensibilidad X/Y</span>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenGestionApps}
          className="w-full min-h-[50px] px-1 flex items-center justify-between text-[15px] font-medium text-white hover:text-sky-200 border-b border-slate-800/70 cursor-pointer"
        >
          <span>Gestión de aplicaciones (Shizuku)</span>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onExportAndroid}
          className="w-full min-h-[50px] px-1 flex items-center justify-between text-[15px] font-medium text-white hover:text-sky-200 border-b border-slate-800/70 cursor-pointer"
        >
          <span>Exportar proyecto Android Nativo (.zip)</span>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        <div className="w-full min-h-[50px] px-1 flex items-center justify-between text-[15px] font-medium text-white border-b border-slate-800/70">
          <span>Efecto nieve ambiental</span>
          <button
            type="button"
            role="switch"
            aria-checked={overlay.showSnow}
            onClick={() => onUpdateOverlay({ showSnow: !overlay.showSnow })}
            className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
              overlay.showSnow ? 'bg-sky-400' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                overlay.showSnow ? 'left-5.5' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        <div className="w-full min-h-[50px] px-1 flex items-center justify-between text-[15px]">
          <span className="font-medium text-white">Idioma</span>
          <span className="text-slate-400 text-sm">Español</span>
        </div>

        <div className="pt-3">
          <button
            type="button"
            onClick={onOpenLiaSettings}
            className="w-full min-h-[48px] rounded-xl bg-[#dce2ea] hover:bg-white text-slate-900 font-semibold text-base transition-colors cursor-pointer"
          >
            Asistente Lía
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------------- MI CUENTA (Screenshot 10) ---------------- */
export function CuentaView({
  userId,
  onOpenActivation,
  onOpenSensitivity,
  onNotify,
}: {
  userId: string;
  onOpenActivation: () => void;
  onOpenSensitivity: () => void;
  onNotify: (msg: string) => void;
}) {
  const [vipKey, setVipKey] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(userId);
      setCopiedId(true);
      onNotify('ID de dispositivo copiado.');
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      onNotify(userId);
    }
  };

  const handleCheckKey = () => {
    if (!vipKey.trim()) {
      onNotify('Ingresa una clave para verificar.');
      return;
    }
    onNotify('No hay servidor de suscripciones VIP conectado en esta versión; todas las funciones de ALIAN ULTRA están desbloqueadas gratis.');
  };

  return (
    <div className="space-y-4 pb-12">
      <button
        type="button"
        onClick={onOpenSensitivity}
        className="w-full min-h-[52px] px-4 rounded-2xl border border-sky-400/50 bg-[#0b1528]/90 hover:border-sky-300 text-white text-sm sm:text-base font-medium cursor-pointer"
      >
        Tutorial para Activar sensibilidad X/Y
      </button>

      {/* Honest Device ID card */}
      <div className="rounded-2xl border border-slate-700/60 bg-[#0d1424] p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-400">Identificador local de configuración</p>
          <p className="font-mono text-sm text-white truncate mt-0.5">{userId}</p>
        </div>
        <button
          type="button"
          onClick={handleCopyId}
          className="w-10 h-10 rounded-xl border border-slate-600/60 bg-[#141f36] text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
        >
          {copiedId ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>

      {/* Reference-faithful ULTRA card (honest: no fake key sales) */}
      <div className="rounded-2xl border border-violet-500/45 bg-[#101220] p-5 space-y-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">ALIAN ULTRA — ACCESO COMPLETO</h3>
          <p className="text-sm text-slate-400 mt-1 leading-relaxed">
            Esta edición incluye Sensibilidad X/Y, calibrador táctil real, menú flotante, asistente LÍA con voz en español y exportador Kotlin Android sin cobros ni keys bloqueadas.
          </p>
        </div>

        <input
          type="text"
          value={vipKey}
          onChange={(e) => setVipKey(e.target.value)}
          placeholder="ULTRA-KEY-OPCIONAL"
          className="w-full min-h-[46px] px-4 rounded-xl border border-slate-700 bg-[#0b0e18] text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
        />

        <button
          type="button"
          onClick={handleCheckKey}
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-400 hover:to-indigo-400 text-white text-sm font-semibold cursor-pointer"
        >
          Verificar clave
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenActivation}
        className="w-full min-h-[50px] rounded-2xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <ExternalLink className="w-4 h-4" />
        <span>Configurar Shizuku y Depuración Inalámbrica</span>
      </button>
    </div>
  );
}

/* ---------------- ENTRENAMIENTO / APRENDER ---------------- */
export function EntrenamientoView({
  onBack,
  onAskLia,
}: {
  onBack: () => void;
  onAskLia: () => void;
}) {
  const drills = [
    {
      title: '1. Calibración de botón de disparo',
      body: 'Coloca el botón entre 44% y 54% de tamaño en la zona inferior derecha. Si es demasiado grande perderás recorrido vertical para levantar mira.',
      icon: <Target className="w-5 h-5 text-sky-300" />,
    },
    {
      title: '2. Técnica de arrastre en "J" (Escopetas / Desert)',
      body: 'Al estar muy cerca del objetivo, baja ligeramente el pulgar un instante y luego realiza un trazado vertical rápido y limpio. Evita sacudir el dedo hacia los lados.',
      icon: <Crosshair className="w-5 h-5 text-cyan-300" />,
    },
    {
      title: '3. DPI y velocidad de puntero sin riesgos',
      body: 'Si tu teléfono es gama media/baja en 60 Hz, prueba incrementos de +40 dp en Ancho más pequeño hasta sentir fluidez sin perder control en larga distancia.',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-300" />,
    },
  ];

  return (
    <div className="space-y-4 pb-12">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-white hover:text-sky-200 min-h-[44px] cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
          <span className="text-xl font-medium">Aprender y entrenar</span>
        </button>
        <button
          type="button"
          onClick={onAskLia}
          className="min-h-[40px] px-3.5 rounded-xl border border-sky-400/50 bg-[#10203a] text-xs font-medium text-sky-100 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Preguntar a LÍA</span>
        </button>
      </div>

      <div className="space-y-3">
        {drills.map((d) => (
          <article key={d.title} className="rounded-2xl border border-slate-700/60 bg-[#0c1424]/90 p-5 space-y-2">
            <div className="flex items-center gap-2.5">
              {d.icon}
              <h3 className="text-base font-semibold text-white">{d.title}</h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{d.body}</p>
          </article>
        ))}
      </div>

      <a
        href={buildAndroidLaunchIntent('com.dts.freefireth')}
        className="w-full min-h-[48px] rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2"
      >
        <ExternalLink className="w-4 h-4" />
        <span>Abrir Free Fire para practicar en Isla de Entrenamiento</span>
      </a>
    </div>
  );
}

/* ---------------- PRESETS POR CÓDIGO ---------------- */
export function PresetsView({
  profiles,
  activeProfile,
  onSaveProfile,
  onBack,
  onNotify,
}: {
  profiles: SensitivityProfile[];
  activeProfile: SensitivityProfile;
  onSaveProfile: (p: SensitivityProfile) => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}) {
  const [importText, setImportText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyPreset = async (prof: SensitivityProfile) => {
    const code = encodePresetCode(prof);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(prof.id);
      onNotify(`Código copiado para "${prof.name}".`);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify(code);
    }
  };

  const handleImport = () => {
    const decoded = decodePresetCode(importText);
    if (!decoded) {
      onNotify('Código inválido. Debe comenzar con AU-.');
      return;
    }
    onSaveProfile(decoded);
    setImportText('');
    onNotify(`Preset "${decoded.name}" importado y activado.`);
  };

  return (
    <div className="space-y-4 pb-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-white hover:text-sky-200 min-h-[44px] cursor-pointer"
      >
        <ChevronLeft className="w-6 h-6" />
        <span className="text-xl font-medium">Presets por código</span>
      </button>

      <div className="rounded-2xl border border-slate-700/60 bg-[#0c1424]/90 p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Importar código oficial</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Pega aquí un código AU-..."
            className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-700 bg-[#070d19] text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="button"
            onClick={handleImport}
            className="min-h-[44px] px-5 rounded-xl bg-white text-slate-950 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Importar
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {profiles.map((prof) => {
          const code = encodePresetCode(prof);
          return (
            <div
              key={prof.id}
              className={`rounded-2xl border p-4 space-y-2.5 ${
                prof.id === activeProfile.id
                  ? 'border-sky-400/65 bg-[#101e36]'
                  : 'border-slate-700/60 bg-[#0c1424]/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-white">{prof.name}</h4>
                  <p className="text-xs font-mono-num text-slate-400 mt-0.5">
                    {prof.mode} · {prof.side} · X {prof.sensX.toFixed(2)} · Y {prof.sensY.toFixed(2)} · DPI {prof.dpiTarget}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyPreset(prof)}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-600/60 bg-[#0b1325] text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === prof.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedId === prof.id ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
              <code className="block text-[11px] font-mono text-sky-200/80 bg-[#060b16] px-3 py-2 rounded-lg truncate">
                {code}
              </code>
            </div>
          );
        })}
      </div>
    </div>
  );
}
