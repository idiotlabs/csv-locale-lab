# CSV Locale Lab

Synthetic CSV bytes and expected cells for testing importers across encodings and delimiters. The package includes 15 reproducible cases covering UTF-8 with BOM, CP949, CP932, Windows-1256 and UTF-16LE. Cases include semicolons, quoted fields, and embedded line breaks.

## Install from GitHub

```sh
npm install github:idiotlabs/csv-locale-lab#v0.1.0
```

## Install and use

Install the package from a local checkout or a packed tarball:

```sh
npm install /path/to/csv-locale-lab
```

```js
import { loadFixtures, parseCsv } from 'csv-locale-lab';
import assert from 'node:assert/strict';

for (const { id, bytes, encoding, delimiter, expected } of await loadFixtures()) {
  assert.deepEqual(parseCsv(bytes, { encoding, delimiter }), expected, id);
}
```

`loadFixtures()` returns an array of `{ id, encoding, delimiter, bytes, expected }`. `bytes` is a Node Buffer and `expected` is a two dimensional array of strings. Use the bytes and expected cells to test your own importer. `decodeCsv(bytes, encoding)` and `parseCsv(bytes, { encoding, delimiter })` are also exported. Encoding must be explicit. The default delimiter is a comma. Malformed quotes and invalid encoded bytes are rejected.

For Python, run `python3 examples/verify.py` in the checkout. It reads the same files with the standard library `csv` module and the declared codecs.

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
