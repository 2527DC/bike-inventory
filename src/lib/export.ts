"use client";

export interface ExportColumn {
  header: string;
  key: string;
  align?: "left" | "center" | "right";
  format?: (value: unknown, row: Record<string, unknown>) => string;
}

export interface ExportSummaryCard {
  label: string;
  value: string;
  tone?: "default" | "danger" | "success";
}

export interface ExportPDFOptions {
  subtitle?: string;
  summaryCards?: ExportSummaryCard[];
}

function sanitizePdfText(text: string): string {
  return text.replace(/₹/g, "Rs. ").replace(/•/g, "|").replace(/[—–]/g, "-");
}

function isRightAlignedColumn(col: ExportColumn): boolean {
  if (col.align) return col.align === "right";
  return /debit|credit|balance|amount|total|price|mrp|cost|paid|due|qty|count|discount|value|rate/i.test(
    `${col.header} ${col.key}`
  );
}

function resolveValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce((o: unknown, k) => {
    if (o && typeof o === "object") return (o as Record<string, unknown>)[k];
    return undefined;
  }, obj);
}

export async function exportToExcel(
  data: Record<string, unknown>[],
  columns: ExportColumn[],
  filename: string
) {
  const XLSX = await import("xlsx");
  const rows = data.map((item) => {
    const row: Record<string, unknown> = {};
    for (const col of columns) {
      const val = resolveValue(item, col.key);
      row[col.header] = col.format ? col.format(val, item) : (val ?? "");
    }
    return row;
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function exportToPDF(
  title: string,
  data: Record<string, unknown>[],
  columns: ExportColumn[],
  filename: string,
  options?: ExportPDFOptions
) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({
    orientation: columns.length > 5 ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // 1. Top Masthead Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 22, "F");
  doc.setFillColor(79, 70, 229); // indigo-600 accent line
  doc.rect(0, 22, pageWidth, 1.2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("BHARATH CYCLE HUB", margin, 10.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(
    "Yelahanka New Town, Bangalore - 560064  |  BCH & BCC Operations",
    margin,
    16.5
  );

  const generatedStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("OFFICIAL STATEMENT", pageWidth - margin, 10.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generated: ${generatedStr}  |  ${data.length} rows`,
    pageWidth - margin,
    16.5,
    { align: "right" }
  );

  // 2. Document Title & Subtitle Block
  let cursorY = 31;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(sanitizePdfText(title), margin, cursorY);

  if (options?.subtitle) {
    cursorY += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(sanitizePdfText(options.subtitle), margin, cursorY);
  }

  // 3. KPI Summary Strip (if provided)
  if (options?.summaryCards && options.summaryCards.length > 0) {
    cursorY += 5;
    const cards = options.summaryCards;
    const gap = 3.5;
    const cardWidth = (contentWidth - gap * (cards.length - 1)) / cards.length;
    const cardHeight = 16;

    cards.forEach((card, idx) => {
      const x = margin + idx * (cardWidth + gap);
      if (card.tone === "danger") {
        doc.setFillColor(254, 242, 242); // red-50
        doc.setDrawColor(254, 202, 202); // red-200
      } else if (card.tone === "success") {
        doc.setFillColor(240, 253, 244); // green-50
        doc.setDrawColor(187, 247, 208); // green-200
      } else {
        doc.setFillColor(248, 250, 252); // slate-50
        doc.setDrawColor(226, 232, 240); // slate-200
      }
      doc.setLineWidth(0.3);
      doc.roundedRect(x, cursorY, cardWidth, cardHeight, 2, 2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(sanitizePdfText(card.label.toUpperCase()), x + 3.5, cursorY + 5.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      if (card.tone === "danger") {
        doc.setTextColor(185, 28, 28); // red-700
      } else if (card.tone === "success") {
        doc.setTextColor(21, 128, 61); // green-700
      } else {
        doc.setTextColor(15, 23, 42); // slate-900
      }
      doc.text(sanitizePdfText(card.value), x + 3.5, cursorY + 12.5);
    });

    cursorY += cardHeight + 6;
  } else {
    cursorY += 6;
  }

  // 4. Table Data & Column Alignment
  const headers = columns.map((c) => sanitizePdfText(c.header));
  const rows = data.map((item) =>
    columns.map((col) => {
      const val = resolveValue(item, col.key);
      const formatted = col.format ? col.format(val, item) : String(val ?? "");
      return sanitizePdfText(formatted);
    })
  );

  const columnStyles: Record<number, { halign?: "left" | "center" | "right"; fontStyle?: "normal" | "bold" }> = {};
  columns.forEach((col, index) => {
    if (isRightAlignedColumn(col)) {
      columnStyles[index] = { halign: "right" };
    } else if (col.align === "center") {
      columnStyles[index] = { halign: "center" };
    }
    if (/balance/i.test(col.key)) {
      columnStyles[index] = { ...columnStyles[index], fontStyle: "bold" };
    }
  });

  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: cursorY,
    margin: { left: margin, right: margin, bottom: 16 },
    styles: {
      fontSize: 8.5,
      cellPadding: { top: 3, right: 3.5, bottom: 3, left: 3.5 },
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
      cellPadding: { top: 3.2, right: 3.5, bottom: 3.2, left: 3.5 },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles,
    didParseCell: (hookData) => {
      const col = columns[hookData.column.index];
      if (!col) return;
      if (hookData.section === "head" && isRightAlignedColumn(col)) {
        hookData.cell.styles.halign = "right";
      }
      if (hookData.section === "body") {
        const rawRow = data[hookData.row.index];
        const rowType = String(rawRow?.type ?? "");
        if (rowType === "OPENING" || rowType === "CLOSING") {
          hookData.cell.styles.fillColor = [241, 245, 249]; // slate-100
          hookData.cell.styles.fontStyle = "bold";
          hookData.cell.styles.textColor = [15, 23, 42];
        } else if (col.key === "debit" && hookData.cell.raw) {
          hookData.cell.styles.textColor = [185, 28, 28]; // red-700
          hookData.cell.styles.fontStyle = "bold";
        } else if (col.key === "credit" && hookData.cell.raw) {
          hookData.cell.styles.textColor = [21, 128, 61]; // green-700
          hookData.cell.styles.fontStyle = "bold";
        }
      }
    },
  });

  // 5. Page Footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(
      "Bharath Cycle Hub (BCH OPS)  |  Computer-generated statement",
      margin,
      pageHeight - 6.5
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 6.5,
      { align: "right" }
    );
  }

  doc.save(`${filename}.pdf`);
}
