// Parsing logic for voice/text input.
//
// Two entry styles are handled:
//
// 1. Sentence style:  "Raju 1 kg aata 100" / "Raju ne 100 diye"
//    - name = first word, amount = the LAST number, type from payment keywords.
//
// 2. List style (line-by-line, like a receipt):
//      10 carton glucose 24288
//      7 carton isabol 35390
//      5 carton all out 44000
//    - Per line: the FIRST number is a quantity, the LAST number is the price.
//    - The total only sums prices, never quantities.

export type ParsedLine = {
  quantity: number | null;
  item: string;
  price: number;
};

export type ParsedTransaction = {
  name: string;
  amount: number | null;
  type: 'udhar' | 'jama';
  note: string | null;
  raw: string;
  lines: ParsedLine[];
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

const NUMBER_REGEX = /(?:^|(?<=\s))(\d+(?:\.\d{1,2})?)(?=\s|$)/g;

function findNumbers(text: string): { value: number; index: number; raw: string }[] {
  const numbers: { value: number; index: number; raw: string }[] = [];
  const regex = new RegExp(NUMBER_REGEX.source, 'g');
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    numbers.push({ value: parseFloat(m[1]), index: m.index, raw: m[1] });
  }
  return numbers;
}

function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// Strip trailing honorifics / particles from the first word.
function cleanName(rawName: string): string {
  const lower = rawName.toLowerCase();
  const honorifics = ['ji', 'bhai', 'seth', 'kaka', 'uncle', 'aunty', 'ne', 'ko', 'se', 'ka', 'ke'];
  let cleaned = rawName;
  for (const h of honorifics) {
    if (lower === h) return rawName;
    if (lower.endsWith(h) && lower.length > h.length) {
      cleaned = rawName.slice(0, rawName.length - h.length);
      break;
    }
  }
  return capitalize(cleaned.trim());
}

// A single receipt line: "10 carton glucose 24288" -> quantity 10, item "carton glucose", price 24288.
function parseLine(line: string): ParsedLine | null {
  const numbers = findNumbers(line);
  if (numbers.length === 0) return null;

  const last = numbers[numbers.length - 1];
  const price = last.value;
  let quantity: number | null = null;
  let item = '';

  if (numbers.length >= 2) {
    const first = numbers[0];
    quantity = first.value;
    item = line.slice(first.index + first.raw.length, last.index);
  } else {
    item = line.slice(0, last.index);
  }
  item = item.replace(/\s+(rs|rupe|rupees|rupaye|₹)$/i, '').trim();
  if (!item) item = 'item';
  return { quantity, item, price };
}

// Strict receipt line for display: only lines shaped like "qty item ... price".
// Returns null for anything else (e.g. a sentence-style note like "1 kg aata")
// so callers can fall back to plain text instead of showing a wrong price.
export function parseReceiptLine(line: string): ParsedLine | null {
  const numbers = findNumbers(line);
  if (numbers.length < 2) return null;
  return parseLine(line);
}

export function parseTransaction(input: string): ParsedTransaction {
  const raw = input.trim();
  const empty: ParsedTransaction = {
    name: '',
    amount: null,
    type: 'udhar',
    note: null,
    raw,
    lines: [],
  };
  if (!raw) return empty;

  const lower = raw.toLowerCase();
  const isPayment = PAYMENT_KEYWORDS.some((k) => new RegExp(`\\b${k}\\b`).test(lower));

  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const isList = lines.length > 1 || /^\d/.test(lines[0]);

  if (isList) {
    const itemLines: ParsedLine[] = [];
    const nameParts: string[] = [];
    for (const line of lines) {
      const parsedLine = parseLine(line);
      if (parsedLine) {
        itemLines.push(parsedLine);
      } else if (itemLines.length === 0) {
        nameParts.push(line);
      }
    }
    const name = capitalize(nameParts.join(' ').trim());
    const total = itemLines.reduce((s, l) => s + l.price, 0);
    const note = itemLines.length
      ? itemLines.map((l) => [l.quantity, l.item, l.price].filter((p) => p !== null).join(' ')).join('\n')
      : null;
    return {
      name,
      amount: total > 0 ? total : null,
      type: isPayment ? 'jama' : 'udhar',
      note,
      raw,
      lines: itemLines,
    };
  }

  // Sentence style: amount = the LAST number, first word = name.
  const numbers = findNumbers(raw);
  const amount = numbers.length > 0 ? numbers[numbers.length - 1].value : null;

  const firstWordMatch = raw.match(/^([A-Za-z\u0900-\u097F]+)/);
  const name = firstWordMatch ? cleanName(firstWordMatch[1]) : '';

  let note: string | null = null;
  if (amount !== null && name) {
    const lastNum = numbers[numbers.length - 1];
    const nameEnd = firstWordMatch ? (firstWordMatch.index ?? 0) + firstWordMatch[1].length : 0;
    let middle = raw.slice(nameEnd, lastNum.index).trim();
    middle = middle.replace(/^(ne|ko|se|ka|ke|ji|bhai)\s+/i, '').trim();
    middle = middle.replace(/\s+(rs|rupe|rupees|₹|rupaye|rube)$/i, '').trim();
    note = middle || null;
  }

  return {
    name,
    amount,
    type: isPayment ? 'jama' : 'udhar',
    note,
    raw,
    lines: [],
  };
}
