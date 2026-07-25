export interface BgPreset {
  id: string;
  label: string;
  color: string;
}

// Belirgin renkli, zengin görünen (aşırı koyu/siyaha yakın olmayan) arka
// plan seçenekleri — her biri bir temanın rengiyle uyumlu ama gözle
// ayırt edilebilir tonda.
export const BG_PRESETS: BgPreset[] = [
  { id: "emerald", label: "Zümrüt Gece", color: "#123a2c" },
  { id: "gold", label: "Altın Gece", color: "#3a2712" },
  { id: "sapphire", label: "Safir Gece", color: "#1a2150" },
  { id: "ruby", label: "Yakut Gece", color: "#4a1220" },
  { id: "cyberpunk", label: "Neon Gece", color: "#2a1140" },
  { id: "matrix", label: "Matrix Gece", color: "#123320" },
  { id: "carbon", label: "Karbon", color: "#2a2a2e" },
  { id: "ivory", label: "Fildişi", color: "#f5f0e6" },
];
