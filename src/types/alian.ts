export const ASSETS = {
  logo: '/src/assets/images/alian_ultra_logo_1798298911600.jpg',
  liaAvatar: '/src/assets/images/lia_assistant_avatar_1798298912717.jpg',
  freeFireBanner: '/src/assets/images/freefire_card_banner_1798298913351.jpg',
  freeFireMaxBanner: '/src/assets/images/freefire_max_banner_1798298914066.jpg',
} as const;

export const LIA_INTRO_MESSAGE =
  'Esta es ALIAN ULTRA, una herramienta creada para llevar la personalización y la experiencia de Free Fire a otro nivel. Nunca antes visto. Gracias a Alian Ultra, fue posible.';

export type SensMode = 'Normal' | 'iPhone' | 'HS';
export type SensSide = 'Izquierda' | 'Todos' | 'Derecha';

export type AppView =
  | 'juegos'
  | 'cuenta'
  | 'ajustes'
  | 'activacion'
  | 'agregar_juego'
  | 'gestion_apps'
  | 'sensibilidad'
  | 'entrenamiento'
  | 'presets';

export interface SensitivityProfile {
  id: string;
  name: string;
  mode: SensMode;
  side: SensSide;
  globalEnabled: boolean;
  sensX: number; // 0.50 - 2.50
  sensY: number; // 0.50 - 2.50
  dpiTarget: number; // 360 - 1200
  pointerSpeed: number; // 1 - 10
  fireButtonSize: number; // 35 - 75 (%)
  active: boolean;
  updatedAt: number;
  notes?: string;
}

export interface InstalledGameEntry {
  id: string;
  name: string;
  packageName: string;
  category: 'battle_royale' | 'custom';
  enabled: boolean;
  bannerUrl?: string;
  description: string;
}

export interface LiaSettings {
  enabled: boolean;
  visible: boolean;
  muted: boolean;
  volume: number; // 0 - 100
  hideIntroPrompt: boolean;
  introPlayedOnce: boolean;
  preferServerVoice: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  error?: boolean;
}

export interface OverlayState {
  crosshairEnabled: boolean;
  crosshairStyle: 'dot' | 'cross' | 'chevron';
  crosshairSize: number;
  crosshairColor: string;
  coordinatesEnabled: boolean;
  touchVisualizerEnabled: boolean;
  brightnessLevel: number; // 35 - 100
  showSnow: boolean;
}

export interface DragCalibrationSample {
  velocityPxPerSec: number;
  verticalRatio: number; // 0 - 1 (higher = cleaner straight upward drag)
  distancePx: number;
  durationMs: number;
  timestamp: number;
}

export const DEFAULT_GAMES: InstalledGameEntry[] = [
  {
    id: 'ff-th',
    name: 'Free Fire',
    packageName: 'com.dts.freefireth',
    category: 'battle_royale',
    enabled: true,
    bannerUrl: ASSETS.freeFireBanner,
    description: 'Edición oficial de Garena Free Fire',
  },
  {
    id: 'ff-max',
    name: 'Free Fire MAX',
    packageName: 'com.dts.freefiremax',
    category: 'battle_royale',
    enabled: false,
    bannerUrl: ASSETS.freeFireMaxBanner,
    description: 'Edición HD oficial con gráficos mejorados',
  },
];

export const DEFAULT_PROFILES: SensitivityProfile[] = [
  {
    id: 'preset-normal',
    name: 'Equilibrado',
    mode: 'Normal',
    side: 'Todos',
    globalEnabled: true,
    sensX: 1.0,
    sensY: 1.0,
    dpiTarget: 480,
    pointerSpeed: 7,
    fireButtonSize: 52,
    active: true,
    updatedAt: Date.now(),
    notes: 'Base estable para rifles AR y SMG en pantallas de 60–90 Hz.',
  },
  {
    id: 'preset-iphone',
    name: 'Estilo iOS Fluido',
    mode: 'iPhone',
    side: 'Derecha',
    globalEnabled: true,
    sensX: 1.18,
    sensY: 1.32,
    dpiTarget: 620,
    pointerSpeed: 8,
    fireButtonSize: 48,
    active: false,
    updatedAt: Date.now(),
    notes: 'Mayor respuesta vertical en la zona derecha para levantado corto.',
  },
  {
    id: 'preset-hs',
    name: 'Precisión Cabeza',
    mode: 'HS',
    side: 'Derecha',
    globalEnabled: true,
    sensX: 1.08,
    sensY: 1.48,
    dpiTarget: 720,
    pointerSpeed: 9,
    fireButtonSize: 44,
    active: false,
    updatedAt: Date.now(),
    notes: 'Curva vertical alta para escopetas M1014/M1887 y Desert Eagle.',
  },
];

export function generateUserId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = 'u_';
  const cryptoArr = new Uint32Array(14);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(cryptoArr);
    for (let i = 0; i < 14; i++) {
      result += chars[cryptoArr[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 14; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return result;
}

export function encodePresetCode(profile: SensitivityProfile): string {
  const payload = {
    v: 1,
    n: profile.name.slice(0, 28),
    m: profile.mode,
    s: profile.side,
    g: profile.globalEnabled ? 1 : 0,
    x: Number(profile.sensX.toFixed(2)),
    y: Number(profile.sensY.toFixed(2)),
    d: Math.round(profile.dpiTarget),
    p: Math.round(profile.pointerSpeed),
    b: Math.round(profile.fireButtonSize),
  };
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `AU-${b64}`;
}

export function decodePresetCode(code: string): SensitivityProfile | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('AU-')) return null;
    const rawB64 = trimmed.slice(3).replace(/-/g, '+').replace(/_/g, '/');
    const pad = rawB64.length % 4 === 0 ? '' : '='.repeat(4 - (rawB64.length % 4));
    const json = decodeURIComponent(escape(atob(rawB64 + pad)));
    const data = JSON.parse(json) as Record<string, unknown>;
    if (data.v !== 1) return null;

    const sensX = Math.min(2.5, Math.max(0.5, Number(data.x) || 1.0));
    const sensY = Math.min(2.5, Math.max(0.5, Number(data.y) || 1.0));
    const mode: SensMode = data.m === 'iPhone' || data.m === 'HS' ? data.m : 'Normal';
    const side: SensSide = data.s === 'Izquierda' || data.s === 'Derecha' ? data.s : 'Todos';

    return {
      id: `imported-${Date.now()}`,
      name: typeof data.n === 'string' && data.n.trim() ? data.n.trim().slice(0, 28) : 'Preset importado',
      mode,
      side,
      globalEnabled: Boolean(data.g),
      sensX,
      sensY,
      dpiTarget: Math.min(1200, Math.max(360, Number(data.d) || 480)),
      pointerSpeed: Math.min(10, Math.max(1, Number(data.p) || 7)),
      fireButtonSize: Math.min(75, Math.max(35, Number(data.b) || 52)),
      active: true,
      updatedAt: Date.now(),
      notes: 'Importado mediante código oficial ALIAN ULTRA.',
    };
  } catch {
    return null;
  }
}

export function buildAndroidLaunchIntent(packageName: string): string {
  const safePkg = packageName.replace(/[^a-zA-Z0-9._]/g, '');
  return `intent://#Intent;package=${safePkg};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end`;
}
