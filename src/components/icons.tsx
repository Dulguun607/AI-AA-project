// Энгийн шугаман дүрс (24×24, stroke). Гадны сан хэрэглэхгүй.
const PATHS: Record<string, string[]> = {
  timeline: ["M12 8v4l3 2", "M3.05 11a9 9 0 1 1 .5 4", "M3 4v5h5"],
  money: ["M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v3", "M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3", "M20 9h-5a3 3 0 0 0 0 6h5V9z"],
  shield: ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z", "M9 12l2 2 4-4"],
  legacy: ["M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6z", "M14 3v6h6", "M8 13h8", "M8 17h5"],
  settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"],
  mail: ["M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z", "M3 7l9 6 9-6"],
  check: ["M5 12l5 5L20 7"],
  plus: ["M12 5v14", "M5 12h14"],
  arrow: ["M5 12h14", "M13 6l6 6-6 6"],
  bell: ["M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8", "M10.3 21a1.9 1.9 0 0 0 3.4 0"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 21a8 8 0 0 1 16 0"],
  users: ["M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M2 21a7 7 0 0 1 14 0", "M16 3.5a4 4 0 0 1 0 7.5", "M22 21a7 7 0 0 0-4-6.3"],
  lock: ["M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z", "M8 11V7a4 4 0 0 1 8 0v4"],
  key: ["M15 7a4 4 0 1 1-3.9 5H3v3h3v3h3v-3h2.1A4 4 0 0 1 15 7z"],
  chevron: ["M6 9l6 6 6-6"],
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  calendar: ["M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z", "M16 3v4", "M8 3v4", "M4 10h16"],
  footprint: ["M8 3c2 0 3 2 3 5s-1 6-3 6-3-3-3-6 1-5 3-5z", "M16 9c2 0 3 2 3 5s-1 6-3 6-3-3-3-6 1-5 3-5z", "M5 17h5", "M13 22h5"],
  menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-[18px] w-[18px]", strokeWidth = 1.8 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {PATHS[name].map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

/** Брэнд тэмдэг: маргад ногоон дөрвөлжин дээр ул мөрийн дүрс */
export function Logo({ size = "md" }: { size?: "md" | "sm" }) {
  const box = size === "sm" ? "h-7 w-7 rounded-[8px]" : "h-9 w-9 rounded-[10px]";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`inline-flex ${box} items-center justify-center bg-brand text-white`}>
        <Icon name="footprint" className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} strokeWidth={2} />
      </span>
      <span className="text-[19px] font-bold tracking-tight text-navy">Ул мөр</span>
    </span>
  );
}
