import { useRef, useState } from 'react';
import {
  ChevronLeft,
  Plus,
  Minus,
  RotateCcw,
  Trash2,
  Copy,
  Check,
  Info,
  Sparkles,
  Crosshair,
} from 'lucide-react';
import {
  DragCalibrationSample,
  SensMode,
  SensSide,
  SensitivityProfile,
  encodePresetCode,
} from '../types/alian';

interface SensitivityStudioProps {
  profiles: SensitivityProfile[];
  activeProfile: SensitivityProfile;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: SensitivityProfile) => void;
  onCreateProfile: (name: string) => void;
  onDeleteProfile: (id: string) => void;
  onResetProfile: (id: string) => void;
  onBack: () => void;
  onAskLia: () => void;
  lastSample: DragCalibrationSample | null;
  onCalibrationSample: (sample: DragCalibrationSample) => void;
  onNotify: (msg: string) => void;
}

export function SensitivityStudio({
  profiles,
  activeProfile,
  onSelectProfile,
  onSaveProfile,
  onCreateProfile,
  onDeleteProfile,
  onResetProfile,
  onBack,
  onAskLia,
  lastSample,
  onCalibrationSample,
  onNotify,
}: SensitivityStudioProps) {
  const [newProfileName, setNewProfileName] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Real Touch Drag Calibration Pad state
  const dragStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const [dragTrail, setDragTrail] = useState<{ x: number; y: number }[]>([]);
  const [liveStatus, setLiveStatus] = useState('Desliza hacia arriba dentro del recuadro para medir tu arrastre real.');

  const updateField = <K extends keyof SensitivityProfile>(key: K, value: SensitivityProfile[K]) => {
    onSaveProfile({
      ...activeProfile,
      [key]: value,
      updatedAt: Date.now(),
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    dragStartRef.current = { x, y, t: performance.now() };
    setDragTrail([{ x, y }]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setDragTrail((prev) => [...prev.slice(-28), { x: e.clientX - rect.left, y: e.clientY - rect.top }]);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;
    const dx = Math.abs(endX - dragStartRef.current.x);
    const dy = dragStartRef.current.y - endY; // positive = upward swipe
    const durationMs = Math.max(20, performance.now() - dragStartRef.current.t);
    const dist = Math.hypot(dx, dy);

    if (dist >= 18) {
      const velocityPxPerSec = (dist / durationMs) * 1000;
      const verticalRatio = dy > 0 ? Math.min(1, dy / dist) : 0;
      const sample: DragCalibrationSample = {
        velocityPxPerSec,
        verticalRatio,
        distancePx: dist,
        durationMs,
        timestamp: Date.now(),
      };
      onCalibrationSample(sample);

      const recommendedY =
        velocityPxPerSec < 650 ? 1.48 : velocityPxPerSec < 1100 ? 1.24 : 1.04;
      setLiveStatus(
        `Medición real: ${Math.round(velocityPxPerSec)} px/s · Rectitud vertical ${Math.round(verticalRatio * 100)}% · Guía Y sugerida: ${recommendedY.toFixed(2)}`,
      );
    } else {
      setLiveStatus('Arrastre demasiado corto. Desliza más rápido hacia arriba.');
    }
    dragStartRef.current = null;
  };

  const applyCalibrationSuggestion = () => {
    if (!lastSample) return;
    const v = lastSample.velocityPxPerSec;
    const nextY = v < 650 ? 1.48 : v < 1100 ? 1.24 : 1.04;
    const nextX = lastSample.verticalRatio < 0.72 ? 0.96 : 1.08;
    const nextDpi = v < 650 ? 700 : v < 1100 ? 580 : 480;
    onSaveProfile({
      ...activeProfile,
      sensX: nextX,
      sensY: nextY,
      dpiTarget: nextDpi,
      updatedAt: Date.now(),
    });
    onNotify(`Ajuste sugerido aplicado: X ${nextX.toFixed(2)} · Y ${nextY.toFixed(2)} · DPI ${nextDpi}.`);
  };

  const handleCopyCode = async () => {
    const code = encodePresetCode(activeProfile);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      onNotify('Código del perfil copiado al portapapeles.');
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onNotify(`Código: ${code}`);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-white hover:text-sky-200 min-h-[44px] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="font-display text-xl font-semibold">Sensibilidad X/Y</span>
        </button>
        <button
          type="button"
          onClick={onAskLia}
          className="min-h-[40px] px-3.5 rounded-xl border border-sky-400/45 bg-[#10203a] hover:bg-[#172c4e] text-xs font-medium text-sky-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Consultar a LÍA</span>
        </button>
      </div>

      {/* Honest technical notice */}
      <div className="rounded-2xl border border-sky-500/30 bg-[#0b172c]/90 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          <strong className="text-white">Transparencia técnica:</strong> Android y los navegadores no permiten alterar directamente la memoria ni los archivos internos de Free Fire sin acceso privado. Aquí configuras, mides y guardas perfiles reales X/Y, velocidad del puntero, DPI guía y códigos exportables hacia el proyecto Android nativo o los ajustes oficiales del juego.
        </p>
      </div>

      {/* Profile Selector */}
      <section className="rounded-2xl border border-slate-700/60 bg-[#0c1424]/90 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">Perfiles guardados</h3>
          <span className="text-xs text-slate-400 font-mono-num">{profiles.length} perfiles</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {profiles.map((prof) => {
            const isActive = prof.id === activeProfile.id;
            return (
              <div
                key={prof.id}
                className={`rounded-xl border p-3 transition-colors ${
                  isActive
                    ? 'border-sky-300/80 bg-[#14233d]'
                    : 'border-slate-700/60 bg-[#09111f] hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectProfile(prof.id)}
                    className="flex-1 text-left cursor-pointer min-w-0"
                  >
                    <p className="text-sm font-semibold text-white truncate">{prof.name}</p>
                    <p className="text-xs text-slate-400 font-mono-num mt-0.5">
                      {prof.mode} · X {prof.sensX.toFixed(2)} · Y {prof.sensY.toFixed(2)}
                    </p>
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(prof.id)}
                      aria-label={`Eliminar perfil ${prof.name}`}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = newProfileName.trim();
            if (!clean) return;
            onCreateProfile(clean);
            setNewProfileName('');
          }}
          className="flex gap-2 pt-1"
        >
          <input
            type="text"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="Nuevo perfil (ej. M1887 Ranked)"
            maxLength={28}
            className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-700 bg-[#070d19] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={!newProfileName.trim()}
            className="min-h-[42px] px-4 rounded-xl bg-white hover:bg-sky-100 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Crear perfil
          </button>
        </form>
      </section>

      {/* Main X/Y Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-slate-700/60 bg-[#0c1424]/90 p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">{activeProfile.name}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Configuración independiente X / Y y zona de pantalla
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <span>{activeProfile.globalEnabled ? 'Activa' : 'Inactiva'}</span>
              <input
                type="checkbox"
                checked={activeProfile.globalEnabled}
                onChange={(e) => updateField('globalEnabled', e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['Normal', 'iPhone', 'HS'] as SensMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => updateField('mode', m)}
                className={`min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  activeProfile.mode === m
                    ? 'border-sky-300 bg-[#1a2944] text-white'
                    : 'border-slate-700 bg-[#09111f] text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['Izquierda', 'Todos', 'Derecha'] as SensSide[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateField('side', s)}
                className={`min-h-[38px] rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                  activeProfile.side === s
                    ? 'border-sky-300 bg-[#1a2944] text-white'
                    : 'border-slate-700 bg-[#09111f] text-slate-400'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Sensibilidad X */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-white">Sensibilidad X (Horizontal)</label>
              <input
                type="number"
                step={0.01}
                min={0.5}
                max={2.5}
                value={activeProfile.sensX}
                onChange={(e) => {
                  const val = Math.min(2.5, Math.max(0.5, Number(e.target.value) || 1.0));
                  updateField('sensX', Number(val.toFixed(2)));
                }}
                className="w-20 px-2 py-1 rounded-lg border border-slate-700 bg-[#070d19] text-right font-mono-num text-sm text-sky-200 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateField('sensX', Math.max(0.5, Number((activeProfile.sensX - 0.05).toFixed(2))))}
                className="w-9 h-9 rounded-lg border border-slate-700 bg-[#111b30] text-white flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.02}
                value={activeProfile.sensX}
                onChange={(e) => updateField('sensX', Number(e.target.value))}
                className="alian-slider flex-1"
              />
              <button
                type="button"
                onClick={() => updateField('sensX', Math.min(2.5, Number((activeProfile.sensX + 0.05).toFixed(2))))}
                className="w-9 h-9 rounded-lg border border-slate-700 bg-[#111b30] text-white flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sensibilidad Y */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-white">Sensibilidad Y (Vertical / Mira)</label>
              <input
                type="number"
                step={0.01}
                min={0.5}
                max={2.5}
                value={activeProfile.sensY}
                onChange={(e) => {
                  const val = Math.min(2.5, Math.max(0.5, Number(e.target.value) || 1.0));
                  updateField('sensY', Number(val.toFixed(2)));
                }}
                className="w-20 px-2 py-1 rounded-lg border border-slate-700 bg-[#070d19] text-right font-mono-num text-sm text-sky-200 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateField('sensY', Math.max(0.5, Number((activeProfile.sensY - 0.05).toFixed(2))))}
                className="w-9 h-9 rounded-lg border border-slate-700 bg-[#111b30] text-white flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.02}
                value={activeProfile.sensY}
                onChange={(e) => updateField('sensY', Number(e.target.value))}
                className="alian-slider flex-1"
              />
              <button
                type="button"
                onClick={() => updateField('sensY', Math.min(2.5, Number((activeProfile.sensY + 0.05).toFixed(2))))}
                className="w-9 h-9 rounded-lg border border-slate-700 bg-[#111b30] text-white flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* DPI & Fire Button */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-800">
            <label className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>DPI guía (Android)</span>
                <span className="font-mono-num text-sky-200">{activeProfile.dpiTarget} dp</span>
              </div>
              <input
                type="range"
                min={360}
                max={1000}
                step={10}
                value={activeProfile.dpiTarget}
                onChange={(e) => updateField('dpiTarget', Number(e.target.value))}
                className="alian-slider"
              />
            </label>
            <label className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Botón de disparo</span>
                <span className="font-mono-num text-sky-200">{activeProfile.fireButtonSize}%</span>
              </div>
              <input
                type="range"
                min={35}
                max={75}
                step={1}
                value={activeProfile.fireButtonSize}
                onChange={(e) => updateField('fireButtonSize', Number(e.target.value))}
                className="alian-slider"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onResetProfile(activeProfile.id)}
              className="min-h-[42px] px-4 rounded-xl border border-slate-700 bg-[#0d1527] hover:bg-[#15223d] text-xs font-medium text-slate-200 inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[42px] px-4 rounded-xl bg-white hover:bg-sky-100 text-slate-950 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Código copiado' : 'Copiar código de preset'}</span>
            </button>
          </div>
        </section>

        {/* Real Touch Drag Calibration Pad */}
        <section className="rounded-2xl border border-slate-700/60 bg-[#0c1424]/90 p-5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-sky-300" />
                <span>Calibrador real de arrastre</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Mide la velocidad real de tu dedo al levantar mira (px/s).
              </p>
            </div>
            {lastSample && (
              <span className="font-mono-num text-xs text-sky-200">
                {Math.round(lastSample.velocityPxPerSec)} px/s
              </span>
            )}
          </div>

          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => (dragStartRef.current = null)}
            className="relative flex-1 min-h-[220px] rounded-xl border border-dashed border-sky-400/45 bg-[#060b16] touch-none select-none overflow-hidden cursor-crosshair flex items-center justify-center"
          >
            {/* Subtle guide crosshair */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-slate-800" />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-slate-800" />
            <div className="pointer-events-none text-center px-4">
              <p className="text-xs text-slate-400">
                Arrastra desde abajo hacia arriba como si levantaras mira
              </p>
            </div>

            {dragTrail.length > 1 && (
              <svg className="pointer-events-none absolute inset-0 w-full h-full">
                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={dragTrail.map((p) => `${p.x},${p.y}`).join(' ')}
                />
              </svg>
            )}
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{liveStatus}</p>

          <button
            type="button"
            disabled={!lastSample}
            onClick={applyCalibrationSuggestion}
            className="min-h-[42px] px-4 rounded-xl border border-sky-400/50 bg-[#12233f] hover:bg-[#193056] disabled:opacity-45 text-xs font-semibold text-sky-100 cursor-pointer"
          >
            Aplicar sugerencia según mi arrastre real
          </button>
        </section>
      </div>
    </div>
  );
}
