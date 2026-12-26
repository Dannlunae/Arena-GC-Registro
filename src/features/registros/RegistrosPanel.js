import IngresoGrupo from "../ingresar/IngresoGrupo";
import { useState, useEffect, useMemo } from "react";
import { Modal } from "../common/Common";
import Transicion from "./Transicion";
import EditarIngreso from "./EditarIngreso";
import { PCS, pcNombre } from "../pcs/pcs";
import IngresarPanel from "../ingresar/IngresarPanel";
import { norm, limaStamp, fechaPe, horaPe } from "../../services/normalizers";
import { downloadCsv } from "../../services/downloads";
import { exportarExcel, exportarPdf, exportarGC, COLS_GC } from "../../services/reportes";
import { useAhora, duracion } from "../common/tiempo";

export default function RegistrosPanel({ data, user, s, showToast, onNuevo }) {
  const [nuevo, setNuevo] = useState(false);
  const [grupo, setGrupo] = useState(false);
  const { fs, hoy, ingresosHoy, resumenHoy } = data;
  const [dia, setDia] = useState(hoy);
  const [dniQ, setDniQ] = useState("");
  const [modo, setModo] = useState("dia"); // dia | rango | mes
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(hoy);
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const [completo, setCompleto] = useState(false);
  const [ini, fin] = modo === "mes" ? [`${mes}-01`, `${mes}-31`] : modo === "rango" ? [desde, hasta].sort() : [dia, dia];
  const enVivo = modo === "dia" && dia === hoy;
  const periodo = modo === "mes" ? mes : modo === "rango" ? `${ini}_a_${fin}` : dia;
  const [q, setQ] = useState("");
  const [pcF, setPcF] = useState("");
  const ahora = useAhora();
  const [mover, setMover] = useState(null);
  const [lista, setLista] = useState([]);
  const [dias, setDias] = useState([]);
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState(null);
  const esDni = /^(\d{8,9}|(?=.*[A-Z])[A-Z0-9]{6,12})$/.test(dniQ);

  useEffect(() => { fs.getDias().then(setDias).catch(() => {}); }, [fs]); // resumen de los últimos días (1 lectura por día)

  useEffect(() => { // hoy se escucha en vivo; otro día o un DNI se leen solo cuando los pides
    if (!esDni && enVivo) return;
    let vivo = true;
    setLoading(true);
    setLista([]);
    (esDni ? fs.getPorDni(dniQ) : modo === "dia" ? fs.getDia(dia) : fs.getRango(ini, fin))
      .then((l) => vivo && setLista(l))
      .catch((e) => showToast("No se pudo leer: " + (e.code || e.message), true))
      .finally(() => vivo && setLoading(false));
    return () => { vivo = false; };
  }, [fs, dia, hoy, dniQ, esDni, modo, ini, fin]); // eslint-disable-line

  const base = !esDni && enVivo ? ingresosHoy : lista;
  const filas = useMemo(() => {
    const k = norm(q);
    return base.filter((e) => (!pcF || e.pc === Number(pcF)) && (!k || norm(`${pcNombre(e.pc)} ${e.dni} ${e.apellidos} ${e.nombres} ${e.apodo} ${e.comentario} ${e.usuario}`).includes(k)));
  }, [base, q, pcF]);

  const salida = async (e) => {
    try {
      await fs.marcarSalida(e.id, user);
      setLista((l) => l.map((x) => (x.id === e.id ? { ...x, salidaMs: Date.now(), salidaPor: user.name } : x)));
      showToast(`Salida registrada · ${e.nombres}`);
    } catch (err) { showToast("No se pudo marcar la salida: " + (err.code || err.message), true); }
  };
  const exportar = (tipo) => {
    const nombre = `registros-${esDni ? dniQ : periodo}`;
    const completoNombre = (e) => [e.nombres, e.apellidos].filter(Boolean).join(" ");
    if (!completo) {
      const porDia = {};
      [...filas].sort((a, b) => a.tsMs - b.tsMs).forEach((e) => {
        const d = limaStamp(e.tsMs).slice(0, 10);
        const lista = (porDia[d] = porDia[d] || []);
        const pcInicial = e.cambios && e.cambios.length ? e.cambios[0].split(" → ")[0].replace(/^PC (\d)$/, "PC 0$1") : pcNombre(e.pc);
        lista.push([lista.length + 1, fechaPe(d), e.tipoDoc && e.tipoDoc !== "DNI" ? `${e.tipoDoc} ${e.dni}` : e.dni || (e.clienteId === "anonimo" ? "" : "Sin documento"), completoNombre(e), horaPe(e.tsMs), horaPe(e.salidaMs), pcInicial]);
      });
      const dias = Object.keys(porDia).sort().map((d) => ({ dia: d, filas: porDia[d] }));
      const planas = dias.flatMap((d) => d.filas);
      if (tipo === "csv") return downloadCsv(`${nombre}.csv`, [COLS_GC, ...planas]);
      (tipo === "pdf" ? exportarPdf(nombre, "Formato de usuarios", COLS_GC, planas) : exportarGC(nombre, dias)).catch(() => showToast("No se pudo exportar", true));
      return;
    }
    const cols = ["Fecha", "Nombres y apellidos", "Tipo de documento", "Número", "Ingreso", "Salida", "Tiempo de uso", "PC inicial", "Transiciones", "PC final", "Comentario", "Registró", "Registró salida", "Correcciones de hora"];
    const origen = (x) => x.split(" → ")[0];
    const rows = filas.map((e) => {
      const h = e.cambios || [];
      const inicialPc = h.length ? origen(h[0]) : pcNombre(e.pc);
      const finalPc = !e.salidaMs ? "Aún dentro" : e.pc ? pcNombre(e.pc) : h.length ? origen(h[h.length - 1]) : pcNombre(e.pc);
      return [fechaPe(limaStamp(e.tsMs).slice(0, 10)), completoNombre(e), e.tipoDoc, e.dni, horaPe(e.tsMs), horaPe(e.salidaMs), duracion(e, ahora), inicialPc, h.join(" | "), finalPc, e.comentario, e.usuario, e.salidaPor || "", (e.ajustes || []).join(" | ")];
    });
    if (tipo === "csv") return downloadCsv(`${nombre}.csv`, [cols, ...rows]);
    (tipo === "pdf" ? exportarPdf(nombre, `Ingresos ${esDni ? dniQ : periodo}`, cols, rows) : exportarExcel(nombre, cols, rows)).catch(() => showToast("No se pudo exportar", true));
  };

  const chips = [{ dia: hoy, total: resumenHoy ? resumenHoy.total : 0 }, ...dias.filter((d) => d.dia !== hoy)].slice(0, 10);

  return (
    <div>
      <div style={s.card}>
        <div style={{ ...s.row, marginBottom: 12 }}>
          <div><div style={{ fontSize: 18, fontWeight: 600 }}>Historial de ingresos</div><div style={s.muted}>Consulta cuándo ingresó cada cliente y los detalles de su visita.</div></div>
          <div style={{ display: "flex", gap: 8 }}><button style={s.btn("secondary")} onClick={() => setGrupo(true)}>+ Ingreso múltiple</button><button style={s.btn()} onClick={() => setNuevo(true)}>+ Registrar ingreso</button></div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input style={{ ...s.input, flex: "1 1 160px" }} placeholder="Buscar por DNI o documento…" maxLength={12} value={dniQ} onChange={(e) => setDniQ(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
          <select style={{ ...s.input, flex: "0 1 150px" }} value={modo} disabled={esDni} onChange={(e) => setModo(e.target.value)}><option value="dia">Por día</option><option value="rango">Rango de fechas</option><option value="mes">Por mes</option></select>
          {modo === "mes" ? <input style={{ ...s.input, flex: "1 1 150px" }} type="month" value={mes} max={hoy.slice(0, 7)} disabled={esDni} onChange={(e) => setMes(e.target.value || hoy.slice(0, 7))} />
            : (modo === "rango" ? [[desde, setDesde, "Desde"], [hasta, setHasta, "Hasta"]] : [[dia, setDia, "Día"]]).map(([v, set, nombre]) => <input key={nombre} aria-label={nombre} title={nombre} style={{ ...s.input, flex: "1 1 150px" }} type="date" value={v} max={hoy} disabled={esDni} onChange={(e) => set(e.target.value || hoy)} />)}
          <input style={{ ...s.input, flex: "1 1 160px" }} placeholder="Filtrar lo mostrado…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select style={{ ...s.input, flex: "0 1 160px" }} value={pcF} onChange={(e) => setPcF(e.target.value)}><option value="">Todas las PC</option>{PCS.map((n) => <option key={n} value={n}>{pcNombre(n)}</option>)}</select>
          <button style={s.btn(completo ? "primary" : "secondary")} aria-pressed={completo} title="Cambiar formato de exportación" onClick={() => setCompleto(!completo)}>⇄ {completo ? "Completo" : "Formato GC"}</button>
          <button style={s.btn("secondary")} onClick={() => exportar("xlsx")} disabled={!filas.length}>Excel</button>
          <button style={s.btn("secondary")} onClick={() => exportar("pdf")} disabled={!filas.length}>PDF</button>
          <button style={s.btn("secondary")} onClick={() => exportar("csv")} disabled={!filas.length}>CSV</button>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
          {chips.map((d) => (
            <button key={d.dia} onClick={() => { setDniQ(""); setModo("dia"); setDia(d.dia); }}
              style={{ ...s.btn(!esDni && modo === "dia" && dia === d.dia ? "primary" : "secondary"), padding: "5px 10px", fontSize: 12 }}>
              {d.dia === hoy ? "Hoy" : d.dia.slice(5)} · {d.total}
            </button>
          ))}
        </div>
        <div style={{ ...s.muted, marginTop: 8 }}>
          {loading ? "Cargando…" : `${filas.length} registro(s) · ${esDni ? `DNI ${dniQ}` : enVivo ? "hoy" : periodo}`}
        </div>
      </div>
      <div style={{ ...s.card, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr style={{ color: "#6b7280", textAlign: "left", background: "#f5f5f5", fontSize: 11, textTransform: "uppercase" }}>
            {["Cliente", "Acciones", "Fecha", "Hora de ingreso", "Hora de salida", "PC", "Comentario", "Registrado por"].map((h) => <th key={h} style={{ padding: 8 }}>{h}</th>)}
          </tr></thead>
          <tbody>
            {filas.map((e) => {
              const t = limaStamp(e.tsMs), f = t.slice(0, 10);
              const c = { padding: "10px 8px" };
              return (
                <tr key={e.id} style={{ borderTop: "1px solid #e5e7eb", verticalAlign: "top" }}>
                  <td style={c}><div style={{ fontWeight: 500 }}>{[e.nombres, e.apellidos].filter(Boolean).join(" ")} {e.n > 1 && <span style={s.tag("#171717", "#fff")}>n.º {e.n} del día</span>}</div><div style={s.muted}>{e.dni ? `${e.tipoDoc} ${e.dni}` : "sin documento"} · {e.apodo || "—"}</div></td>
                  <td style={{ ...c, whiteSpace: "nowrap" }}>{e.salidaMs ? <span style={s.muted}>Finalizado</span> : <><button style={{ ...s.btn(), padding: "5px 8px", marginRight: 4 }} onClick={() => salida(e)}>Marcar salida</button><button style={{ ...s.btn("secondary"), padding: "5px 8px" }} onClick={() => setMover(e)}>Transición</button></>}</td>
                  <td style={c}>{f.split("-").reverse().join("/")}<div style={s.muted}>{new Date(`${f}T12:00:00`).toLocaleDateString("es-PE", { weekday: "long" })}</div></td>
                  <td style={c}>{t.slice(11)}{(e.ajustes || []).map((x, i) => <div key={i} style={s.muted}>{x}</div>)}</td>
                  <td style={c}>{e.salidaMs ? <>{horaPe(e.salidaMs)}{limaStamp(e.salidaMs).slice(0, 10) !== f && <div style={s.muted}>{fechaPe(limaStamp(e.salidaMs).slice(0, 10))}</div>}</> : <span style={s.muted}>En uso</span>}</td>
                  <td style={c}><div style={s.muted}>{duracion(e, ahora)}</div><span style={s.tag("#f3f4f6")}>{pcNombre(e.pc)}</span>
                    {(e.cambios || []).map((x, i) => <div key={i} style={s.muted}>{x}</div>)}
                  </td>
                  <td style={c}>{e.comentario || <span style={s.muted}>Sin comentario</span>} <button style={{ border: "none", background: "none", cursor: "pointer", textDecoration: "underline", fontSize: 11 }} onClick={() => setEdit(e)}>{e.clienteId === "anonimo" ? "Completar datos" : "Modificar"}</button></td>
                  <td style={c}>{e.usuario || "—"}{e.salidaPor && <div style={s.muted}>Salida: {e.salidaPor}</div>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filas.length && !loading && <div style={s.muted}>Sin registros.</div>}
      </div>
      {grupo && <IngresoGrupo data={data} user={user} s={s} showToast={showToast} onClose={() => setGrupo(false)} />}
      {nuevo && <Modal s={s} title="Registrar ingreso" onClose={() => setNuevo(false)}><IngresarPanel data={data} user={user} s={s} showToast={showToast} onNuevo={onNuevo} onClose={() => setNuevo(false)} /></Modal>}
      {mover && <Transicion e={mover} data={data} user={user} s={s} showToast={showToast} onClose={() => setMover(null)} onSaved={(c) => setLista((l) => l.map((x) => (x.id === mover.id ? { ...x, ...c } : x)))} />}
      {edit && <EditarIngreso e={edit} data={data} user={user} s={s} showToast={showToast} onClose={() => setEdit(null)} onSaved={(c) => setLista((l) => l.map((x) => (x.id === edit.id ? { ...x, ...c } : x)))} />}
    </div>
  );
}
