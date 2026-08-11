export interface ThemeDef {
  id: string;
  label: string;
  description: string;
  accent: string;
  accent2: string;
  accentForeground: string;
  background?: string;
  foreground?: string;
  tech?: boolean;
}

export const THEMES: ThemeDef[] = [
  {
    id: "emerald",
    label: "Zümrüt",
    description: "Zümrüt yeşili + camgöbeği — modern ve dengeli",
    accent: "#10b981",
    accent2: "#22d3ee",
    accentForeground: "#04120f",
  },
  {
    id: "gold",
    label: "Altın",
    description: "Altın + turuncu — sıcak ve şık",
    accent: "#d4af6a",
    accent2: "#ff8a4c",
    accentForeground: "#14100a",
  },
  {
    id: "sapphire",
    label: "Safir",
    description: "Indigo + mor — derin ve futuristik",
    accent: "#6366f1",
    accent2: "#a855f7",
    accentForeground: "#0b0b1a",
  },
  {
    id: "ruby",
    label: "Yakut",
    description: "Kırmızı + altın — steakhouse / şarap evi hissi",
    accent: "#e11d48",
    accent2: "#f59e0b",
    accentForeground: "#1a0508",
  },
  {
    id: "cyberpunk",
    label: "Neon",
    description: "Neon pembe + camgöbeği — aşırı teknolojik, gece kulübü vari",
    accent: "#ff2fd0",
    accent2: "#00f0ff",
    accentForeground: "#05010a",
    background: "#05040a",
    foreground: "#f2eaff",
    tech: true,
  },
  {
    id: "matrix",
    label: "Matrix",
    description: "Neon yeşil terminal estetiği — tam bir 'hacker' hissi",
    accent: "#00ff66",
    accent2: "#00ffc8",
    accentForeground: "#00120a",
    background: "#020403",
    foreground: "#d7ffe3",
    tech: true,
  },
];

export const CUSTOM_THEME_ID = "custom";

export function getTheme(id: string | null | undefined, customColor?: string | null): ThemeDef {
  if (id === CUSTOM_THEME_ID && customColor) {
    return customThemeFromColor(customColor);
  }
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return { r, g, b };
}

export function rgbToHex(r: number, g: number, b: number) {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let [r, g, b] = [0, 0, 0];
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

export function relativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function customThemeFromColor(hex: string): ThemeDef {
  const { r, g, b } = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(r, g, b);
  const accent2Rgb = hslToRgb((h + 28) % 360, s, Math.min(0.92, l + 0.14));
  const accent2 = rgbToHex(accent2Rgb.r, accent2Rgb.g, accent2Rgb.b);
  const accentForeground = relativeLuminance(hex) > 0.5 ? "#0d0d0d" : "#ffffff";
  return {
    id: CUSTOM_THEME_ID,
    label: "Özel",
    description: "Kendi seçtiğiniz renk",
    accent: hex,
    accent2,
    accentForeground,
  };
}

function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(ca.r + (cb.r - ca.r) * t, ca.g + (cb.g - ca.g) * t, ca.b + (cb.b - ca.b) * t);
}

// Özel bir arka plan rengi seçildiğinde, kart/kenar/ikincil metin gibi yüzey
// renklerini de o rengin açık/koyu olmasına göre otomatik türetir — böylece
// arama çubuğu, chip'ler ve kartlar hep arka planla uyumlu kalır (sabit koyu
// renklerde takılı kalmaz).
export function surfaceTokensFromBackground(hex: string): React.CSSProperties {
  const isLight = relativeLuminance(hex) > 0.5;
  const foreground = isLight ? "#18181b" : "#eef5f2";
  const mutedForeground = mixHex(hex, foreground, 0.55);
  return {
    ["--background" as string]: hex,
    ["--foreground" as string]: foreground,
    ["--card" as string]: mixHex(hex, foreground, 0.06),
    ["--card-hover" as string]: mixHex(hex, foreground, 0.1),
    ["--muted" as string]: mixHex(hex, foreground, 0.06),
    ["--muted-foreground" as string]: mutedForeground,
    ["--border" as string]: mixHex(hex, foreground, 0.14),
  };
}

export function themeCssVars(theme: ThemeDef): React.CSSProperties {
  const { r: ar, g: ag, b: ab } = hexToRgb(theme.accent);
  const { r: br, g: bg, b: bb } = hexToRgb(theme.accent2);
  return {
    ["--accent" as string]: theme.accent,
    ["--accent-2" as string]: theme.accent2,
    ["--accent-foreground" as string]: theme.accentForeground,
    ["--shadow-glow" as string]: `0 0 0 1px rgba(${ar}, ${ag}, ${ab}, 0.18), 0 8px 30px -8px rgba(${br}, ${bg}, ${bb}, 0.35)`,
    ...(theme.background ? { ["--background" as string]: theme.background } : {}),
    ...(theme.foreground ? { ["--foreground" as string]: theme.foreground } : {}),
  };
}
