import { pcNombre } from "../pcs/pcs";

// Mueve un cliente a una PC, o a State con pc = 0. Si la PC está ocupada, su cliente pasa a State.
export async function mover(data, user, showToast, id, pc) {
  const e = data.activos.find((x) => x.id === id);
  if (!e || e.pc === pc) return;
  const otro = pc ? data.activos.find((x) => x.pc === pc) : null;
  if (otro && !window.confirm(`${otro.nombres} está en ${pcNombre(pc)}. ¿Pasarlo a State y ocupar la PC?`)) return;
  try { await data.fs.transicion(id, pc, user, otro?.id); showToast(`${e.nombres}: ${pcNombre(pc)}`); }
  catch (err) { showToast(err.message || "No se pudo mover", true); }
}
