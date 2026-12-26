import { useState } from 'react';
import {
  ChevronLeft,
  Play,
  ExternalLink,
  Link2,
  Download,
  Copy,
  Check,
  AlertTriangle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { SensitivityProfile } from '../types/alian';

interface ActivationHubProps {
  onBack: () => void;
  onExportAndroid: () => void;
  exporting: boolean;
  activeProfile: SensitivityProfile;
  onNotify: (msg: string) => void;
}

export function ActivationHub({
  onBack,
  onExportAndroid,
  exporting,
  activeProfile,
  onNotify,
}: ActivationHubProps) {
  const [showInstructions, setShowInstructions] = useState(false);
  const [showPairPanel, setShowPairPanel] = useState(false);
  const [ipPort, setIpPort] = useState('');
  const [pairCode, setPairCode] = useState('');
  const [pairError, setPairError] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [shizukuFeedback, setShizukuFeedback] = useState<string | null>(null);
  const [wirelessFeedback, setWirelessFeedback] = useState<string | null>(null);

  const isValidIpPort = /^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(ipPort.trim());
  const isValidCode = /^\d{6}$/.test(pairCode.trim());

  const pairCommand =
    isValidIpPort && isValidCode ? `adb pair ${ipPort.trim()} ${pairCode.trim()}` : '';

  const copyCommand = async (cmd: string, id: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(id);
      onNotify('Comando copiado al portapapeles.');
      window.setTimeout(() => setCopiedCmd(null), 1800);
    } catch {
      onNotify(cmd);
    }
  };

  const handleShizukuStart = () => {
    setShizukuFeedback(
      'Desconectado: estás ejecutando ALIAN ULTRA en un navegador web, que no puede vincularse directamente al Binder nativo de Shizuku. Descarga el proyecto Android nativo (.zip) de abajo para compilar el APK con integración real de dev.rikka.shizuku:api:13.1.5.',
    );
    onNotify('Shizuku requiere el APK Android nativo (no disponible en navegador).');
  };

  const handleWirelessStart = () => {
    setWirelessFeedback(
      'Desconectado: los navegadores bloquean conexiones TCP/TLS locales de ADB por seguridad. Usa "Emparejar" para generar tu comando real de Android 11+ o instala el proyecto Android nativo.',
    );
    onNotify('Depuración inalámbrica verificada: requiere entorno Android nativo o ADB.');
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Header matching Screenshot 2 */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-white hover:text-sky-200 min-h-[44px] cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
          <span className="text-xl font-medium">Activación</span>
        </button>
        <span className="text-xs text-amber-300 font-medium">Entorno Web · Sin ADB directo</span>
      </div>

      {/* Honest Connection Matrix */}
      <div className="rounded-2xl border border-amber-500/35 bg-[#1a150b]/90 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-amber-100/90 leading-relaxed">
          <p className="font-semibold text-amber-200">Conexiones reales (cero simulaciones)</p>
          <p>
            Esta vista web no finge que Shizuku ni la depuración inalámbrica están conectados. Desde Android Chrome puedes usar los perfiles, LÍA y el menú flotante web; para la detección real de Free Fire (`PackageManager`), el menú flotante `SYSTEM_ALERT_WINDOW` y Shizuku, descarga el proyecto **Kotlin para Android Studio** incluido aquí.
          </p>
        </div>
      </div>

      {/* Card 1: Iniciar mediante Shizuku (EXACT match Screenshot 2) */}
      <section className="rounded-2xl border border-slate-700/65 bg-[#11161f] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Iniciar mediante Shizuku</h2>
            <p className="text-sm text-slate-400 mt-1">
              Puedes realizar la activación mediante Shizuku para ejecutar las APIs nativas de Android.
            </p>
          </div>
          <span className="text-xs font-medium text-rose-300 whitespace-nowrap">Desconectado</span>
        </div>

        <button
          type="button"
          onClick={handleShizukuStart}
          className="min-h-[46px] px-7 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-semibold inline-flex items-center gap-2.5 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          <span>Iniciar</span>
        </button>

        {shizukuFeedback && (
          <p className="text-xs text-slate-300 leading-relaxed rounded-xl border border-slate-700/70 bg-[#0a0f18] p-3">
            {shizukuFeedback}
          </p>
        )}
      </section>

      {/* Card 2: Iniciar mediante depuración inalámbrica (EXACT match Screenshot 2) */}
      <section className="rounded-2xl border border-slate-700/65 bg-[#11161f] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Iniciar mediante depuración inalámbrica
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              En Android 11 o posterior, activa la depuración inalámbrica e inicia directamente desde tu dispositivo sin usar computadora.
            </p>
            <p className="text-xs text-slate-400 mt-2">Consulta primero la guía paso a paso.</p>
          </div>
          <span className="text-xs font-medium text-rose-300 whitespace-nowrap">Desconectado</span>
        </div>

        <div className="flex flex-col items-start gap-2.5">
          <button
            type="button"
            onClick={() => setShowInstructions((v) => !v)}
            className="min-h-[46px] w-[190px] px-5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-semibold inline-flex items-center gap-2.5 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Instrucciones</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPairPanel((v) => !v)}
            className="min-h-[46px] w-[190px] px-5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-semibold inline-flex items-center gap-2.5 cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            <span>Emparejar</span>
          </button>

          <button
            type="button"
            onClick={handleWirelessStart}
            className="min-h-[46px] w-[190px] px-5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-semibold inline-flex items-center gap-2.5 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Iniciar</span>
          </button>
        </div>

        {wirelessFeedback && (
          <p className="text-xs text-slate-300 leading-relaxed rounded-xl border border-slate-700/70 bg-[#0a0f18] p-3">
            {wirelessFeedback}
          </p>
        )}

        {showInstructions && (
          <div className="rounded-xl border border-slate-700/70 bg-[#0a0f18] p-4 space-y-2.5 text-xs sm:text-sm text-slate-300">
            <h3 className="font-semibold text-white">Guía paso a paso (Android 11+)</h3>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>Abre <strong>Ajustes &gt; Acerca del teléfono</strong> y pulsa 7 veces en <strong>Número de compilación</strong>.</li>
              <li>Entra a <strong>Opciones de desarrollador</strong> y activa <strong>Depuración inalámbrica</strong> (requiere Wi-Fi).</li>
              <li>Pulsa <strong>Vincular dispositivo con código de vinculación</strong> (verás el código de 6 dígitos e IP:PUERTO, como en tu captura de TECNO Spark 10C).</li>
              <li>Ingresa esos datos en el panel <strong>Emparejar</strong> de abajo para validar el formato y copiar el comando exacto.</li>
              <li>Con Shizuku instalado desde Play Store/GitHub, inicia Shizuku y concede permiso a <strong>ALIAN ULTRA</strong>.</li>
            </ol>
          </div>
        )}

        {showPairPanel && (
          <div className="rounded-xl border border-slate-700/70 bg-[#0a0f18] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Validar datos de vinculación Wi-Fi</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Dirección IP y puerto</span>
                <input
                  type="text"
                  value={ipPort}
                  onChange={(e) => {
                    setIpPort(e.target.value);
                    setPairError('');
                  }}
                  placeholder="192.168.100.17:40757"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-700 bg-[#060a14] font-mono text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-300">
                <span>Código de 6 dígitos</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pairCode}
                  onChange={(e) => {
                    setPairCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setPairError('');
                  }}
                  placeholder="677497"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-700 bg-[#060a14] font-mono text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </label>
            </div>

            {pairError && <p className="text-xs text-rose-400">{pairError}</p>}

            {pairCommand ? (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 p-3 flex items-center justify-between gap-2">
                <code className="text-xs font-mono text-emerald-200 break-all">{pairCommand}</code>
                <button
                  type="button"
                  onClick={() => copyCommand(pairCommand, 'pair')}
                  className="shrink-0 w-9 h-9 rounded-lg bg-emerald-900/50 text-emerald-200 flex items-center justify-center cursor-pointer"
                >
                  {copiedCmd === 'pair' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!isValidIpPort) {
                    setPairError('Formato IP:PUERTO inválido (ejemplo: 192.168.100.17:40757).');
                  } else if (!isValidCode) {
                    setPairError('El código de vinculación debe tener exactamente 6 dígitos.');
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl border border-slate-600 bg-[#121a2b] text-xs font-medium text-slate-200 cursor-pointer"
              >
                Validar y generar comando ADB
              </button>
            )}
          </div>
        )}
      </section>

      {/* Real Native Android Studio Exporter */}
      <section className="rounded-2xl border border-sky-400/40 bg-gradient-to-br from-[#0e1c36] to-[#0a1324] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-white">
              Proyecto Android Nativo listo para compilar ALIAN_ULTRA.apk
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
              Incluye tu icono real de ALIAN ULTRA, servicio flotante global nativo (<code className="font-mono text-sky-200">WindowManager</code> + <code className="font-mono text-sky-200">TYPE_APPLICATION_OVERLAY</code> con burbuja arrastrable que guarda posición, mira no bloqueante y cierre manual), selector real de Free Fire (<code className="font-mono text-sky-200">PackageManager</code>), Shizuku, voz española de LÍA, tu perfil activo ({activeProfile.name} · X {activeProfile.sensX.toFixed(2)} / Y {activeProfile.sensY.toFixed(2)}) y flujo automático de <strong>GitHub Actions</strong> (<code className="font-mono text-sky-200">.github/workflows/build-apk.yml</code>) para generar <strong>ALIAN_ULTRA.apk</strong> firmada sin instalar Android Studio.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExportAndroid}
          disabled={exporting}
          className="min-h-[48px] px-6 rounded-xl bg-white hover:bg-sky-100 disabled:opacity-60 text-slate-950 text-sm font-semibold inline-flex items-center gap-2.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Empaquetando iconos y Kotlin...' : 'Descargar ALIAN-ULTRA-Android.zip'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Salida: ALIAN_ULTRA.apk (Release firmada)
          </span>
          <span>TYPE_APPLICATION_OVERLAY</span>
          <span>GitHub Actions incluido</span>
          <span>Shizuku API 13.1.5</span>
        </div>
      </section>
    </div>
  );
}
