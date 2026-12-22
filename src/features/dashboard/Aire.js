import { useState } from "react";
import { useAhora, duracion } from "../common/tiempo";
import Transicion from "../registros/Transicion";
import { mover } from "./mover";

export default function Aire({ data, user, s, showToast }) {
  const ahora = useAhora();
  const [min, setMin] = useState(false);
  const [sel, setSel] = useState(null);
  const [encima, setEncima] = useState(false);
  const aire = data.activos.filter((e) => e.pc === 0);
  const actual = sel && data.activos.find((e) => e.id === sel);
  return (
    <>
      <div onDragOver={(ev) => { ev.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)}
        onDrop={(ev) => { ev.preventDefault(); setEncima(false); mover(data, user, showToast, ev.dataTransfer.getData("text/plain"), 0); }}
        style={{ position: "fixed", right: 16, bottom: 16, zIndex: 900, width: min ? "auto" : 260, maxWidth: "90vw", background: encima ? "#eef2ff" : "#fff", border: "2px dashed #6366f1", borderRadius: 12, padding: 10, boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        <button onClick={() => setMin(!min)} aria-expanded={!min} style={{ display: "flex", justifyContent: "space-between", gap: 12, width: "100%", border: "none", background: "none", fontWeight: 700, cursor: "pointer" }}>
          <span>En el aire ({aire.length})</span><span>{min ? "▲" : "▼"}</span>
        </button>
        {!min && (
          <div style={{ maxHeight: 180, overflowY: "auto", marginTop: 8 }}>
            {!aire.length && <div style={s.muted}>Arrastra aquí a un cliente para dejarlo sin PC.</div>}
            {aire.map((e) => (
              <button key={e.id} draggable onDragStart={(ev) => ev.dataTransfer.setData("text/plain", e.id)} onClick={() => setSel(e.id)}
                style={{ ...s.btn("secondary"), display: "block", width: "100%", textAlign: "left", marginBottom: 4, cursor: "grab" }}>{e.nombres} · {duracion(e, ahora)}</button>
            ))}
          </div>
        )}
      </div>
      {actual && <Transicion e={actual} data={data} user={user} s={s} showToast={showToast} onClose={() => setSel(null)} />}
    </>
  );
}
