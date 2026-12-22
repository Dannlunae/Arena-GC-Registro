import { useState, useRef, Component } from "react";
import { useIsMobile, makeStyles } from "./theme";
import { useCyberData } from "./hooks/useCyberData";
import { ROLE_INFO, NEGOCIO } from "./constants";
import LoginScreen from "./features/login/LoginScreen";
import ClientesManager, { PhotoViewer } from "./features/clientes/ClientesManager";
import CategoriasManager from "./features/categorias/CategoriasManager";
import RegistrosPanel from "./features/registros/RegistrosPanel";
import Dashboard from "./features/dashboard/Dashboard";
import PcsPanel from "./features/pcs/PcsPanel";
import Aire from "./features/dashboard/Aire";
import Menu from "./features/common/Menu";
import { Reloj } from "./features/common/Marca";
import StaffManager from "./features/staff/StaffManager";

class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, info) { console.error("App crash:", error, info); }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ background: "#f0f2f5", color: "#111827", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "'Inter',system-ui,sans-serif" }}>
          <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: 24, maxWidth: 480, textAlign: "center" }}>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 12 }}>Ocurrió un error en la aplicación</div>
            <div style={{ background: "#fef2f2", padding: 12, borderRadius: 8, fontSize: 12, color: "#b91c1c", textAlign: "left", marginBottom: 16, whiteSpace: "pre-wrap" }}>{this.state.error?.message || "Error desconocido"}</div>
            <button onClick={() => this.setState({ hasError: false, error: null })} style={{ background: "#111827", color: "#fff", border: "none", borderRadius: 8, padding: "10px 24px", fontWeight: 600, cursor: "pointer" }}>Reintentar</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const loadUser = () => { try { return JSON.parse(sessionStorage.getItem("cyber_user") || "null"); } catch { return null; } };

function Main() {
  const isMobile = useIsMobile();
  const s = makeStyles(isMobile);
  const [user, setUser] = useState(loadUser);
  const [tab, setTab] = useState("dashboard");
  const [open, setOpen] = useState(false); // menú desplegable
  const [toast, setToast] = useState(null);
  const [nuevoPre, setNuevoPre] = useState(null);
  const [ver, setVer] = useState(null);
  const timer = useRef(null);
  const data = useCyberData(user);

  const showToast = (msg, bad) => {
    setToast({ msg, bad }); clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), bad ? 6000 : 2500);
  };
  const login = (u) => { sessionStorage.setItem("cyber_user", JSON.stringify(u)); setUser(u); setTab("dashboard"); };
  const salir = () => { sessionStorage.removeItem("cyber_user"); setUser(null); };

  if (!user) return <LoginScreen onLogin={login} s={s} isMobile={isMobile} />;

  const nav = [["dashboard", "Dashboard", "Resumen del día"], ["registros", "Ingresos", "Registro e historial de clientes"], ["clientes", "Clientes", "Datos de los clientes"], ["pcs", "PC", "Estado y mantenimiento de 33 equipos"], ["categorias", "Categorías", "Grupos de clientes"], ...(user.isAdmin ? [["personal", "Personal", "Usuarios y accesos"]] : [])];
  const actual = nav.find((n) => n[0] === tab) || nav[0];
  const props = { data, user, s, isMobile, showToast, onVer: setVer };

  return (
    <div style={s.app}>
      {open && <Menu nav={nav} tab={tab} onClose={() => setOpen(false)} onTab={(id) => { setTab(id); setOpen(false); }} />}
      <div style={{ ...s.content, paddingBottom: 90 }}>
        <div style={{ ...s.card, ...s.row }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={() => setOpen(true)} aria-label="Menú" style={{ ...s.btn("secondary"), fontSize: 18 }}>☰</button>
            <div><div style={{ fontWeight: 700 }}>Control de visitas</div><div style={s.muted}>{actual[2]}</div></div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Reloj pequeno />
            <span style={s.tag("#eef2ff", "#4338ca")}>{actual[1]}</span>
            <span style={s.muted}>{user.name}</span>
            <button onClick={salir} style={s.btn("secondary")}>Salir</button>
          </div>
        </div>
        {data.loadError && <div style={{ ...s.card, borderColor: "#fecaca", background: "#fef2f2", color: "#b91c1c" }}>No se pudieron leer los datos ({data.loadError.code || data.loadError.message}). Revisa tu conexión y las reglas de Firebase.</div>}
        {tab === "dashboard" && <Dashboard {...props} />}
        {tab === "pcs" && <PcsPanel {...props} />}
        {tab === "clientes" && <ClientesManager {...props} nuevoPre={nuevoPre} onNuevoConsumido={() => setNuevoPre(null)} />}
        {tab === "registros" && <RegistrosPanel {...props} onNuevo={(q) => { setNuevoPre(q); setTab("clientes"); }} />}
        {tab === "categorias" && <CategoriasManager {...props} />}
        {tab === "personal" && user.isAdmin && <StaffManager {...props} />}
      </div>
      <Aire data={data} user={user} s={s} showToast={showToast} />
      {ver && <PhotoViewer s={s} localId={data.localId} c={ver} onClose={() => setVer(null)} />}
      {toast && (
        <div style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: 20, zIndex: 3000, background: toast.bad ? "#fef2f2" : "#111827", color: toast.bad ? "#b91c1c" : "#ffffff", border: `1px solid ${toast.bad ? "#fecaca" : "#111827"}`, padding: "12px 18px", borderRadius: 10, fontWeight: 600, fontSize: 14, maxWidth: "92%", textAlign: "center", boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}>{toast.msg}</div>
      )}
    </div>
  );
}

export default function App() { return <ErrorBoundary><Main /></ErrorBoundary>; }
