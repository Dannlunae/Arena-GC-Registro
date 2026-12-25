// Las librerías se cargan solo al exportar, para no alargar el inicio de la app.
const bajar = (nombre, blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

export async function exportarExcel(nombre, columnas, filas) {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("Reporte");
  hoja.addRow(columnas).font = { bold: true };
  filas.forEach((f) => hoja.addRow(f));
  hoja.columns.forEach((c) => { c.width = 20; });
  bajar(`${nombre}.xlsx`, new Blob([await libro.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}

export async function exportarPdf(nombre, titulo, columnas, filas) {
  const [{ jsPDF }, { default: tabla }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const pdf = new jsPDF({ orientation: "landscape" });
  pdf.text(`Arena Gaming Center · ${titulo}`, 14, 14);
  tabla(pdf, { head: [columnas], body: filas.map((f) => f.map((v) => String(v ?? "").replace(/→/g, ">"))), startY: 20, styles: { fontSize: 7 }, headStyles: { fillColor: [23, 23, 23] } });
  pdf.save(`${nombre}.pdf`);
}

// Formato de usuarios GC: una hoja por día, con las columnas y anchos de la plantilla.
export const COLS_GC = ["N.º", "Fecha", "DNI", "Nombres y apellidos", "Hora de ingreso", "Hora de salida", "PC"];

export async function libroGC(dias) {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  const variosMeses = new Set(dias.map((d) => d.dia.slice(0, 7))).size > 1;
  dias.forEach(({ dia, filas }) => {
    const [a, m, d] = dia.split("-");
    const hoja = libro.addWorksheet(variosMeses ? `${d}-${m}-${a}` : d, { pageSetup: { orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [5.29, 12.43, 13.43, 29.86, 14.14, 15.14, 16.57].forEach((w, i) => { hoja.getColumn(i + 1).width = w; });
    hoja.addRow(COLS_GC).height = 27;
    filas.forEach((f) => hoja.addRow([f[0], new Date(Date.UTC(a, m - 1, d)), ...f.slice(2)]));
    hoja.eachRow((fila, n) => fila.eachCell({ includeEmpty: true }, (c) => {
      c.font = { name: "Aptos Narrow", size: 10, bold: n === 1 };
      c.alignment = { vertical: "middle", ...(n === 1 ? { horizontal: "center", wrapText: true } : {}) };
    }));
    hoja.getColumn(2).eachCell((c, n) => { if (n > 1) c.numFmt = "dd/mm/yyyy"; });
  });
  return libro;
}

export async function exportarGC(nombre, dias) {
  const libro = await libroGC(dias);
  bajar(`${nombre}.xlsx`, new Blob([await libro.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
}
