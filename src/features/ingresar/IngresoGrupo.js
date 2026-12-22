import { useState } from "react";
import { Modal } from "../common/Common";
import { usePcs, pcNombre } from "../pcs/pcs";
import { porNombre } from "../../services/normalizers";

export default function IngresoGrupo({ data, user, s, showToast, onClose }) {
  const { pcs } = usePcs(data.fs);
  const [filas, setFilas] = useState([]); // [{ pc, clienteId, comentario }]
  const [busy, setBusy] = useState(false);
  const ocupadas = new Set(data.activos.map((e) => e.pc));
  const dentro = new Set(data.activos.map((e) => e.clienteId));
  const clientes = [...data.clientes].sort(porNombre);
  const alternar = (pc) => setFilas((l) => (l.some((f) => f.pc === pc) ? l.filter((f) => f.pc !== pc) : [...l, { pc, clienteId: "anonimo", comentario: "" }].sort((a, b) => a.pc - b.pc)));
  const cambiar = (pc, k, v) => setFilas((l) => l.map((f) => (f.pc === pc ? { ...f, [k]: v } : f)));

  const registrar = async () => {
    setBusy(true);
    try {
      const items = filas.map((f) => ({ pc: f.pc, comentario: f.comentario, cliente: data.clientes.find((c) => c.id === f.clienteId) || { id: "anonimo", nombres: "Anónimo", apellidos: "" } }));
      await data.fs.registrarGrupo(items, user);
      showToast(`${items.length} ingresos registrados a la misma hora`); onClose();
    } catch (e) { showToast(e.message || "No se pudo registrar", true); setBusy(false); }
  };

  return (
    <Modal s={s} title="Ingreso múltiple" onClose={onClose}>
      <div style={s.muted}>1. Marca las PC libres.</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(68px,1fr))", gap: 6, maxHeight: 140, overflowY: "auto", margin: "6px 0 12px" }}>
        {(pcs || []).filter((p) => p.habilitada && !ocupadas.has(p.id)).map((p) => {
          const on = filas.some((f) => f.pc === p.id);
          return <button key={p.id} aria-pressed={on} onClick={() => alternar(p.id)} style={{ ...s.btn(on ? "primary" : "secondary"), padding: "6px 4px" }}>{pcNombre(p.id)}</button>;
        })}
      </div>
      <div style={s.muted}>2. Elige quién usa cada una.</div>
      <div style={{ maxHeight: 260, overflowY: "auto" }}>
        {filas.map((f) => (
          <div key={f.pc} style={{ display: "grid", gap: 4, padding: "8px 0", borderBottom: s.line }}>
            <b>{pcNombre(f.pc)}</b>
            <select style={s.input} value={f.clienteId} onChange={(e) => cambiar(f.pc, "clienteId", e.target.value)}>
              <option value="anonimo">Anónimo (completar después)</option>
              {clientes.filter((c) => !dentro.has(c.id) && !filas.some((x) => x.pc !== f.pc && x.clienteId === c.id)).map((c) => <option key={c.id} value={c.id}>{c.nombres} {c.apellidos} · {c.tipoDoc} {c.dni}</option>)}
            </select>
            <input style={s.input} placeholder="Comentario (opcional)" maxLength={500} value={f.comentario} onChange={(e) => cambiar(f.pc, "comentario", e.target.value)} />
          </div>
        ))}
      </div>
      <div style={{ ...s.row, justifyContent: "flex-end", marginTop: 12 }}>
        <button style={s.btn("secondary")} onClick={onClose}>Cancelar</button>
        <button style={{ ...s.btn(), opacity: filas.length && !busy ? 1 : 0.5 }} disabled={!filas.length || busy} onClick={registrar}>Registrar {filas.length} ingreso(s)</button>
      </div>
    </Modal>
  );
}
