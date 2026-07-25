export interface NameFontDef {
  id: string;
  label: string;
  family: string;
  weight?: string;
  style?: string;
}

export const NAME_FONTS: NameFontDef[] = [
  { id: "default", label: "Varsayılan", family: "inherit" },
  { id: "serif", label: "Klasik Serif", family: "Georgia, 'Times New Roman', serif" },
  { id: "elegant-italic", label: "Zarif İtalik", family: "Georgia, serif", style: "italic" },
  { id: "rounded", label: "Yuvarlak", family: "'Segoe UI', system-ui, sans-serif" },
  { id: "bold", label: "Vurgulu", family: "'Arial Black', 'Helvetica Neue', sans-serif", weight: "900" },
  { id: "mono", label: "Teknik", family: "'Courier New', ui-monospace, monospace" },
];

export function getNameFont(id: string | null | undefined): NameFontDef {
  return NAME_FONTS.find((f) => f.id === id) ?? NAME_FONTS[0];
}
