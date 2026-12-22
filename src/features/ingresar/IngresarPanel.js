import { useState, useMemo, useRef } from "react";
import { norm, porNombre, limaStamp } from "../../services/normalizers";

export default function IngresarPanel({ data, user, s, showToast, onNuevo, onClose }) {
  const { clientes, categorias, resumenHoy, fs, loaded } = data;
  const [q, setQ] = useState("");
  const [cm, setCm] = useState("");
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  const lista = useMemo(() => {
    const k = norm(q);
    return clientes.filter((c) => !k || norm(`${c.nombres} ${c.apellidos} ${c.apodo} ${c.dni}`).includes(k)).sort(porNombre).slice(0, 30);
  }, [clientes, q]);
  const catName = (id) => (categorias.find((k) => k.id === id) || {}).nombre || "";

  const registrar = async (c) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fs.registrarIngreso(c, cm, user);
      showToast(`${c.nombres} registrado · ${limaStamp(Date.now()).slice(11)}${r.n > 1 ? ` (ingreso n.º ${r.n} hoy)` : ""}`);
      onClose();
    } catch (e) { showToast(e.message || "No se pudo registrar", true); }
    finally { setBusy(false); }
  };
  const enter = (e) => { if (e.key !== "Enter") return; if (lista[0]) setSel(lista[0]); else if (q.trim()) onNuevo(q); };

  return (
    <div>
      <div style={s.muted}>Registra una visita sin salir de este formulario.</div>
      <div style={{ fontWeight: 600, margin: "14px 0 6px" }}>Cliente *</div>
      <input ref={ref} autoFocus style={s.input} placeholder="Buscar por DNI, nombre o apodo" value={q} onChange={(e) => { setQ(e.target.value); setSel(null); }} onKeyDown={enter} />
      <div style={{ border: s.line, borderRadius: 6, maxHeight: 170, overflowY: "auto", marginTop: 6 }}>
        {!loaded && <div style={s.muted}>Cargando clientes…</div>}
        {lista.map((c) => (
          <div key={c.id} onClick={() => setSel(c)} style={{ padding: "7px 10px", cursor: "pointer", background: sel && sel.id === c.id ? "#eef2ff" : "#fff" }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{c.nombres} {c.apellidos}</div>
            <div style={s.muted}>{c.dni || "sin DNI"} · {c.apodo} {catName(c.categoriaId)}{resumenHoy?.porCliente?.[c.id] ? ` · hoy: ${resumenHoy.porCliente[c.id]}` : ""}</div>
          </div>
        ))}
        {loaded && !lista.length && <button style={{ ...s.btn("secondary"), margin: 8 }} onClick={() => onNuevo(q)}>Crear cliente</button>}
      </div>
      <div style={{ ...s.muted, marginTop: 4 }}>Cliente: {sel ? `${sel.nombres} ${sel.apellidos}` : "Selecciona un cliente"}</div>
      <div style={{ fontWeight: 600, margin: "14px 0 6px" }}>Comentario (opcional)</div>
      <textarea style={{ ...s.input, minHeight: 60 }} placeholder="Sin comentario" value={cm} maxLength={500} onChange={(e) => setCm(e.target.value)} />
      <div style={{ ...s.row, justifyContent: "flex-end", marginTop: 16 }}>
        <button style={s.btn("secondary")} onClick={onClose}>Cancelar</button>
        <button style={{ ...s.btn(), background: "#4f46e5", borderColor: "#4f46e5", opacity: sel && !busy ? 1 : 0.5 }} disabled={!sel || busy} onClick={() => registrar(sel)}>Registro</button>
      </div>
    </div>
  );
}
