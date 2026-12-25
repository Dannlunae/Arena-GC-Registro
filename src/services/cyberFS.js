import {
  doc, collection, getDoc, getDocs, updateDoc, runTransaction, serverTimestamp, Timestamp, increment,
  query, where, orderBy, limit, onSnapshot,
} from "firebase/firestore";
import { db, authReady } from "../firebase";
import { asArray, conflictoCliente, limaStamp, dayKeyOf, copiaParaIngreso, normalizeCliente, normalizeIngreso } from "./normalizers";

const newId = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const MAX_CLIENTES = 5000; // la lista vive en un solo documento (límite de Firestore: 1 MB)

// Lee una lista guardada en un documento, la cambia y la guarda, todo dentro de una transacción
// (así dos personas que guardan a la vez no se pisan y las reglas de unicidad no se pueden saltar).
async function mutateList(ref, fn) {
  await authReady;
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const next = fn(snap.exists() ? asArray(snap.data().list) : []);
    tx.set(ref, { list: next, ts: new Date().toISOString() });
    return next;
  });
}

function listen(ref, onData, onError) {
  let un = () => {}, dead = false;
  authReady.then(() => { if (!dead) un = onSnapshot(ref, onData, onError); });
  return () => { dead = true; un(); };
}

// ─── MOTOR MULTI-LOCAL (mismo patrón que FS(localId) del ERP) ───
export const FS = (localId) => {
  const root = `cyber_${localId}`;
  const ref = (name) => doc(db, root, name);
  const ingresosCol = () => collection(db, `${root}_ingresos`);
  const diasCol = () => collection(db, `${root}_ingresos_dias`);
  const diaRef = (k) => doc(db, `${root}_ingresos_dias`, k);
  const toIng = (d) => normalizeIngreso({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) });
  const ordenar = (l) => l.sort((a, b) => b.tsMs - a.tsMs);

  const ingresoRef = (id) => doc(db, `${root}_ingresos`, id);
  const paso = (de, a, user) => {
    const hora = new Date().toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const nombre = (n) => (n ? `PC ${n}` : "State");
    return `${nombre(de)} → ${nombre(a)} · ${hora} · ${user.name}`;
  };
  // Lee quién ocupa la PC y si el cliente ya está dentro. Devuelve las escrituras pendientes.
  const revisar = async (tx, { pc, clienteId, id, desplazadoId }) => {
    const ocu = ref("ocupacion");
    const o = (await tx.get(ocu)).data() || {};
    const leer = async (x) => (x && x !== id ? (await tx.get(ingresoRef(x))).data() : null);
    const enPc = pc ? o.pcs?.[pc] : null;
    const otro = await leer(enPc);
    if (otro && !otro.salida && otro.pc === pc && enPc !== desplazadoId) throw new Error(`La PC ${pc} acaba de ser ocupada por ${otro.nombres}`);
    if (clienteId && clienteId !== "anonimo") {
      const previo = await leer(o.clientes?.[clienteId]);
      if (previo && !previo.salida) throw new Error("Ese cliente ya tiene un ingreso sin salida");
    }
    const movido = await leer(desplazadoId);
    return (user) => {
      if (movido && !movido.salida && movido.pc === pc) tx.update(ingresoRef(desplazadoId), { pc: 0, cambios: [...(movido.cambios || []), paso(pc, 0, user)] });
      const nuevo = {};
      if (pc) nuevo.pcs = { [pc]: id };
      if (clienteId && clienteId !== "anonimo") nuevo.clientes = { [clienteId]: id };
      tx.set(ocu, nuevo, { merge: true });
    };
  };

  return {
    _localId: localId,

    // null = el documento no existe (primera vez) · undefined = error de red/permisos
    async getStaff() {
      try { await authReady; const s = await getDoc(ref("staff")); return s.exists() ? asArray(s.data().users) : null; }
      catch (e) { console.error(e); return undefined; }
    },
    async mutateStaff(fn) {
      await authReady;
      return runTransaction(db, async (tx) => {
        const snap = await tx.get(ref("staff"));
        const next = fn(snap.exists() ? asArray(snap.data().users) : null);
        tx.set(ref("staff"), { users: next, ts: new Date().toISOString() });
        return next;
      });
    },
    seedStaff(defaults) { return this.mutateStaff((cur) => (cur && cur.length ? cur : defaults)); },

    watchClientes: (cb, err) => listen(ref("clientes"), (s) => cb(s.exists() ? asArray(s.data().list).map(normalizeCliente) : []), err),
    watchCategorias: (cb, err) => listen(ref("categorias"), (s) => cb(s.exists() ? asArray(s.data().list) : []), err),

    async crearCliente(c) {
      const id = newId("c");
      await mutateList(ref("clientes"), (list) => {
        const m = conflictoCliente(list, c, null);
        if (m) throw new Error(m);
        if (list.length >= MAX_CLIENTES) throw new Error("Se alcanzó el máximo de clientes");
        return [...list, { ...c, id, foto: "", creado: new Date().toISOString() }];
      });
      return id;
    },
    editarCliente: (id, c) => mutateList(ref("clientes"), (list) => {
      if (!list.some((x) => x.id === id)) throw new Error("El cliente ya no existe");
      const m = conflictoCliente(list, c, id);
      if (m) throw new Error(m);
      return list.map((x) => (x.id === id ? { ...x, ...c } : x));
    }),
    setFoto: (id, tipo) => mutateList(ref("clientes"), (list) => list.map((x) => (x.id === id ? { ...x, foto: tipo } : x))),
    eliminarCliente: (id) => mutateList(ref("clientes"), (list) => list.filter((x) => x.id !== id)), // sus ingresos pasados se conservan

    agregarCategoria: (nombre) => mutateList(ref("categorias"), (list) => {
      if (list.some((k) => k.nombre.toLowerCase() === nombre.toLowerCase())) throw new Error("Esa categoría ya existe");
      return [...list, { id: newId("k"), nombre }];
    }),
    eliminarCategoria: (id) => mutateList(ref("categorias"), (list) => list.filter((k) => k.id !== id)),

    // El ingreso guarda solo dni, nombres y apodo + hora del servidor. El contador del día
    // («n.º 2 del día») vive en el resumen del día, no en el cliente.
    async registrarIngreso(cliente, comentario, user, pc, desplazadoId) {
      if (!pc) throw new Error("Elige una PC");
      await authReady;
      const dia = dayKeyOf(Date.now());
      const iref = doc(ingresosCol()), dref = diaRef(dia);
      return runTransaction(db, async (tx) => {
        const ds = await tx.get(dref);
        const libre = await revisar(tx, { pc, clienteId: cliente.id, id: iref.id, desplazadoId });
        const n = cliente.id === "anonimo" ? 1 : ((ds.exists() && ds.data().porCliente && ds.data().porCliente[cliente.id]) || 0) + 1;
        libre(user);
        tx.set(iref, { ...copiaParaIngreso(cliente), pc, comentario: String(comentario || "").trim().slice(0, 500),
          ts: serverTimestamp(), dia, n, usuario: user.name, userId: user.userId });
        tx.set(dref, { dia, total: increment(1), porCliente: { [cliente.id]: increment(1) } }, { merge: true });
        return { n };
      });
    },
    // Todo o nada: la misma transacción da a todos la misma hora del servidor.
    async registrarGrupo(items, user) {
      await authReady;
      const dia = dayKeyOf(Date.now()), dref = diaRef(dia);
      const refs = items.map(() => doc(ingresosCol()));
      return runTransaction(db, async (tx) => {
        const previos = (await tx.get(dref)).data()?.porCliente || {};
        const pendientes = [];
        for (let i = 0; i < items.length; i++) pendientes.push(await revisar(tx, { pc: items[i].pc, clienteId: items[i].cliente.id, id: refs[i].id }));
        const porCliente = {};
        items.forEach(({ cliente, pc, comentario }, i) => {
          porCliente[cliente.id] = (porCliente[cliente.id] || 0) + 1;
          pendientes[i](user);
          tx.set(refs[i], { ...copiaParaIngreso(cliente), pc, comentario: String(comentario || "").trim().slice(0, 500),
            ts: serverTimestamp(), dia, n: cliente.id === "anonimo" ? 1 : (previos[cliente.id] || 0) + 1, usuario: user.name, userId: user.userId });
        });
        Object.keys(porCliente).forEach((k) => { porCliente[k] = increment(porCliente[k]); });
        tx.set(dref, { dia, total: increment(items.length), porCliente }, { merge: true });
      });
    },
    async transicion(id, pc, user, desplazadoId) {
      await authReady;
      const iref = ingresoRef(id);
      return runTransaction(db, async (tx) => {
        const a = (await tx.get(iref)).data();
        if (a.salida) throw new Error("Ese cliente ya salió");
        const libre = await revisar(tx, { pc, id, desplazadoId });
        const cambios = { pc, cambios: [...(a.cambios || []), paso(a.pc, pc, user)] };
        libre(user);
        tx.update(iref, cambios);
        return cambios;
      });
    },
    async editarIngreso(id, { pc, comentario, cliente, user, ingresoMs }) {
      await authReady;
      const iref = ingresoRef(id);
      return runTransaction(db, async (tx) => {
        const a = (await tx.get(iref)).data();
        const cambios = { comentario: String(comentario || "").trim().slice(0, 500) };
        const cambiaPc = pc !== undefined && pc !== a.pc;
        if (cliente && a.clienteId !== "anonimo") throw new Error("Este ingreso ya fue completado");
        const nuevoDia = ingresoMs ? dayKeyOf(ingresoMs) : a.dia;
        if (ingresoMs && ingresoMs > Date.now()) throw new Error("La hora de ingreso no puede ser futura");
        if (ingresoMs && a.salida && ingresoMs > a.salida.toMillis()) throw new Error("El ingreso no puede ser posterior a la salida");
        const dref = diaRef(nuevoDia), ds = cliente ? await tx.get(dref) : null;
        const libre = a.salida ? null : await revisar(tx, { pc: cambiaPc ? pc : 0, clienteId: cliente?.id, id });
        if (cambiaPc) Object.assign(cambios, { pc, cambios: [...(a.cambios || []), paso(a.pc, pc, user)] });
        if (cliente) Object.assign(cambios, copiaParaIngreso(cliente), { n: ((ds.exists() && ds.data().porCliente?.[cliente.id]) || 0) + 1 });
        if (libre) libre(user);
        if (ingresoMs) {
          const antes = limaStamp(a.ts.toMillis()).slice(0, 16), despues = limaStamp(ingresoMs).slice(0, 16);
          Object.assign(cambios, { ts: Timestamp.fromMillis(ingresoMs), dia: nuevoDia, ajustes: [...(a.ajustes || []), `Ingreso ${antes} → ${despues} · ${user.name}`] });
        }
        const quien = cliente ? cliente.id : a.clienteId;
        if (nuevoDia !== a.dia) {
          tx.set(diaRef(a.dia), { dia: a.dia, total: increment(-1), porCliente: { [a.clienteId]: increment(-1) } }, { merge: true });
          tx.set(dref, { dia: nuevoDia, total: increment(1), porCliente: { [quien]: increment(1) } }, { merge: true });
        } else if (quien !== a.clienteId) {
          tx.set(dref, { porCliente: { [a.clienteId]: increment(-1), [quien]: increment(1) } }, { merge: true });
        }
        tx.update(iref, cambios);
        return ingresoMs ? { ...cambios, tsMs: ingresoMs } : cambios;
      });
    },
    async marcarSalida(id, user) {
      await authReady;
      await updateDoc(doc(db, `${root}_ingresos`, id), { salida: serverTimestamp(), salidaPor: user.name });
    },
    watchPlano: (cb, err) => listen(ref("plano"), (s) => cb(s.exists() ? asArray(s.data().list) : []), err),
    guardarPlano: (list) => mutateList(ref("plano"), () => list),
    watchPcs: (cb, err) => listen(ref("pcs"), (s) => cb(s.exists() ? asArray(s.data().list) : []), err),
    guardarPc: (p) => mutateList(ref("pcs"), (l) => [...l.filter((x) => x.id !== p.id), p]),

    watchDia: (dia, cb, err) => listen(query(ingresosCol(), where("dia", "==", dia)), (s) => cb(ordenar(s.docs.map(toIng))), err),
    watchDiaResumen: (dia, cb, err) => listen(diaRef(dia), (s) => cb(s.exists() ? s.data() : null), err),
    async getDia(dia) { await authReady; return ordenar((await getDocs(query(ingresosCol(), where("dia", "==", dia)))).docs.map(toIng)); },
    async getRango(desde, hasta) { await authReady; return ordenar((await getDocs(query(ingresosCol(), where("dia", ">=", desde), where("dia", "<=", hasta)))).docs.map(toIng)); },
    async getPorDni(dni) { await authReady; return ordenar((await getDocs(query(ingresosCol(), where("dni", "==", dni), limit(500)))).docs.map(toIng)); },
    async getDias() { await authReady; return (await getDocs(query(diasCol(), orderBy("dia", "desc"), limit(31)))).docs.map((d) => ({ dia: d.id, total: d.data().total || 0 })); },
  };
};
