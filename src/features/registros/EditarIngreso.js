import { useState } from "react";
import { Modal } from "../common/Common";
import { PCS, pcNombre } from "../pcs/pcs";
import { porNombre } from "../../services/normalizers";

export default function EditarIngreso({ e, data, s, showToast, onSaved, onClose }) {
  const [pc, setPc] = useState(e.pc ?? "");
  const [cm, setCm] = useState(e.comentario);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const guardar = async () => {
    setBusy(true);
    try {
      const cambios = await data.fs.editarIngreso(e.id, { pc: Number(pc), comentario: cm, cliente: data.clientes.find((c) => c.id === id) });
      onSaved(cambios); showToast("Ingreso actualizado"); onClose();
    } catch (err) { showToast(err.message || "No se pudo guardar", true); setBusy(false); }
  };
  return (
    <Modal s={s} title={`Modificar ingreso · ${e.nombres}`} onClose={onClose}>
      <div style={{ display: "grid", gap: 8 }}>
        {e.clienteId === "anonimo" && (
          <select style={s.input} value={id} onChange={(ev) => setId(ev.target.value)}>
            <option value="">Sigue anónimo</option>
            {[...data.clientes].sort(porNombre).map((c) => <option key={c.id} value={c.id}>{c.nombres} {c.apellidos} {c.dni}</option>)}
          </select>
        )}
        <select style={s.input} value={pc} onChange={(ev) => setPc(ev.target.value)}>
          <option value="" disabled>Elige una PC</option>
          {e.pc === 0 && <option value={0}>En el aire</option>}
          {PCS.filter((n) => !data.activos.some((x) => x.pc === n && x.id !== e.id)).map((n) => <option key={n} value={n}>{pcNombre(n)}</option>)}
        </select>
        <textarea style={s.input} placeholder="Comentario" maxLength={500} value={cm} onChange={(ev) => setCm(ev.target.value)} />
      </div>
      <div style={{ ...s.row, justifyContent: "flex-end", marginTop: 12 }}>
        <button style={s.btn("secondary")} onClick={onClose}>Cancelar</button>
        <button style={s.btn()} disabled={busy || pc === ""} onClick={guardar}>Guardar</button>
      </div>
    </Modal>
  );
}
