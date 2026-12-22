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
