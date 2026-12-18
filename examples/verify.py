"""Read the same fixtures using only the Python standard library."""
import csv
import json
from pathlib import Path

FIXTURES = Path(__file__).resolve().parents[1] / 'fixtures'
CODECS = {'utf-8-bom': 'utf-8-sig', 'utf-16le': 'utf-16', 'cp949': 'cp949', 'cp932': 'cp932', 'windows-1256': 'cp1256'}

def read_case(case):
    with (FIXTURES / case['source']).open(encoding=CODECS[case['encoding']], newline='') as source:
        return list(csv.reader(source, delimiter=case['delimiter'], strict=True))

def main():
    cases = json.loads((FIXTURES / 'manifest.json').read_text(encoding='utf-8'))
    for case in cases:
        expected = json.loads((FIXTURES / case['expected']).read_text(encoding='utf-8'))
        if read_case(case) != expected:
            raise SystemExit('Mismatch: ' + case['id'])
    print(f'Python verified {len(cases)} CSV cases')

if __name__ == '__main__':
    main()
