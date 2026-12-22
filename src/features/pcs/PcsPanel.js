import { useState } from "react";
import { exportarExcel, exportarPdf } from "../../services/reportes";
import { Modal } from "../common/Common";
import { COMPONENTES, ESTADOS, usePcs, pcNombre, fallas, tecnico } from "./pcs";

const COLOR = { "Óptimo": "#047857", "Con falla": "#b91c1c", "Por revisar": "#b45309", Inhabilitada: "#475569", Inhabilitado: "#475569" };
const fecha = (d) => (d ? d.split("-").reverse().join("/") : "Sin revisión");

export default function PcsPanel({ data, s, showToast }) {
  const { pcs, error } = usePcs(data.fs);
  const [q, setQ] = useState("");
  const [disp, setDisp] = useState("");
  const [est, setEst] = useState("");
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  if (error) return <div style={s.card}>No se pudo leer el estado de las PC.</div>;
  if (!pcs) return <div style={s.card}>Cargando…</div>;

  const filas = pcs.filter((p) => (!disp || String(p.habilitada) === disp) && (!est || tecnico(p) === est)
    && `${pcNombre(p.id)} ${p.nota} ${fallas(p).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  const tag = (t) => <span style={{ ...s.tag("#f8fafc", COLOR[t]), border: `1px solid ${COLOR[t]}33` }}>{t}</span>;
  const resumen = [["Habilitadas", pcs.filter((p) => p.habilitada).length, "Óptimo"], ["Con fallas", pcs.filter((p) => tecnico(p) === "Con falla").length, "Con falla"],
    ["Por revisar", pcs.filter((p) => tecnico(p) === "Por revisar").length, "Por revisar"], ["Inhabilitadas", pcs.filter((p) => !p.habilitada).length, "Inhabilitada"]];

  const reporte = (tipo) => {
    const cols = ["PC", "Disponibilidad", "Estado técnico", ...COMPONENTES, "Nota", "Última revisión"];
    const rows = filas.map((p) => [pcNombre(p.id), p.habilitada ? "Habilitada" : "Inhabilitada", tecnico(p), ...COMPONENTES.map((c) => (p.habilitada ? p.comps[c] || "Óptimo" : "Inhabilitado")), p.nota, fecha(p.revision)]);
    (tipo === "pdf" ? exportarPdf("estado-pc", "Estado de las PC", cols, rows) : exportarExcel("estado-pc", cols, rows)).catch(() => showToast("No se pudo exportar", true));
  };

  const guardar = async () => {
    setBusy(true);
    try { await data.fs.guardarPc({ ...f, nota: f.nota.trim(), revision: data.hoy }); showToast("Cambios guardados"); setF(null); }
    catch (e) { showToast(e.message || "No se pudo guardar", true); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <div style={s.card}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>Estado de las PC</div>
        <div style={s.muted}>Supervisa disponibilidad, periféricos y fallas de las 33 estaciones.</div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}><button style={s.btn("secondary")} onClick={() => reporte("xlsx")}>Excel</button><button style={s.btn("secondary")} onClick={() => reporte("pdf")}>PDF</button></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, margin: "14px 0" }}>
          {resumen.map(([t, n, c]) => <div key={t} style={{ border: s.line, borderRadius: 8, padding: 12 }}><div style={s.muted}>{t}</div><div style={{ fontSize: 22, fontWeight: 700, color: COLOR[c] }}>{n}</div></div>)}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input style={{ ...s.input, flex: "2 1 200px" }} placeholder="Buscar PC o incidencia" value={q} onChange={(e) => setQ(e.target.value)} />
          <select style={{ ...s.input, flex: "1 1 150px" }} value={disp} onChange={(e) => setDisp(e.target.value)}>
            <option value="">Toda disponibilidad</option><option value="true">Habilitadas</option><option value="false">Inhabilitadas</option>
          </select>
          <select style={{ ...s.input, flex: "1 1 150px" }} value={est} onChange={(e) => setEst(e.target.value)}>
            <option value="">Todo estado técnico</option>{ESTADOS.slice(0, 3).map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 10 }}>
        {filas.map((p) => (
          <button key={p.id} onClick={() => setF(p)} style={{ ...s.card, marginBottom: 0, textAlign: "left", cursor: "pointer" }}>
            <div style={s.row}><b>{pcNombre(p.id)}</b>{tag(p.habilitada ? "Óptimo" : "Inhabilitada") && <span style={{ fontSize: 11, color: p.habilitada ? "#047857" : "#475569" }}>{p.habilitada ? "Habilitada" : "Inhabilitada"}</span>}</div>
            <div style={{ margin: "12px 0" }}>{tag(tecnico(p))}</div>
            <div style={{ ...s.row, ...s.muted }}><span>{fecha(p.revision)}</span><span>{fallas(p).length ? `${fallas(p).length} incidencia(s)` : "Sin incidencias"}</span></div>
          </button>
        ))}
      </div>
      {f && (
        <Modal s={s} title={`Ficha técnica · ${pcNombre(f.id)}`} onClose={() => setF(null)}>
          <div style={s.muted}>Última revisión: {fecha(f.revision)}</div>
          <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
            {[true, false].map((v) => <button key={String(v)} style={{ ...s.btn(f.habilitada === v ? "primary" : "secondary"), flex: 1 }} onClick={() => setF({ ...f, habilitada: v })}>{v ? "Habilitada" : "Inhabilitada"}</button>)}
          </div>
          <div style={s.row}><b>Componentes</b>{tag(tecnico(f))}</div>
          {COMPONENTES.map((c) => (
            <div key={c} style={{ ...s.row, padding: "6px 0", borderBottom: s.line }}>
              <span>{c}</span>
              <select style={{ ...s.input, width: 150 }} disabled={!f.habilitada} value={f.habilitada ? f.comps[c] || "Óptimo" : "Inhabilitado"} onChange={(e) => setF({ ...f, comps: { ...f.comps, [c]: e.target.value } })}>{(f.habilitada ? ESTADOS : ["Inhabilitado"]).map((x) => <option key={x}>{x}</option>)}</select>
            </div>
          ))}
          <div style={{ fontWeight: 600, margin: "12px 0 6px" }}>Nota técnica</div>
          <textarea style={{ ...s.input, minHeight: 70 }} maxLength={300} value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} />
          <div style={{ ...s.row, justifyContent: "flex-end", marginTop: 12 }}>
            <button style={s.btn("secondary")} onClick={() => setF(null)}>Cerrar</button>
            <button style={{ ...s.btn(), background: "#4f46e5", borderColor: "#4f46e5" }} disabled={busy} onClick={guardar}>Aplicar cambios</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
