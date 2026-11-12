import {
  Playfair_Display,
  Cormorant_Garamond,
  Cinzel,
  Marcellus,
  Prata,
  Abril_Fatface,
  Bodoni_Moda,
  Lora,
  Crimson_Text,
  Libre_Baskerville,
  Pacifico,
  Dancing_Script,
  Great_Vibes,
  Sacramento,
  Satisfy,
  Kaushan_Script,
  Allura,
  Parisienne,
  Yellowtail,
  Caveat,
  Bebas_Neue,
  Oswald,
  Anton,
  Poppins,
  Montserrat,
  Raleway,
  Quicksand,
  Righteous,
  Fredoka,
  Comfortaa,
} from "next/font/google";

const playfairDisplay = Playfair_Display({ subsets: ["latin"], weight: ["700"], preload: false });
const cormorantGaramond = Cormorant_Garamond({ subsets: ["latin"], weight: ["600"], preload: false });
const cinzel = Cinzel({ subsets: ["latin"], weight: ["600"], preload: false });
const marcellus = Marcellus({ subsets: ["latin"], weight: ["400"], preload: false });
const prata = Prata({ subsets: ["latin"], weight: ["400"], preload: false });
const abrilFatface = Abril_Fatface({ subsets: ["latin"], weight: ["400"], preload: false });
const bodoniModa = Bodoni_Moda({ subsets: ["latin"], weight: ["700"], preload: false });
const lora = Lora({ subsets: ["latin"], weight: ["600"], preload: false });
const crimsonText = Crimson_Text({ subsets: ["latin"], weight: ["600"], preload: false });
const libreBaskerville = Libre_Baskerville({ subsets: ["latin"], weight: ["700"], preload: false });
const pacifico = Pacifico({ subsets: ["latin"], weight: ["400"], preload: false });
const dancingScript = Dancing_Script({ subsets: ["latin"], weight: ["700"], preload: false });
const greatVibes = Great_Vibes({ subsets: ["latin"], weight: ["400"], preload: false });
const sacramento = Sacramento({ subsets: ["latin"], weight: ["400"], preload: false });
const satisfy = Satisfy({ subsets: ["latin"], weight: ["400"], preload: false });
const kaushanScript = Kaushan_Script({ subsets: ["latin"], weight: ["400"], preload: false });
const allura = Allura({ subsets: ["latin"], weight: ["400"], preload: false });
const parisienne = Parisienne({ subsets: ["latin"], weight: ["400"], preload: false });
const yellowtail = Yellowtail({ subsets: ["latin"], weight: ["400"], preload: false });
const caveat = Caveat({ subsets: ["latin"], weight: ["700"], preload: false });
const bebasNeue = Bebas_Neue({ subsets: ["latin"], weight: ["400"], preload: false });
const oswald = Oswald({ subsets: ["latin"], weight: ["600"], preload: false });
const anton = Anton({ subsets: ["latin"], weight: ["400"], preload: false });
const poppins = Poppins({ subsets: ["latin"], weight: ["600"], preload: false });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["700"], preload: false });
const raleway = Raleway({ subsets: ["latin"], weight: ["700"], preload: false });
const quicksand = Quicksand({ subsets: ["latin"], weight: ["700"], preload: false });
const righteous = Righteous({ subsets: ["latin"], weight: ["400"], preload: false });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["600"], preload: false });
const comfortaa = Comfortaa({ subsets: ["latin"], weight: ["700"], preload: false });

export interface NameFontDef {
  id: string;
  label: string;
  className: string;
}

export const NAME_FONTS: NameFontDef[] = [
  { id: "default", label: "Varsayılan", className: "" },
  { id: "playfair", label: "Playfair Display", className: playfairDisplay.className },
  { id: "cormorant", label: "Cormorant Garamond", className: cormorantGaramond.className },
  { id: "cinzel", label: "Cinzel", className: cinzel.className },
  { id: "marcellus", label: "Marcellus", className: marcellus.className },
  { id: "prata", label: "Prata", className: prata.className },
  { id: "abril", label: "Abril Fatface", className: abrilFatface.className },
  { id: "bodoni", label: "Bodoni Moda", className: bodoniModa.className },
  { id: "lora", label: "Lora", className: lora.className },
  { id: "crimson", label: "Crimson Text", className: crimsonText.className },
  { id: "baskerville", label: "Libre Baskerville", className: libreBaskerville.className },
  { id: "pacifico", label: "Pacifico", className: pacifico.className },
  { id: "dancing", label: "Dancing Script", className: dancingScript.className },
  { id: "great-vibes", label: "Great Vibes", className: greatVibes.className },
  { id: "sacramento", label: "Sacramento", className: sacramento.className },
  { id: "satisfy", label: "Satisfy", className: satisfy.className },
  { id: "kaushan", label: "Kaushan Script", className: kaushanScript.className },
  { id: "allura", label: "Allura", className: allura.className },
  { id: "parisienne", label: "Parisienne", className: parisienne.className },
  { id: "yellowtail", label: "Yellowtail", className: yellowtail.className },
  { id: "caveat", label: "Caveat", className: caveat.className },
  { id: "bebas", label: "Bebas Neue", className: bebasNeue.className },
  { id: "oswald", label: "Oswald", className: oswald.className },
  { id: "anton", label: "Anton", className: anton.className },
  { id: "poppins", label: "Poppins", className: poppins.className },
  { id: "montserrat", label: "Montserrat", className: montserrat.className },
  { id: "raleway", label: "Raleway", className: raleway.className },
  { id: "quicksand", label: "Quicksand", className: quicksand.className },
  { id: "righteous", label: "Righteous", className: righteous.className },
  { id: "fredoka", label: "Fredoka", className: fredoka.className },
  { id: "comfortaa", label: "Comfortaa", className: comfortaa.className },
];

export function getNameFont(id: string | null | undefined): NameFontDef {
  return NAME_FONTS.find((f) => f.id === id) ?? NAME_FONTS[0];
}
