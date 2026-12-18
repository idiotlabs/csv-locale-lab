#!/usr/bin/env python3
"""Generate synthetic CSV bytes and independent expected cell values."""
import argparse
import codecs
import csv
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / 'fixtures'
# Values are intentionally fictional and are never copied from customer files.
CASES = [
    ('utf8-bom-basic', 'utf-8-bom', ',', [['name', 'city'], ['Mina', '서울'], ['Zoë', 'Paris']]),
    ('utf8-bom-semicolon', 'utf-8-bom', ';', [['item', 'price'], ['Tea; mint', '12,50']]),
    ('utf8-bom-multiline', 'utf-8-bom', ',', [['id', 'note'], ['1', 'first\nsecond'], ['2', 'said "hi"']]),
    ('cp949-basic', 'cp949', ',', [['이름', '도시'], ['가람', '부산']]),
    ('cp949-extension', 'cp949', ';', [['문자', '값'], ['똠', '한글']]),
    ('cp949-multiline', 'cp949', ',', [['번호', '메모'], ['1', '가\r\n나'], ['2', '쉼표, 포함']]),
    ('cp932-basic', 'cp932', ',', [['名前', '都市'], ['さくら', '東京']]),
    ('cp932-semicolon', 'cp932', ';', [['品名', '金額'], ['お茶;緑', '120']]),
    ('cp932-multiline', 'cp932', ',', [['番号', '備考'], ['1', '一行\n二行'], ['2', '引用"あり']]),
    ('windows1256-basic', 'windows-1256', ',', [['الاسم', 'المدينة'], ['ليلى', 'القاهرة']]),
    ('windows1256-semicolon', 'windows-1256', ';', [['صنف', 'سعر'], ['شاي; أخضر', '12']]),
    ('windows1256-multiline', 'windows-1256', ',', [['رقم', 'ملاحظة'], ['1', 'سطر\r\nآخر'], ['2', 'قال "نعم"']]),
    ('utf16le-basic', 'utf-16le', ',', [['name', 'city'], ['민지', '서울'], ['蓮', '京都']]),
    ('utf16le-semicolon', 'utf-16le', ';', [['item', 'price'], ['coffee; milk', '3,50']]),
    ('utf16le-multiline', 'utf-16le', ',', [['id', 'note'], ['1', 'emoji 🐈\nnext'], ['2', '"quoted"']]),
]
CODECS = {'utf-8-bom': 'utf-8', 'cp949': 'cp949', 'cp932': 'cp932', 'windows-1256': 'cp1256', 'utf-16le': 'utf-16le'}

def encoded(encoding, delimiter, rows):
    text = io.StringIO(newline='')
    csv.writer(text, delimiter=delimiter, lineterminator='\r\n').writerows(rows)
    bom = codecs.BOM_UTF8 if encoding == 'utf-8-bom' else codecs.BOM_UTF16_LE if encoding == 'utf-16le' else b''
    return bom + text.getvalue().encode(CODECS[encoding])

def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')

def outputs():
    manifest = []
    files = {}
    for name, encoding, delimiter, rows in CASES:
        source, expected = name + '.csv', name + '.json'
        manifest.append({'id': name, 'encoding': encoding, 'delimiter': delimiter, 'source': source, 'expected': expected})
        files[source] = encoded(encoding, delimiter, rows)
        files[expected] = json_bytes(rows)
    files['manifest.json'] = json_bytes(manifest)
    return files

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true', help='verify generated files without writing')
    args = parser.parse_args()
    expected = outputs()
    if args.check:
        bad = [name for name, data in expected.items() if not (FIXTURES / name).is_file() or (FIXTURES / name).read_bytes() != data]
        if bad:
            raise SystemExit('Generated fixtures differ: ' + ', '.join(bad))
        print(f'Checked {len(CASES)} CSV cases')
    else:
        FIXTURES.mkdir(exist_ok=True)
        for name, data in expected.items():
            (FIXTURES / name).write_bytes(data)
        print(f'Generated {len(CASES)} CSV cases')

if __name__ == '__main__':
    main()
