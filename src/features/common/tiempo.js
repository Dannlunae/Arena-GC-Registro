import { useEffect, useState } from "react";

export function useAhora() {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 15000); return () => clearInterval(i); }, []);
  return t;
}
export const duracion = (e, ahora) => {
  const m = Math.max(0, Math.floor(((e.salidaMs || ahora) - e.tsMs) / 60000));
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
};
export const abiertos = (lista) => lista.filter((e) => !e.salidaMs);
