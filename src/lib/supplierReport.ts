import { formatRupees, formatDate, formatTime } from './format';
import type { SupplierWithBalance, SupplierTransaction } from './useSuppliers';

// Generates a printable ledger report in a new window, where the user can
// save it as PDF (Print > Save as PDF) or share it onward.
export function openSupplierReport(
  supplier: SupplierWithBalance,
  transactions: SupplierTransaction[],
): void {
  const entries = [...transactions]
    .filter((t) => t.supplier_id === supplier.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  let running = 0;
  const rows = entries
    .map((t) => {
      running += t.type === 'got' ? Number(t.amount) : -Number(t.amount);
      const balanceLabel =
        running > 0 ? `${formatRupees(running)} payable` : running < 0 ? `${formatRupees(-running)} receivable` : 'Settled';
      return `<tr>
        <td>${formatDate(t.created_at)}<span class="tm">${formatTime(t.created_at)}</span></td>
        <td><span class="tag ${t.type === 'gave' ? 'gave' : 'got'}">${t.type === 'gave' ? 'You Gave' : 'You Got'}</span>${t.note ? `<div class="note">${escapeHtml(t.note)}</div>` : ''}</td>
        <td class="amt">${formatRupees(Number(t.amount))}</td>
        <td class="bal">${balanceLabel}</td>
      </tr>`;
    })
    .join('');

  const payable = supplier.balance > 0;
  const balanceLine =
    supplier.balance > 0
      ? `You will give <b>${formatRupees(supplier.balance)}</b> (payable)`
      : supplier.balance < 0
        ? `You will get <b>${formatRupees(-supplier.balance)}</b> (receivable)`
        : 'Settled — nothing due';

  const address = [
    supplier.address_flat,
    supplier.address_area,
    supplier.address_city,
    supplier.address_state,
    supplier.address_pincode,
  ]
    .filter(Boolean)
    .join(', ');

  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Ledger Report — ${escapeHtml(supplier.name)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e3a5f; margin: 32px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .sub { color: #64748b; font-size: 12px; margin-bottom: 20px; }
  .head { border-bottom: 3px solid #2563eb; padding-bottom: 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .meta { text-align: right; font-size: 12px; color: #475569; }
  .card { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 14px 18px; margin-bottom: 8px; font-size: 14px; }
  .totals { display: flex; gap: 10px; margin-bottom: 18px; }
  .totals .card { flex: 1; margin-bottom: 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { background: #2563eb; color: #fff; text-align: left; padding: 8px 10px; font-weight: 600; }
  td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  .amt, .bal { text-align: right; white-space: nowrap; font-weight: 600; }
  .tag { display: inline-block; padding: 1px 8px; border-radius: 99px; font-size: 11px; font-weight: 600; }
  .gave { background: #fee2e2; color: #b91c1c; }
  .got { background: #dcfce7; color: #15803d; }
  .note { color: #64748b; font-size: 12px; margin-top: 2px; }
  .tm { display: block; color: #94a3b8; font-size: 11px; }
  @media print { body { margin: 12px; } }
</style>
</head>
<body onload="window.focus()">
  <div class="head">
    <div>
      <h1>${escapeHtml(supplier.name)}</h1>
      <div class="sub">${supplier.phone ? escapeHtml(supplier.phone) + ' · ' : ''}${escapeHtml(address)}</div>
    </div>
    <div class="meta">Bahi Khata<br/>Ledger Report<br/>${formatDate(new Date().toISOString())}</div>
  </div>
  <div class="totals">
    <div class="card">Total Taken (maal liya): <b>${formatRupees(supplier.total_got)}</b></div>
    <div class="card">Total Given (payment): <b>${formatRupees(supplier.total_gave)}</b></div>
  </div>
  <div class="card">${balanceLine}</div>
  <table>
    <thead><tr><th>Date</th><th>Entry</th><th style="text-align:right">Amount</th><th style="text-align:right">Balance</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="4" style="text-align:center;color:#94a3b8">No entries yet</td></tr>'}</tbody>
  </table>
</body>
</html>`);
  w.document.close();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
