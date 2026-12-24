# CSV Locale Lab

[Open the live CSV tool](https://idiotlabs.github.io/oss-tools/csv/) · [Test CP949 and Shift JIS with csv-parse and Papa Parse](https://idiotlabs.github.io/oss-tools/guides/csv-encoding/)

[![npm version](https://img.shields.io/npm/v/csv-locale-lab.svg)](https://www.npmjs.com/package/csv-locale-lab)
[![CI](https://github.com/idiotlabs/csv-locale-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/idiotlabs/csv-locale-lab/actions/workflows/ci.yml)

```sh
npm install -D csv-locale-lab csv-parse papaparse
```

Synthetic CSV bytes and expected cells for testing importers across encodings and delimiters. The package includes 15 reproducible cases covering UTF-8 with BOM, CP949, CP932, Windows-1256 and UTF-16LE. Cases include semicolons, quoted fields, and embedded line breaks.

## Test CP949 and Shift JIS CSV imports

Use the declared encoding and delimiter from your import contract. Decode the fixture bytes before passing them to your parser.

```js
import assert from 'node:assert/strict';
import { parse } from 'csv-parse/sync';
import Papa from 'papaparse';
import { decodeCsv, loadFixtures } from 'csv-locale-lab';

for (const { id, bytes, encoding, delimiter, expected } of await loadFixtures()) {
  const text = decodeCsv(bytes, encoding);
  assert.deepEqual(parse(text, { delimiter }), expected, id);
  const result = Papa.parse(text, { delimiter, skipEmptyLines: true });
  assert.deepEqual(result.errors, [], id);
  assert.deepEqual(result.data, expected, id);
}
```

Save as an `.mjs` file and run with Node.js. The [runnable example](examples/parse-with-libraries.js) checks all 15 cases. Replace either parser call with your own importer and keep the expected-cell assertions.

## Built-in parser

```js
import { loadFixtures, parseCsv } from 'csv-locale-lab';
import assert from 'node:assert/strict';

for (const { id, bytes, encoding, delimiter, expected } of await loadFixtures()) {
  assert.deepEqual(parseCsv(bytes, { encoding, delimiter }), expected, id);
}
```

`loadFixtures()` returns an array of `{ id, encoding, delimiter, bytes, expected }`. `bytes` is a Node Buffer and `expected` is a two dimensional array of strings. Use the bytes and expected cells to test your own importer. `decodeCsv(bytes, encoding)` and `parseCsv(bytes, { encoding, delimiter })` are also exported. Encoding must be explicit. The default delimiter is a comma. Malformed quotes and invalid encoded bytes are rejected.

For a checkout, run `npm ci` and `npm run example:parsers` to execute the integration example. For Python, run `python3 examples/verify.py` in the checkout. It reads the same files with the standard library `csv` module and the declared codecs.

## Scope

The cases use fictional data and preserve the original bytes in Git. They test decoding and cell parsing. They do not prescribe encoding detection, date parsing, numeric conversion, spreadsheet formula handling or a particular spreadsheet application's behavior. CP949 uses `iconv-lite` for its extended character range. Other supported labels are decoded by Node's `TextDecoder`.

## Development

```sh
npm ci
npm test
npm run generate  # regenerate fixtures after editing tools/generate.py
python3 tools/generate.py --check
```

Requires Node 18 or later and Python 3. The generator uses only Python's standard library. See [CONTRIBUTING.md](CONTRIBUTING.md) for adding cases. Licensed under [MIT](LICENSE).
