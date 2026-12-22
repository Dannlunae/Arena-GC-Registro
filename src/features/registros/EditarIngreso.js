import { useState } from "react";
import { Modal } from "../common/Common";
import { PCS, pcNombre } from "../pcs/pcs";
import { porNombre, norm, limaStamp, normalizarCliente, validarCliente } from "../../services/normalizers";
import ClienteForm from "../clientes/ClienteForm";

const VACIO = { nombres: "", apellidos: "", dni: "", tipoDoc: "DNI", apodo: "", categoriaId: "" };

export default function EditarIngreso({ e, data, user, s, showToast, onSaved, onClose }) {
  const [pc, setPc] = useState(e.pc ?? "");
  const original = limaStamp(e.tsMs).slice(0, 16).replace(" ", "T");
  const [hora, setHora] = useState(original);
  const [cm, setCm] = useState(e.comentario);
  const [q, setQ] = useState("");
  const [cliente, setCliente] = useState(null);
  const [nuevo, setNuevo] = useState(null);
  const [busy, setBusy] = useState(false);
  const k = norm(q);
  const lista = k ? data.clientes.filter((c) => norm(`${c.nombres} ${c.apellidos} ${c.apodo} ${c.dni}`).includes(k)).sort(porNombre).slice(0, 8) : [];
  const ocupada = (n) => data.activos.some((x) => x.pc === n && x.id !== e.id);

  const guardar = async () => {
    setBusy(true);
    try {
      let elegido = cliente;
      if (nuevo) {
        const c = normalizarCliente(nuevo); validarCliente(c);
        elegido = { ...c, id: await data.fs.crearCliente(c) };
        setNuevo(null); setCliente(elegido); // si falla lo siguiente, no se crea dos veces
      }
      onSaved(await data.fs.editarIngreso(e.id, { pc: pc === "" ? undefined : Number(pc), comentario: cm, cliente: elegido, user, ingresoMs: hora && hora !== original ? new Date(`${hora}:00-05:00`).getTime() : undefined }));
      showToast("Ingreso actualizado"); onClose();
    } catch (err) { showToast(err.message || "No se pudo guardar", true); setBusy(false); }
  };

  return (
    <Modal s={s} title={`Modificar ingreso · ${e.nombres}`} onClose={onClose}>
      <div style={{ display: "grid", gap: 10 }}>
        {e.clienteId === "anonimo" && (nuevo ? (
          <>
            <ClienteForm form={nuevo} setForm={setNuevo} categorias={data.categorias} s={s} />
            <button style={s.btn("secondary")} onClick={() => setNuevo(null)}>Volver a buscar</button>
          </>
        ) : (
          <>
            <input style={s.input} placeholder="Escribe el nombre o documento del cliente" value={q} onChange={(ev) => { setQ(ev.target.value); setCliente(null); }} />
            {!cliente && lista.map((c) => <button key={c.id} style={{ ...s.btn("secondary"), textAlign: "left" }} onClick={() => { setCliente(c); setQ(`${c.nombres} ${c.apellidos}`); }}>{c.nombres} {c.apellidos} · {c.tipoDoc} {c.dni}</button>)}
            <button style={s.btn("secondary")} onClick={() => setNuevo({ ...VACIO, nombres: q })}>+ Es un cliente nuevo</button>
          </>
        ))}
        <label style={{ fontSize: 12, fontWeight: 600 }}>Fecha y hora de ingreso (Perú)
          <input type="datetime-local" style={{ ...s.input, marginTop: 4 }} value={hora} onChange={(ev) => setHora(ev.target.value)} />
        </label>
        <select style={s.input} value={pc} onChange={(ev) => setPc(ev.target.value)}>
          <option value="" disabled>Elige una PC</option>
          {!e.salidaMs && <option value={0}>State</option>}
          {PCS.filter((n) => e.salidaMs || !ocupada(n)).map((n) => <option key={n} value={n}>{pcNombre(n)}</option>)}
        </select>
        <textarea style={s.input} placeholder="Comentario" maxLength={500} value={cm} onChange={(ev) => setCm(ev.target.value)} />
      </div>
      <div style={{ ...s.row, justifyContent: "flex-end", marginTop: 12 }}>
        <button style={s.btn("secondary")} onClick={onClose}>Cancelar</button>
        <button style={s.btn()} disabled={busy} onClick={guardar}>Guardar</button>
      </div>
    </Modal>
  );
}
