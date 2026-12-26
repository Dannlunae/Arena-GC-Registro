// Arrastrar con mouse o dedo: mantener presionado (o mover el mouse), llevar y soltar.
let activo = false;
if (typeof window !== "undefined") window.addEventListener("touchmove", (e) => { if (activo) e.preventDefault(); }, { passive: false });

export function arrastrable(texto, soltar) {
  return {
    onContextMenu: (e) => e.preventDefault(),
    onClickCapture: (e) => { if (e.currentTarget.dataset.arrastrado) { delete e.currentTarget.dataset.arrastrado; e.stopPropagation(); e.preventDefault(); } },
    onPointerDown: (e) => {
      if (e.button > 0) return;
      const origen = e.currentTarget, x0 = e.clientX, y0 = e.clientY, tactil = e.pointerType === "touch";
      delete origen.dataset.arrastrado;
      let copia = null, destino = null, espera = null;
      const marcar = (el) => { if (destino) destino.style.outline = ""; destino = el; if (el) el.style.outline = "3px solid #4f46e5"; };
      const ubicar = (x, y) => {
        copia.style.left = `${x}px`; copia.style.top = `${y}px`;
        const el = document.elementFromPoint(x, y);
        marcar(el && el.closest("[data-destino]"));
      };
      const levantar = (x, y) => {
        activo = true; origen.dataset.arrastrado = "1";
        copia = document.createElement("div");
        copia.textContent = texto;
        copia.style.cssText = "position:fixed;z-index:3000;pointer-events:none;transform:translate(-50%,-130%);background:#4f46e5;color:#fff;padding:8px 14px;border-radius:999px;font-weight:700;font-size:13px;box-shadow:0 8px 20px rgba(0,0,0,.3)";
        document.body.appendChild(copia);
        if (tactil && navigator.vibrate) navigator.vibrate(30);
        ubicar(x, y);
      };
      const mover = (ev) => {
        const lejos = Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8;
        if (copia) return ubicar(ev.clientX, ev.clientY);
        if (tactil) { if (lejos) terminar(); } // el usuario está desplazando la pantalla
        else if (lejos) levantar(ev.clientX, ev.clientY);
      };
      const terminar = (ev) => {
        clearTimeout(espera);
        window.removeEventListener("pointermove", mover);
        window.removeEventListener("pointerup", terminar);
        window.removeEventListener("pointercancel", terminar);
        const el = destino;
        marcar(null);
        if (copia) { copia.remove(); copia = null; }
        activo = false;
        if (el && ev && ev.type === "pointerup") soltar(Number(el.dataset.destino));
      };
      window.addEventListener("pointermove", mover);
      window.addEventListener("pointerup", terminar);
      window.addEventListener("pointercancel", terminar);
      espera = setTimeout(() => { if (!copia) levantar(x0, y0); }, 300); // mantener presionado, con mouse o dedo
    },
  };
}
export const SIN_SELECCION = { userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" };
