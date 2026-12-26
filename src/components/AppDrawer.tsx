import {
  Sliders,
  Layers,
  ShieldCheck,
  Download,
  Gamepad2,
  AppWindow,
  Sparkles,
  GraduationCap,
  Share2,
  UserCheck,
  X,
  ChevronRight,
} from 'lucide-react';
import { AppView } from '../types/alian';

interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  onOpenFloatingMenu: () => void;
  onOpenLiaChat: () => void;
  onExportAndroid: () => void;
  exporting: boolean;
}

interface DrawerItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  accent: string;
  onClick: () => void;
}

export function AppDrawer({
  open,
  onClose,
  onNavigate,
  onOpenFloatingMenu,
  onOpenLiaChat,
  onExportAndroid,
  exporting,
}: AppDrawerProps) {
  if (!open) return null;

  const items: DrawerItem[] = [
    {
      id: 'sens',
      label: 'GENERADOR SENSIBILIDAD',
      icon: <Sliders className="w-5 h-5" />,
      accent: 'text-cyan-300',
      onClick: () => {
        onNavigate('sensibilidad');
        onClose();
      },
    },
    {
      id: 'floating',
      label: 'Menú Flotante de Juego',
      icon: <Layers className="w-5 h-5" />,
      accent: 'text-sky-300',
      onClick: () => {
        onClose();
        onOpenFloatingMenu();
      },
    },
    {
      id: 'activation',
      label: 'Activación (Shizuku / ADB)',
      icon: <ShieldCheck className="w-5 h-5" />,
      accent: 'text-emerald-300',
      onClick: () => {
        onNavigate('activacion');
        onClose();
      },
    },
    {
      id: 'export',
      label: exporting ? 'Generando proyecto...' : 'Descargar APK Nativo (.zip)',
      icon: <Download className="w-5 h-5" />,
      accent: 'text-amber-300',
      onClick: () => {
        onExportAndroid();
        onClose();
      },
    },
    {
      id: 'games',
      label: 'Biblioteca de Juegos',
      icon: <Gamepad2 className="w-5 h-5" />,
      accent: 'text-indigo-300',
      onClick: () => {
        onNavigate('juegos');
        onClose();
      },
    },
    {
      id: 'apps',
      label: 'Gestión de Aplicaciones',
      icon: <AppWindow className="w-5 h-5" />,
      accent: 'text-sky-200',
      onClick: () => {
        onNavigate('gestion_apps');
        onClose();
      },
    },
    {
      id: 'lia',
      label: 'Asistente Inteligente LÍA',
      icon: <Sparkles className="w-5 h-5" />,
      accent: 'text-blue-300',
      onClick: () => {
        onClose();
        onOpenLiaChat();
      },
    },
    {
      id: 'training',
      label: 'Aprender / Entrenamiento',
      icon: <GraduationCap className="w-5 h-5" />,
      accent: 'text-teal-300',
      onClick: () => {
        onNavigate('entrenamiento');
        onClose();
      },
    },
    {
      id: 'presets',
      label: 'Presets por Código',
      icon: <Share2 className="w-5 h-5" />,
      accent: 'text-violet-300',
      onClick: () => {
        onNavigate('presets');
        onClose();
      },
    },
    {
      id: 'account',
      label: 'Mi cuenta',
      icon: <UserCheck className="w-5 h-5" />,
      accent: 'text-slate-200',
      onClick: () => {
        onNavigate('cuenta');
        onClose();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label="Cerrar menú"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
      />
      <aside className="relative z-10 w-[86vw] max-w-[340px] h-full bg-[#060b16] border-r border-slate-700/50 flex flex-col shadow-2xl">
        <div className="flex items-start justify-between px-5 pt-6 pb-4">
          <div>
            <p className="font-display text-xs tracking-[0.18em] text-slate-300">ALIAN ULTRA</p>
            <h2 className="font-display text-3xl font-semibold text-white tracking-tight mt-0.5">Menú</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú lateral"
            className="w-11 h-11 rounded-2xl border border-slate-500/40 bg-[#0b1325] text-white flex items-center justify-center hover:border-slate-300/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 pb-6 space-y-2.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              disabled={item.id === 'export' && exporting}
              className="w-full min-h-[54px] px-4 py-3 rounded-2xl border border-slate-400/25 bg-[#091224]/90 hover:bg-[#0e1a33] hover:border-sky-400/50 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className={`shrink-0 ${item.accent}`}>{item.icon}</span>
                <span className="text-[15px] font-medium text-white truncate">{item.label}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </nav>
      </aside>
    </div>
  );
}
