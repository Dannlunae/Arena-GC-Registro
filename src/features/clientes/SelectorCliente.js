import { useState } from "react";
import { norm, porNombre } from "../../services/normalizers";

export const ANONIMO = { id: "anonimo", nombres: "Anónimo", apellidos: "" };

export default function SelectorCliente({ data, s, valor, onElegir, excluir, onNuevo }) {
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState("");
  const k = norm(q);
  const lista = data.clientes.filter((c) => !k || norm(`${c.nombres} ${c.apellidos} ${c.apodo} ${c.dni}`).includes(k)).sort(porNombre);
  const elegir = (c) => { onElegir(c); setAbierto(false); setQ(""); };
  const fila = (c, detalle, bloqueado) => (
    <button key={c.id} type="button" disabled={bloqueado} onClick={() => elegir(c)}
      style={{ display: "block", width: "100%", textAlign: "left", border: "none", borderBottom: s.line, padding: "10px 12px", cursor: "pointer", opacity: bloqueado ? 0.45 : 1, background: valor?.id === c.id ? "#eef2ff" : "#fff" }}>
      <div style={{ fontWeight: 600 }}>{c.nombres} {c.apellidos}</div><div style={s.muted}>{detalle}</div>
    </button>
  );
  return (
    <>
      <button type="button" style={{ ...s.input, textAlign: "left", cursor: "pointer" }} onClick={() => setAbierto(true)}>
        {valor ? `${valor.nombres} ${valor.apellidos}` : "Seleccionar cliente…"}
      </button>
      {abierto && (
        <div onClick={(e) => { e.stopPropagation(); setAbierto(false); }} style={{ position: "fixed", inset: 0, zIndex: 2500, background: "rgba(15,23,42,.45)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div role="dialog" aria-label="Seleccionar cliente" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
            style={{ width: "100%", maxWidth: 460, height: "min(560px, 85vh)", display: "flex", flexDirection: "column", gap: 10, background: "#fff", borderRadius: 14, padding: 16 }}>
            <div style={s.row}><b>Seleccionar cliente</b><button type="button" aria-label="Cerrar" style={s.btn("secondary")} onClick={() => setAbierto(false)}>✕</button></div>
            <input autoFocus style={s.input} placeholder="Buscar por nombre, documento o apodo" value={q} onChange={(e) => setQ(e.target.value)} />
            <div style={{ flex: 1, minHeight: 0, overflowY: "scroll", border: s.line, borderRadius: 8 }}>
              {fila(ANONIMO, "Sin datos todavía; se completan después")}
              {lista.map((c) => {
                const usado = data.activos.some((x) => x.clienteId === c.id) || excluir?.has(c.id);
                return fila(c, `${c.dni ? `${c.tipoDoc} ${c.dni}` : "sin documento"}${usado ? " · no disponible" : ""}`, usado);
              })}
              {!data.loaded && <div style={s.muted}>Cargando clientes…</div>}
            </div>
            {onNuevo && <button type="button" style={s.btn("secondary")} onClick={() => { setAbierto(false); onNuevo(q); }}>+ Nuevo cliente</button>}
          </div>
        </div>
      )}
    </>
  );
}
