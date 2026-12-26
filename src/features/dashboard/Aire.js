import { useState } from "react";
import { useAhora, duracion } from "../common/tiempo";
import Transicion from "../registros/Transicion";
import { arrastrable, SIN_SELECCION } from "./arrastre";
import { mover } from "./mover";

export default function Aire({ data, user, s, showToast }) {
  const ahora = useAhora();
  const [min, setMin] = useState(true); // cerrado al inicio para no tapar la pantalla
  const [sel, setSel] = useState(null);
  const aire = data.activos.filter((e) => e.pc === 0);
  const actual = sel && data.activos.find((e) => e.id === sel);
  return (
    <>
      <div data-destino="0"
        style={{ position: "fixed", right: 16, bottom: "calc(16px + env(safe-area-inset-bottom, 0px))", zIndex: 900, width: min ? "auto" : 260, maxWidth: "90vw", background: "#fff", border: "2px dashed #6366f1", borderRadius: 12, padding: 10, boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        <button onClick={() => setMin(!min)} aria-expanded={!min} style={{ display: "flex", justifyContent: "space-between", gap: 12, width: "100%", border: "none", background: "none", fontWeight: 700, cursor: "pointer" }}>
          <span>State ({aire.length})</span><span>{min ? "▲" : "▼"}</span>
        </button>
        {!min && (
          <div style={{ maxHeight: 180, overflowY: "auto", marginTop: 8 }}>
            {!aire.length && <div style={s.muted}>Arrastra aquí a un cliente para dejarlo sin PC.</div>}
            {aire.map((e) => (
              <button key={e.id} {...arrastrable(e.nombres, (pc) => mover(data, user, showToast, e.id, pc))} onClick={() => setSel(e.id)}
                style={{ ...s.btn("secondary"), ...SIN_SELECCION, display: "block", width: "100%", textAlign: "left", marginBottom: 4, cursor: "grab" }}>{e.nombres} · {duracion(e, ahora)}</button>
            ))}
          </div>
        )}
      </div>
      {actual && <Transicion e={actual} data={data} user={user} s={s} showToast={showToast} onClose={() => setSel(null)} />}
    </>
  );
}
