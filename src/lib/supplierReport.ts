import { jsPDF } from 'jspdf';
import { formatRupees, formatDate, formatTime } from './format';
import type { SupplierWithBalance, SupplierTransaction } from './useSuppliers';

// Builds the share/summary text shown on WhatsApp.
export function buildSupplierSummary(
  supplier: SupplierWithBalance,
  transactions: SupplierTransaction[],
): string {
  const entries = transactions
    .filter((t) => t.supplier_id === supplier.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);

  const balance = Math.abs(supplier.balance);
  const balanceLine =
    supplier.balance > 0
      ? formatRupees(balance)
      : supplier.balance < 0
        ? `-${formatRupees(balance)} (advance)`
        : '₹0 (Settled)';

  const lines = [
    `Ledger Report - ${supplier.name}`,
    `Total Purchased (You Got): ${formatRupees(supplier.total_got)}`,
    `Total Paid (You Gave): ${formatRupees(supplier.total_gave)}`,
    `Remaining Balance: ${balanceLine}`,
  ];
  if (entries.length > 0) {
    lines.push('Recent Entries:');
    for (const t of entries) {
      lines.push(`· ${formatDate(t.created_at)}: ${t.note ?? 'Entry'} - ${formatRupees(Number(t.amount))}`);
    }
  }
  return lines.join('\n');
}

// Opens WhatsApp (app or web) with the summary pre-filled, ready to send.
export function shareSupplierOnWhatsApp(
  supplier: SupplierWithBalance,
  transactions: SupplierTransaction[],
): void {
  const text = buildSupplierSummary(supplier, transactions);
  const digits = supplier.phone ? supplier.phone.replace(/\D/g, '') : '';
  const url = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
}

// Generates a clean ledger PDF and downloads it.
export function downloadSupplierPdf(
  supplier: SupplierWithBalance,
  transactions: SupplierTransaction[],
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = 56;

  const address = [
    supplier.address_flat,
    supplier.address_area,
    supplier.address_city,
    supplier.address_state,
    supplier.address_pincode,
  ]
    .filter(Boolean)
    .join(', ');

  // Header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(supplier.name, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const contact = [supplier.phone, address].filter(Boolean).join(' | ');
  if (contact) {
    doc.text(doc.splitTextToSize(contact, pageWidth - margin * 2 - 160).slice(0, 2), margin, y + 16);
  }
  doc.text(`Ledger Report`, pageWidth - margin, y, { align: 'right' });
  doc.text(formatDate(new Date().toISOString()), pageWidth - margin, y + 16, { align: 'right' });
  y += 116;

  // Summary
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  const balanceLabel =
    supplier.balance > 0
      ? `Remaining Balance: ${formatRupees(supplier.balance)} (You will give)`
      : supplier.balance < 0
        ? `Remaining Balance: ${formatRupees(-supplier.balance)} (You will get)`
        : 'Remaining Balance: ₹0 (Settled)';
  doc.setFont('helvetica', 'bold');
  doc.text(balanceLabel, margin, y);
  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Purchased (You Got): ${formatRupees(supplier.total_got)}`, margin, y);
  y += 16;
  doc.text(`Total Paid (You Gave): ${formatRupees(supplier.total_gave)}`, margin, y);
  y += 30;

  // Table head
  const colDate = margin;
  const colEntry = margin + 110;
  const colAmount = pageWidth - margin - 90;
  const colBal = pageWidth - margin;
  doc.setFillColor(239, 246, 255);
  doc.rect(margin - 8, y - 14, pageWidth - margin * 2 + 16, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Date', colDate, y);
  doc.text('Entry', colEntry, y);
  doc.text('Amount', colAmount, y, { align: 'right' });
  doc.text('Balance', colBal, y, { align: 'right' });
  y += 24;
  doc.setFont('helvetica', 'normal');

  const entries = [...transactions]
    .filter((t) => t.supplier_id === supplier.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  let running = 0;
  const pageBottom = doc.internal.pageSize.getHeight() - 56;

  for (const t of entries) {
    running += t.type === 'got' ? Number(t.amount) : -Number(t.amount);
    const note = t.note ? doc.splitTextToSize(t.note, colAmount - colEntry - 16) : ['—'];
    const rowHeight = 16 + note.length * 13;

    if (y + rowHeight > pageBottom) {
      doc.addPage();
      y = 56;
    }

    doc.setTextColor(71, 85, 105);
    doc.text(`${formatDate(t.created_at)}`, colDate, y);
    doc.text(`${formatTime(t.created_at)}`, colDate, y + 12);
    doc.setTextColor(15, 23, 42);
    doc.text(`${t.type === 'gave' ? 'You Gave' : 'You Got'}`, colEntry, y);
    if (t.note) {
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(9);
      doc.text(note, colEntry, y + 12);
      doc.setFontSize(10);
    }
    doc.setTextColor(15, 23, 42);
    doc.text(formatRupees(Number(t.amount)), colAmount, y, { align: 'right' });
    const bal =
      running > 0 ? formatRupees(running) : running < 0 ? `-${formatRupees(-running)}` : '0';
    doc.text(bal, colBal, y, { align: 'right' });
    y += rowHeight;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin - 8, y - 8, pageWidth - margin + 8, y - 8);
  }

  if (entries.length === 0) {
    doc.setTextColor(148, 163, 184);
    doc.text('No entries yet.', margin, y);
  }

  doc.save(`Ledger-${supplier.name.replace(/[^\w-]+/g, '_')}.pdf`);
}
