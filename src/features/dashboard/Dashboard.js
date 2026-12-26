import { useEffect, useState } from "react";
import Cabinas from "./Cabinas";

export default function Dashboard({ data, user, s, showToast, isMobile }) {
  const { fs, hoy, clientes, categorias, ingresosHoy, resumenHoy } = data;
  const [dias, setDias] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => { fs.getDias().then(setDias).catch(() => setError(true)); }, [fs]);

  const totalHoy = resumenHoy ? resumenHoy.total : 0;
  // Últimos 14 días del calendario; un día sin ingresos vale 0.
  const serie = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(`${hoy}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 13 + i);
    const dia = d.toISOString().slice(0, 10);
    return { dia, n: dia === hoy ? totalHoy : (dias.find((x) => x.dia === dia) || {}).total || 0 };
  });
  const max = Math.max(1, ...serie.map((d) => d.n));
  const x = (i) => 10 + i * 30, y = (n) => 130 - (n / max) * 115;
  const semana = serie.slice(-7).reduce((a, d) => a + d.n, 0);
  const cats = [...categorias.map((k) => [k.nombre, clientes.filter((c) => c.categoriaIds.includes(k.id)).length]),
    ["Sin categoría", clientes.filter((c) => !categorias.some((k) => c.categoriaIds.includes(k.id))).length]];
  const ultimos = [...ingresosHoy].sort((a, b) => b.tsMs - a.tsMs).slice(0, 5);
  const grid = (cols) => ({ display: "grid", gridTemplateColumns: isMobile ? "1fr" : cols, gap: 16, marginBottom: 16 });
  const card = { ...s.card, marginBottom: 0, minWidth: 0 };
  const titulo = (t) => <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 12 }}>{t}</div>;
  const chart = (hijos) => (
    <svg viewBox="0 0 410 150" style={{ width: "100%" }}>
      {[15, 72, 130].map((v) => <line key={v} x1="0" x2="410" y1={v} y2={v} stroke="#eee" />)}
      {hijos}
      {serie.map((d, i) => i % 2 ? <text key={d.dia} x={x(i)} y="146" fontSize="9" fill="#888" textAnchor="middle">{d.dia.slice(8)}</text> : null)}
    </svg>
  );

  return (
    <div>
      {error && <div style={{ color: "#b91c1c", marginBottom: 10 }}>No se pudo leer el historial.</div>}
      <div style={grid("repeat(3,1fr)")}>
        {[["Ingresos hoy", totalHoy], ["Ingresos (7 días)", semana], ["Clientes registrados", clientes.length]].map(([t, v]) => (
          <div key={t} style={card}>{titulo(t)}<div style={{ fontSize: 28, fontWeight: 700 }}>{v}</div></div>
        ))}
      </div>
      {ingresosHoy.some((e) => e.clienteId === "anonimo") && <div style={{ ...s.card, background: "#fffbeb" }}>Hay {ingresosHoy.filter((e) => e.clienteId === "anonimo").length} ingreso(s) anónimo(s) de hoy por completar en Ingresos.</div>}
      <Cabinas data={data} user={user} s={s} showToast={showToast} />
      <div style={grid("3fr 2fr")}>
        <div style={card}>{titulo("Ingresos por día")}
          {chart(<polyline fill="none" stroke="#171717" strokeWidth="2.5" points={serie.map((d, i) => `${x(i)},${y(d.n)}`).join(" ")} />)}
          <div style={s.muted}>Máximo del periodo: {max}</div>
        </div>
        <div style={card}>{titulo("Últimos ingresos de hoy")}
          {ultimos.map((e) => <div key={e.id} style={{ marginBottom: 10 }}><div style={{ fontWeight: 500 }}>{e.nombres}</div><div style={s.muted}>{e.dni || "sin DNI"} · {e.apodo || "—"}</div></div>)}
          {!ultimos.length && <div style={s.muted}>Aún no hay ingresos hoy.</div>}
        </div>
      </div>
      <div style={grid("2fr 3fr")}>
        <div style={card}>{titulo("Clientes por categoría")}
          {cats.map(([nombre, n]) => <div key={nombre} style={{ ...s.row, padding: "8px 0", borderBottom: s.line }}><span>{nombre}</span><span>{n}</span></div>)}
        </div>
        <div style={card}>{titulo("Comparación de los últimos 14 días")}
          {chart(serie.map((d, i) => <rect key={d.dia} x={x(i) - 9} y={y(d.n)} width="18" height={130 - y(d.n)} rx="2" fill="#171717" />))}
        </div>
      </div>
    </div>
  );
}
