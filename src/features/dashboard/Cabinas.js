import { useEffect, useRef, useState } from "react";
import { Modal } from "../common/Common";
import { usePcs, pcNombre, tecnico } from "../pcs/pcs";
import { useAhora, duracion } from "../common/tiempo";
import Transicion from "../registros/Transicion";
import IngresarPanel from "../ingresar/IngresarPanel";
import IngresoGrupo from "../ingresar/IngresoGrupo";
import { mover } from "./mover";

// Posición inicial en % (cuadrícula de 7 columnas) hasta que se arme el plano real.
const inicial = (id) => ({ id, x: ((id - 1) % 7) * 14.3, y: Math.floor((id - 1) / 7) * 20 });

export default function Cabinas({ data, user, s, showToast }) {
  const { pcs } = usePcs(data.fs);
  const ahora = useAhora();
  const [plano, setPlano] = useState([]);
  const [borrador, setBorrador] = useState(null); // distinto de null mientras se edita
  const [sel, setSel] = useState(null);
  const [libre, setLibre] = useState(0);
  const [grupo, setGrupo] = useState(false);
  const area = useRef(null);
  const arrastre = useRef(0);
  useEffect(() => data.fs.watchPlano(setPlano, () => showToast("No se pudo leer el plano", true)), [data.fs]);
  const actual = sel && data.activos.find((e) => e.id === sel);
  const pos = (id) => (borrador || plano).find((p) => p.id === id) || inicial(id);

  const arrastrarPc = (ev) => {
    if (!borrador || !arrastre.current) return;
    const r = area.current.getBoundingClientRect();
    const lim = (v, max) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;
    const id = arrastre.current;
    const nuevo = { id, x: lim(((ev.clientX - r.left) / r.width) * 100 - 6, 87), y: lim(((ev.clientY - r.top) / r.height) * 100 - 7, 86) };
    setBorrador((l) => [...l.filter((p) => p.id !== id), nuevo]);
  };
  const guardar = async () => {
    try { await data.fs.guardarPlano(borrador); setBorrador(null); showToast("Plano guardado"); }
    catch (e) { showToast("No se pudo guardar el plano", true); }
  };

  return (
    <div style={s.card}>
      <div style={s.row}>
        <div><b>Plano del local</b><div style={s.muted}>{borrador ? "Arrastra cada PC a su lugar real." : "Arrastra un cliente a otra PC o al panel «State»."}</div></div>
        {!borrador && <button style={s.btn()} onClick={() => setGrupo(true)}>+ Ingreso múltiple</button>}
        {user.isAdmin && (borrador
          ? <div style={{ display: "flex", gap: 6 }}><button style={s.btn("secondary")} onClick={() => setBorrador(null)}>Cancelar</button><button style={s.btn()} onClick={guardar}>Guardar plano</button></div>
          : <button style={s.btn("secondary")} onClick={() => setBorrador((pcs || []).map((p) => pos(p.id)))}>Editar plano</button>)}
      </div>
      <div style={{ overflowX: "auto", marginTop: 10 }}>
        <div ref={area} onPointerMove={arrastrarPc} onPointerUp={() => { arrastre.current = 0; }} onPointerLeave={() => { arrastre.current = 0; }}
          style={{ position: "relative", minWidth: 720, height: 480, border: "2px solid #cbd5e1", borderRadius: 8, background: "#f8fafc", touchAction: borrador ? "none" : "auto" }}>
          {(pcs || []).map((p) => {
            const e = data.activos.find((x) => x.pc === p.id);
            const [bg, fg, txt] = e ? ["#eef2ff", "#4338ca", e.nombres] : !p.habilitada ? ["#f1f5f9", "#94a3b8", "Inhabilitada"] : tecnico(p) === "Óptimo" ? ["#ecfdf5", "#047857", "Libre"] : ["#fef2f2", "#b91c1c", tecnico(p)];
            const { x, y } = pos(p.id);
            return (
              <div key={p.id} role="button" tabIndex={0} draggable={!borrador && !!e}
                onPointerDown={(ev) => { if (borrador) { ev.preventDefault(); arrastre.current = p.id; } }}
                onDragStart={(ev) => ev.dataTransfer.setData("text/plain", e.id)}
                onDragOver={(ev) => p.habilitada && ev.preventDefault()}
                onDrop={(ev) => { ev.preventDefault(); if (p.habilitada && !borrador) mover(data, user, showToast, ev.dataTransfer.getData("text/plain"), p.id); }}
                onClick={() => { if (borrador) return; if (e) setSel(e.id); else if (p.habilitada) setLibre(p.id); }}
                style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: "12.8%", height: "13.5%", border: `1px solid ${fg}66`, background: bg, color: fg, borderRadius: 8, padding: 4, textAlign: "center", overflow: "hidden", cursor: borrador ? "move" : "pointer", userSelect: "none", fontSize: 11 }}>
                <b>{pcNombre(p.id)}</b><div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{txt}</div>{e && <div>{duracion(e, ahora)}</div>}
              </div>
            );
          })}
        </div>
      </div>
      {grupo && <IngresoGrupo data={data} user={user} s={s} showToast={showToast} onClose={() => setGrupo(false)} />}
      {actual && <Transicion e={actual} data={data} user={user} s={s} showToast={showToast} onClose={() => setSel(null)} />}
      {libre > 0 && <Modal s={s} title="Registrar ingreso" onClose={() => setLibre(0)}><IngresarPanel data={data} user={user} s={s} showToast={showToast} pcInicial={libre} onClose={() => setLibre(0)} /></Modal>}
    </div>
  );
}
