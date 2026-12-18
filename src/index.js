import iconv from 'iconv-lite';
import { readFile } from 'node:fs/promises';

/** Decode explicitly labelled CSV bytes and parse RFC 4180 style cells. */
const encodings = new Map([
  ['utf-8', 'utf-8'], ['utf-8-bom', 'utf-8'], ['utf-16le', 'utf-16le'],
  ['cp949', 'euc-kr'], ['cp932', 'shift_jis'], ['windows-1256', 'windows-1256']
]);

/** Load fresh copies of the packaged fixtures and their expected cells. */
export async function loadFixtures() {
  const root = new URL('../fixtures/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
  return Promise.all(manifest.map(async ({ id, encoding, delimiter, source, expected }) => {
    if (!/^[a-z0-9-]+$/.test(id) || source !== `${id}.csv` || expected !== `${id}.json`) throw new Error('Invalid fixture manifest');
    const [bytes, cells] = await Promise.all([
      readFile(new URL(source, root)), readFile(new URL(expected, root), 'utf8')
    ]);
    return { id, encoding, delimiter, bytes, expected: JSON.parse(cells) };
  }));
}

export function decodeCsv(bytes, encoding) {
  const label = encodings.get(encoding?.toLowerCase());
  if (!label) throw new RangeError('Unsupported CSV encoding');
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected Uint8Array');
  // WHATWG euc-kr decoders can differ on the CP949 extension range.
  if (encoding.toLowerCase() === 'cp949') {
    const decoded = iconv.decode(Buffer.from(bytes), 'cp949');
    if (decoded.includes('\uFFFD')) throw new TypeError('Invalid CP949 bytes');
    return decoded.replace(/^\uFEFF/, '');
  }
  return new TextDecoder(label, { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
}

export function parseCsv(bytes, { encoding, delimiter = ',' } = {}) {
  if (typeof delimiter !== 'string' || delimiter.length !== 1 || /["\r\n]/.test(delimiter)) {
    throw new RangeError('Delimiter must be one character other than a quote or newline');
  }
  const text = decodeCsv(bytes, encoding);
  if (!text) return [];
  const rows = [];
  let row = [], field = '', state = 'start', pending = false;
  function cell() { row.push(field); field = ''; state = 'start'; }
  function line() { cell(); rows.push(row); row = []; pending = false; }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (state === 'quoted') {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else state = 'closed';
      } else field += c;
      continue;
    }
    if (c === delimiter) { cell(); pending = true; continue; }
    if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      line(); continue;
    }
    if (state === 'closed') throw new SyntaxError('Unexpected character after closing quote');
    if (c === '"') {
      if (state !== 'start') throw new SyntaxError('Unexpected quote in unquoted field');
      state = 'quoted'; pending = true;
    } else { field += c; state = 'plain'; pending = true; }
  }
  if (state === 'quoted') throw new SyntaxError('Unterminated quoted field');
  if (pending || row.length) line();
  return rows;
}
