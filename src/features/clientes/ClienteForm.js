import { TIPOS_DOC } from "../../services/normalizers";

export default function ClienteForm({ form, setForm, categorias, s }) {
  const tipo = form.tipoDoc || "DNI";
  const [regla, ayuda] = TIPOS_DOC[tipo].slice(1);
  const campo = (k, etiqueta, max, extra) => (
    <label style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>{etiqueta}
      <input style={{ ...s.input, marginTop: 4, padding: "11px 12px" }} maxLength={max} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} {...extra} />
    </label>
  );
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 600 }}>Tipo de documento
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, background: "#f3f4f6", borderRadius: 10, padding: 4, marginTop: 4 }}>
          {Object.entries(TIPOS_DOC).map(([k, [nombre]]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setForm((f) => ({ ...f, tipoDoc: k }))}
              style={{ flex: "1 1 80px", border: "none", borderRadius: 7, padding: "8px 6px", cursor: "pointer", background: tipo === k ? "#fff" : "transparent", boxShadow: tipo === k ? "0 1px 3px rgba(0,0,0,.15)" : "none", fontWeight: tipo === k ? 700 : 500 }}>{nombre}</button>
          ))}
        </div>
      </div>
      {tipo === "SinDoc" ? <div style={s.muted}>Se registrará solo con nombres y apellidos. Podrás añadir el documento después.</div> : <div>{campo("dni", `Número de ${TIPOS_DOC[tipo][0]} *`, 15, { inputMode: tipo === "DNI" ? "numeric" : "text", autoFocus: true })}
        <div style={{ ...s.muted, color: form.dni && !regla.test(form.dni.toUpperCase()) ? "#b91c1c" : "#6b7280" }}>{ayuda}</div>
      </div>}
      {campo("nombres", "Nombres *", 80)}
      {campo("apellidos", "Apellidos *", 80)}
      {campo("apodo", "Apodo (opcional)", 40)}
      <div style={{ fontSize: 12, fontWeight: 600 }}>Categorías (puedes elegir varias)
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
          {categorias.map((k) => {
            const ids = form.categoriaIds || [], on = ids.includes(k.id);
            return <button key={k.id} type="button" aria-pressed={on} style={{ ...s.btn(on ? "primary" : "secondary"), borderRadius: 999, padding: "6px 12px" }} onClick={() => setForm((f) => ({ ...f, categoriaIds: on ? ids.filter((x) => x !== k.id) : [...ids, k.id] }))}>{on ? "✓ " : ""}{k.nombre}</button>;
          })}
          {!categorias.length && <span style={s.muted}>Crea categorías en el menú Categorías.</span>}
        </div>
      </div>
    </div>
  );
}
