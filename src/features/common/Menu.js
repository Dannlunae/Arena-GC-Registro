import { useEffect } from "react";

export default function Menu({ nav, tab, onTab, onClose }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,23,42,.4)", backdropFilter: "blur(3px)" }}>
      <nav onClick={(e) => e.stopPropagation()} style={{ width: 300, maxWidth: "85%", height: "100%", background: "#fff", padding: 16, overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 16 }}>
          <div><div style={{ fontSize: 11, fontWeight: 700, color: "#4f46e5", letterSpacing: 1 }}>NAVEGACIÓN</div><div style={{ fontWeight: 700, fontSize: 18 }}>Control de visitas</div></div>
          <button onClick={onClose} aria-label="Cerrar menú" style={{ border: "none", background: "#f3f4f6", borderRadius: 8, width: 32, height: 32, cursor: "pointer" }}>✕</button>
        </div>
        {nav.map(([id, titulo, detalle]) => (
          <button key={id} autoFocus={tab === id} aria-current={tab === id ? "page" : undefined} onClick={() => onTab(id)}
            style={{ display: "block", width: "100%", textAlign: "left", border: "none", borderRadius: 10, padding: "10px 14px", marginBottom: 6, cursor: "pointer", background: tab === id ? "#eef2ff" : "transparent", color: tab === id ? "#4338ca" : "#374151" }}>
            <div style={{ fontWeight: 600 }}>{titulo}</div><div style={{ fontSize: 12, opacity: 0.7 }}>{detalle}</div>
          </button>
        ))}
      </nav>
    </div>
  );
}
