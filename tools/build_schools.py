#!/usr/bin/env python3
"""高校リスト（CSV）から、画面で使う正式名称の一覧 web/schools.js を作る。
使い方: python3 -I tools/build_schools.py "~/Downloads/高校リスト_学科ごと_20261213.csv"
学校名（正式名称・学科なし）と都道府県だけを使う。電話番号・住所・卒業者数などは入れない。"""
import csv, json, sys, os, collections
src = os.path.expanduser(sys.argv[1])
rows = list(csv.DictReader(open(src, encoding='utf-8-sig')))
by = collections.OrderedDict()
for r in rows:
    by.setdefault(r['都道府県'], collections.OrderedDict())[r['学校名'].strip()] = 1
data = [[p, list(n.keys())] for p, n in by.items()]
out = '// 高校の正式名称の一覧（tools/build_schools.py で作成。元データ: 高校リスト_学科ごと）\nwindow.KT_SCHOOLS=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(os.path.dirname(__file__), '..', 'web', 'schools.js'), 'w', encoding='utf-8').write(out)
print(len(rows), '行 →', sum(len(n) for _, n in data), '校（都道府県別）', len(out.encode()) // 1024, 'KB')
