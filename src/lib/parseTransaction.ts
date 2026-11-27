// Parsing logic for voice/text input.
//
// Examples handled:
//   "Raju 1 kg aata 100"        -> name=Raju, amount=100, type=udhar, note="1 kg aata"
//   "Raju ne 100 diye"          -> name=Raju, amount=100, type=jama
//   "Raju ne 50 rupe diye"      -> name=Raju, amount=50, type=jama
//   "Suresh 250"                -> name=Suresh, amount=250, type=udhar
//   "Raju ko 200 udhar"         -> name=Raju, amount=200, type=udhar
//   "Raju se 300 liye"          -> name=Raju, amount=300, type=udhar
//
// Rules:
//   - amount  = the LAST number in the sentence.
//   - name    = the FIRST word, with Hindi honorifics stripped (ji, bhai, etc.).
//   - type    = 'jama' (payment) if payment keywords present, else 'udhar'.
//   - note    = the remaining middle text (item details).

export type ParsedTransaction = {
  name: string;
  amount: number | null;
  type: 'udhar' | 'jama';
  note: string | null;
  raw: string;
};

const PAYMENT_KEYWORDS = [
  'diye',
  'jama',
  'pay',
  'paid',
  'payment',
  'chukta',
  'chukte',
  'wapas',
  'return',
  'received',
  'mil',
  'mila',
];

// Strip trailing honorifics / particles from the first word.
function cleanName(rawName: string): string {
  const lower = rawName.toLowerCase();
  const honorifics = ['ji', 'bhai', 'seth', 'kaka', 'uncle', 'aunty', 'ne', 'ko', 'se', 'se', 'ka', 'ke'];
  let cleaned = rawName;
  for (const h of honorifics) {
    if (lower === h) return rawName;
    if (lower.endsWith(h) && lower.length > h.length) {
      cleaned = rawName.slice(0, rawName.length - h.length);
      break;
    }
  }
  // capitalize first letter
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  return cleaned.trim();
}

export function parseTransaction(input: string): ParsedTransaction {
  const raw = input.trim();
  const empty: ParsedTransaction = {
    name: '',
    amount: null,
    type: 'udhar',
    note: null,
    raw,
  };
  if (!raw) return empty;

  const lower = raw.toLowerCase();
  const isPayment = PAYMENT_KEYWORDS.some((k) => new RegExp(`\\b${k}\\b`).test(lower));

  // Find all numbers (integers or decimals, not part of units like "1kg").
  const numberRegex = /(?:^|\s)(\d+(?:\.\d{1,2})?)(?:\s|$)/g;
  const numbers: { value: number; index: number; raw: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = numberRegex.exec(raw)) !== null) {
    numbers.push({
      value: parseFloat(m[1]),
      index: m.index,
      raw: m[1],
    });
  }

  const amount = numbers.length > 0 ? numbers[numbers.length - 1].value : null;

  // First word as name.
  const firstWordMatch = raw.match(/^([A-Za-z\u0900-\u097F]+)/);
  const firstNameRaw = firstWordMatch ? firstWordMatch[1] : '';
  const name = cleanName(firstNameRaw);

  // Build the note: middle text between name and the amount.
  let note: string | null = null;
  if (amount !== null && name) {
    const lastNum = numbers[numbers.length - 1];
    const nameEnd = firstWordMatch ? (firstWordMatch.index ?? 0) + firstWordMatch[1].length : 0;
    let middle = raw.slice(nameEnd, lastNum.index).trim();
    // strip leading honorifics / particles from middle
    middle = middle.replace(/^(ne|ko|se|ka|ke|ji|bhai)\s+/i, '').trim();
    // remove trailing unit words like "rs", "rupe", "rupees", "₹"
    middle = middle.replace(/\s+(rs|rupe|rupees|₹|rupaye|rube)$/i, '').trim();
    note = middle || null;
  }

  return {
    name,
    amount,
    type: isPayment ? 'jama' : 'udhar',
    note,
    raw,
  };
}
