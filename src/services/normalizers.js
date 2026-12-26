// Funciones puras (sin Firebase ni React): se pueden probar solas.
export const REQUIRE_DNI = true; // true = DNI obligatorio al registrar un cliente
export const TZ = "America/Lima";

export const asArray = (v) => (Array.isArray(v) ? v : []);
export const clean = (s) => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim();
export const norm = (s) => clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); // «Ñandú» → «nandu»
export const keyOf = (s) => norm(s).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
export const nom = (c) => clean(`${c.nombres || ""} ${c.apellidos || ""}`);
export const porNombre = (a, b) => `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`, "es");

export const limaStamp = (d) => new Date(d).toLocaleString("sv-SE", { timeZone: TZ }); // 2026-11-17 15:23:30
export const dayKeyOf = (d) => limaStamp(d).slice(0, 10); // 2026-11-17

export const fechaPe = (dia) => dia.split("-").reverse().join("/");
export const horaPe = (ms) => (ms ? limaStamp(ms).slice(11) : "");

export async function sha256(str) {
  if (!str) return "";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const hashPin = (userId, pin) => sha256(`cyber:${userId}:${pin}`);

export const TIPOS_DOC = {
  DNI: ["DNI", /^\d{8}$/, "8 números"],
  CE: ["Carné de extranjería", /^[A-Z0-9]{8,12}$/, "8 a 12 caracteres"],
  Pasaporte: ["Pasaporte", /^[A-Z0-9]{6,12}$/, "6 a 12 letras o números"],
  SinDoc: ["Sin documento", /^$/, ""],
  Otro: ["Otro", /^[A-Z0-9]{5,15}$/, "5 a 15 letras o números"],
};
export const tipoDe = (c) => c.tipoDoc || (!c.dni || /^\d{8}$/.test(c.dni) ? "DNI" : "Otro");

export function normalizarCliente(f) {
  return {
    nombres: clean(f.nombres).slice(0, 80),
    apellidos: clean(f.apellidos).slice(0, 80),
    tipoDoc: tipoDe(f),
    dni: f.tipoDoc === "SinDoc" ? "" : String(f.dni || "").replace(/\s/g, "").toUpperCase(),
    apodo: clean(f.apodo).slice(0, 40),
    categoriaIds: asArray(f.categoriaIds).map(String),
    categoriaId: String(asArray(f.categoriaIds)[0] || ""),
  };
}

export function validarCliente(c) {
  if (!c.nombres || !c.apellidos) throw new Error("Escribe nombres y apellidos");
  if (c.tipoDoc !== "SinDoc" && (c.dni ? !(TIPOS_DOC[c.tipoDoc] || TIPOS_DOC.Otro)[1].test(c.dni) : REQUIRE_DNI)) throw new Error(`Revisa el número de ${(TIPOS_DOC[c.tipoDoc] || TIPOS_DOC.Otro)[0]}`);
  if (c.apodo && !keyOf(c.apodo)) throw new Error("Apodo no válido");
  if (c.apodo && keyOf(c.apodo) === keyOf(nom(c))) throw new Error("El apodo no puede ser igual al nombre");
}

// Devuelve el mensaje de conflicto (o null). No se repiten DNI, nombres completos ni apodos
// (sin importar mayúsculas, tildes o espacios); un apodo tampoco puede ser el nombre de otro cliente.
export function conflictoCliente(lista, c, selfId) {
  const kNom = keyOf(nom(c));
  const kApo = c.apodo ? keyOf(c.apodo) : "";
  for (const o of asArray(lista)) {
    if (o.id === selfId) continue;
    const oNom = keyOf(nom(o));
    const oApo = o.apodo ? keyOf(o.apodo) : "";
    if (c.dni && o.dni === c.dni) return `Ese DNI ya está registrado a nombre de ${nom(o)}`;
    if (kNom === oNom) return `Ese cliente ya existe (${nom(o)})`;
    if (kNom && kNom === oApo) return `Ese nombre ya es el apodo de ${nom(o)}`;
    if (kApo && kApo === oApo) return `El apodo «${c.apodo}» ya lo usa ${nom(o)}`;
    if (kApo && kApo === oNom) return `«${c.apodo}» es el nombre de otro cliente (${nom(o)}); elige otro apodo`;
  }
  return null;
}

export const normalizeCliente = (r) => ({
  tipoDoc: tipoDe(r),
  id: String(r.id), nombres: r.nombres || "", apellidos: r.apellidos || "", dni: r.dni || "",
  apodo: r.apodo || "", categoriaId: r.categoriaId || "", categoriaIds: Array.isArray(r.categoriaIds) ? r.categoriaIds : r.categoriaId ? [r.categoriaId] : [], foto: r.foto || "",
});
export const normalizeIngreso = (r) => ({
  ...r, dni: r.dni || "", apodo: r.apodo || "", comentario: r.comentario || "",
  n: Number(r.n) || 1, tipoDoc: r.tipoDoc || (r.dni ? tipoDe(r) : ""), apellidos: r.apellidos || "", salidaMs: r.salida && r.salida.toMillis ? r.salida.toMillis() : null, tsMs: r.ts && r.ts.toMillis ? r.ts.toMillis() : Date.now(),
});
// El ingreso guarda SOLO estos datos del cliente (ahorro de datos): no arrastra foto ni el resto.
export const copiaParaIngreso = (c) => ({ clienteId: c.id, dni: c.dni || "", nombres: c.nombres, apellidos: c.apellidos || "", tipoDoc: c.dni ? tipoDe(c) : "", apodo: c.apodo || "" });
