import { useState, useMemo, useRef } from "react";
import { usePcs, pcNombre, tecnico } from "../pcs/pcs";
import { norm, porNombre, limaStamp } from "../../services/normalizers";

const ANONIMO = { id: "anonimo", nombres: "Anónimo", apellidos: "" };

export default function IngresarPanel({ data, user, s, showToast, onNuevo, onClose, pcInicial }) {
  const { clientes, categorias, resumenHoy, fs, loaded } = data;
  const ocupadas = new Set(data.activos.map((e) => e.pc));
  const [q, setQ] = useState("");
  const [cm, setCm] = useState("");
  const [sel, setSel] = useState(null);
  const [pc, setPc] = useState(pcInicial || 0);
  const { pcs } = usePcs(fs);
  const [seguir, setSeguir] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  const lista = useMemo(() => {
    const k = norm(q);
    return clientes.filter((c) => !k || norm(`${c.nombres} ${c.apellidos} ${c.apodo} ${c.dni}`).includes(k)).sort(porNombre).slice(0, 30);
  }, [clientes, q]);
  const catName = (id) => (categorias.find((k) => k.id === id) || {}).nombre || "";

  const registrar = async (c) => {
    if (busy || !pc) return;
    const otro = data.activos.find((e) => e.pc === pc);
    if (otro && !window.confirm(`${otro.nombres} está en ${pcNombre(pc)}. ¿Pasarlo a State y registrar aquí?`)) return;
    setBusy(true);
    try {
      const r = await fs.registrarIngreso(c, cm, user, pc, otro?.id);
      showToast(`${c.nombres} registrado · ${limaStamp(Date.now()).slice(11)}${r.n > 1 ? ` (ingreso n.º ${r.n} hoy)` : ""}`);
      if (seguir) { setSel(null); setQ(""); setCm(""); setPc(0); } else onClose();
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
        <div onClick={() => setSel(ANONIMO)} style={{ padding: "7px 10px", cursor: "pointer", borderBottom: s.line, background: sel === ANONIMO ? "#eef2ff" : "#fff" }}><b>Anónimo</b><div style={s.muted}>Sin datos todavía; se completan después</div></div>
        {lista.map((c) => (
          <div key={c.id} onClick={() => setSel(c)} style={{ padding: "7px 10px", cursor: "pointer", background: sel && sel.id === c.id ? "#eef2ff" : "#fff" }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{c.nombres} {c.apellidos}</div>
            <div style={s.muted}>{c.dni ? `${c.tipoDoc} ${c.dni}` : "sin documento"}{data.activos.some((x) => x.clienteId === c.id) ? " · ya está dentro" : ""} · {c.apodo} {catName(c.categoriaId)}{resumenHoy?.porCliente?.[c.id] ? ` · hoy: ${resumenHoy.porCliente[c.id]}` : ""}</div>
          </div>
        ))}
        {loaded && !lista.length && <button style={{ ...s.btn("secondary"), margin: 8 }} onClick={() => (onNuevo ? onNuevo(q) : showToast("Crea el cliente en Clientes o usa Anónimo", true))}>Crear cliente</button>}
      </div>
      <div style={{ ...s.muted, marginTop: 4 }}>Cliente: {sel ? `${sel.nombres} ${sel.apellidos}` : "Selecciona un cliente"}</div>
      <div style={{ fontWeight: 600, margin: "14px 0 6px" }}>PC *</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(64px,1fr))", gap: 6, maxHeight: 130, overflowY: "auto" }}>
        {(pcs || []).map((p) => <button key={p.id} disabled={!p.habilitada} title={ocupadas.has(p.id) ? "En uso" : p.habilitada ? tecnico(p) : "Inhabilitada"} onClick={() => setPc(p.id)} style={{ ...s.btn(pc === p.id ? "primary" : "secondary"), padding: "6px 4px", opacity: p.habilitada ? 1 : 0.35, background: pc === p.id ? "#171717" : ocupadas.has(p.id) ? "#eef2ff" : "#fff", color: pc === p.id ? "#fff" : tecnico(p) === "Con falla" ? "#b91c1c" : "#374151" }}>{pcNombre(p.id)}</button>)}
      </div>
      <div style={{ fontWeight: 600, margin: "14px 0 6px" }}>Comentario (opcional)</div>
      <textarea style={{ ...s.input, minHeight: 60 }} placeholder="Sin comentario" value={cm} maxLength={500} onChange={(e) => setCm(e.target.value)} />
      <label style={{ ...s.muted, display: "block", marginTop: 10 }}><input type="checkbox" checked={seguir} onChange={(e) => setSeguir(e.target.checked)} /> Registrar otro ingreso al terminar</label>
      <div style={{ ...s.row, justifyContent: "flex-end", marginTop: 16 }}>
        <button style={s.btn("secondary")} onClick={onClose}>Cancelar</button>
        <button style={{ ...s.btn(), background: "#4f46e5", borderColor: "#4f46e5", opacity: sel && pc && !busy ? 1 : 0.5 }} disabled={!sel || !pc || busy} onClick={() => registrar(sel)}>Registro</button>
      </div>
    </div>
  );
}
