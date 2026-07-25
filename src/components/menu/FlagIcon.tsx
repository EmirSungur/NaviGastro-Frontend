import type { ReactNode } from "react";

const svgProps = {
  viewBox: "0 0 30 20",
  preserveAspectRatio: "xMidYMid slice",
  className: "h-full w-full",
  xmlns: "http://www.w3.org/2000/svg",
};

const FLAGS: Record<string, ReactNode> = {
  tr: (
    <svg {...svgProps}>
      <rect width="30" height="20" fill="#e30a17" />
      <circle cx="12" cy="10" r="5" fill="#fff" />
      <circle cx="13.2" cy="10" r="4" fill="#e30a17" />
      <path fill="#fff" d="M17.5 10l4.53 1.47-2.8-3.86v4.78l2.8-3.86z" />
    </svg>
  ),
  en: (
    <svg {...svgProps}>
      <rect width="30" height="20" fill="#012169" />
      <path stroke="#fff" strokeWidth="3" d="M0 0l30 20M30 0L0 20" />
      <path stroke="#c8102e" strokeWidth="1.5" d="M0 0l30 20M30 0L0 20" />
      <path stroke="#fff" strokeWidth="5" d="M15 0v20M0 10h30" />
      <path stroke="#c8102e" strokeWidth="3" d="M15 0v20M0 10h30" />
    </svg>
  ),
  ru: (
    <svg {...svgProps}>
      <rect width="30" height="6.67" y="0" fill="#fff" />
      <rect width="30" height="6.67" y="6.67" fill="#0039a6" />
      <rect width="30" height="6.67" y="13.33" fill="#d52b1e" />
    </svg>
  ),
  de: (
    <svg {...svgProps}>
      <rect width="30" height="6.67" y="0" fill="#000" />
      <rect width="30" height="6.67" y="6.67" fill="#dd0000" />
      <rect width="30" height="6.67" y="13.33" fill="#ffce00" />
    </svg>
  ),
};

export default function FlagIcon({ lang, className }: { lang: string; className?: string }) {
  return (
    <span className={`inline-block overflow-hidden rounded-full ${className ?? ""}`}>
      {FLAGS[lang]}
    </span>
  );
}
