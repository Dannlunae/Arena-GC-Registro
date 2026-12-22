import { useState } from "react";
import { Modal } from "../common/Common";
import { usePcs, pcNombre } from "../pcs/pcs";
import { useAhora, duracion } from "../common/tiempo";

export default function Transicion({ e, data, user, s, showToast, onSaved, onClose }) {
  const { pcs } = usePcs(data.fs);
  const ahora = useAhora();
  const [busy, setBusy] = useState(false);
  const activos = data.activos;
  const hacer = async (accion, mensaje) => {
    setBusy(true);
    try { const c = await accion(); if (onSaved) onSaved(c); showToast(mensaje); onClose(); }
    catch (err) { showToast(err.message || "No se pudo completar", true); setBusy(false); }
  };
  const mover = (pc, otro) => {
    if (otro && !window.confirm(`${otro.nombres} está en ${pcNombre(pc)}. ¿Pasarlo al aire y ocupar la PC?`)) return;
    hacer(() => data.fs.transicion(e.id, pc, user, otro?.id), `${e.nombres}: ${pcNombre(pc)}`);
  };
  return (
    <Modal s={s} title={`${e.nombres} · ${pcNombre(e.pc)}`} onClose={onClose}>
      <div style={s.muted}>Tiempo de uso: {duracion(e, ahora)}</div>
      <div style={{ ...s.row, margin: "12px 0" }}>
        <button style={s.btn("secondary")} disabled={busy || e.pc === 0} onClick={() => mover(0)}>Dejar en el aire</button>
        <button style={s.btn()} disabled={busy} onClick={() => hacer(async () => { await data.fs.marcarSalida(e.id, user); return { salidaMs: Date.now(), salidaPor: user.name }; }, "Salida registrada")}>Marcar salida</button>
      </div>
      <b>Transición a</b>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(84px,1fr))", gap: 6, marginTop: 8 }}>
        {(pcs || []).filter((p) => p.habilitada && p.id !== e.pc).map((p) => {
          const otro = activos.find((x) => x.pc === p.id);
          return <button key={p.id} disabled={busy} style={{ ...s.btn("secondary"), padding: "6px 4px", background: otro ? "#eef2ff" : "#fff" }} onClick={() => mover(p.id, otro)}>{pcNombre(p.id)}{otro && <div style={{ fontSize: 10 }}>{otro.nombres}</div>}</button>;
        })}
      </div>
    </Modal>
  );
}
