import { useEffect, useState } from "react";

export const PCS = Array.from({ length: 33 }, (_, i) => i + 1);
export const COMPONENTES = ["Monitor", "Teclado", "Mouse", "Audífonos", "Micrófono", "Red"];
export const ESTADOS = ["Óptimo", "Con falla", "Por revisar", "No instalado"];
export const pcNombre = (n) => (n ? `PC ${String(n).padStart(2, "0")}` : n === 0 ? "En el aire" : "Sin asignar");
export const fallas = (p) => !p.habilitada ? [] : COMPONENTES.filter((c) => ["Con falla", "Por revisar"].includes(p.comps[c]));
export const tecnico = (p) => (!p.habilitada ? "Inhabilitado" : ["Con falla", "Por revisar"].find((e) => Object.values(p.comps).includes(e)) || "Óptimo");

export function usePcs(fs) {
  const [pcs, setPcs] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => fs.watchPcs((list) => setPcs(PCS.map((id) => ({ id, habilitada: true, comps: {}, nota: "", revision: "", ...list.find((p) => p.id === id) }))), () => setError(true)), [fs]);
  return { pcs, error };
}
