import { useEffect, useState } from "react";

// Logo dibujado en el propio código: no descarga ningún archivo.
export const Logo = ({ size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Arena Gaming Center">
    <rect width="48" height="48" rx="12" fill="#171717" />
    <path d="M12 36 24 11l12 25M17 28h14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="24" cy="36" r="2.5" fill="#6366f1" />
  </svg>
);

export function Reloj({ pequeno }) {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  const f = (o) => t.toLocaleString("es-PE", { timeZone: "America/Lima", ...o });
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: pequeno ? 8 : 14, border: "1px solid #e5e7eb", borderRadius: 999, padding: pequeno ? "4px 12px" : "8px 20px", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
      <span style={{ fontSize: pequeno ? 11 : 14, color: "#6b7280", textTransform: "capitalize" }}>
        {!pequeno && `${f({ weekday: "long" })} · `}{f({ day: "2-digit", month: "2-digit", year: "numeric" })}
      </span>
      <span style={{ fontSize: pequeno ? 13 : 24, fontWeight: 700 }}>{f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</span>
    </div>
  );
}
