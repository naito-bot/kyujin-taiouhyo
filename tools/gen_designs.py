#!/usr/bin/env python3
"""デザインの型を増やす。web/app.js の DESIGNS の末尾に足す配列を作る。
型 = [並べ方L7, 見出しH5, 数字K4, 表T4, 枠C4, 書体F2, 線W3, 見出し飾りA4]
決まり：どの2種類も、シートで3要素以上ちがう／送付状（LL,H,T,C,F,W,A）で2要素以上ちがう。
先頭の25種類は決定済み（変えない）。使い方: python3 tools/gen_designs.py 100
"""
import itertools, random, sys
BASE = [[0,0,0,0,0,0],[4,2,3,1,1,1],[6,1,1,2,2,0],[1,4,2,3,3,1],[3,3,1,0,1,0],[5,0,2,1,2,1],[2,3,0,3,3,0],[5,4,3,2,0,1],[4,1,2,0,3,0],[6,2,0,3,2,1],[2,0,3,2,1,0],[0,1,1,1,0,1],[1,4,3,0,2,0],[3,2,1,2,3,1],[1,3,2,1,0,0],[5,1,0,0,1,1],[3,2,3,3,0,0],[0,3,2,2,1,1],[5,4,1,1,3,0],[2,2,2,0,0,1],[6,0,3,0,3,1],[4,1,0,3,2,0],[6,0,1,2,1,1],[3,4,0,1,2,0],[4,3,2,3,0,1]]
BASE = [b + [0, 0] for b in BASE]
# 実データで A4 に収まらなかった型（見つけたら足す）
AVOID = [[1, 4, 2, 2, 1, 0, 0, 2], [1, 2, 0, 2, 1, 0, 0, 2]]
def bad(c):  # 左サイドバー(L1)×表T2は縦に長くなりA4に収まらない（1200通りを実データで確認：はみ出した18通りがすべてこの組み合わせ）
    return c in AVOID or (c[0] == 1 and c[3] == 2)
def letter(d): return [(d[0] + d[2]) % 4, d[1], d[3], d[4], d[5], d[6], d[7]]
def dist(a, b): return sum(x != y for x, y in zip(a, b))
def ok(c, sel): return all(dist(c, s) >= 3 and dist(letter(c), letter(s)) >= 2 for s in sel)
N = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 100
# 使い方（実データで収まりを確かめる）:
#   python3 tools/gen_designs.py --dump 出力.json   … 候補を書き出す（画面で1つずつ試す）
#   python3 tools/gen_designs.py 100 --bad 収まらなかった型.json  … それを除いて作る
BAD = []
if '--bad' in sys.argv:
    import json; BAD = json.load(open(sys.argv[sys.argv.index('--bad') + 1]))
rnd = random.Random(20261212)
space = [list(t) for t in itertools.product(range(7), range(5), range(4), range(4), range(4), range(2), range(3), range(4))]
rnd.shuffle(space)
cand = [c for c in space[:6000] if not bad(c) and c not in BAD and ok(c, BASE)]
if '--dump' in sys.argv:
    import json; json.dump(cand[:1200], open(sys.argv[sys.argv.index('--dump') + 1], 'w')); sys.exit(0)
sel = [b[:] for b in BASE]
while len(sel) < N and cand:
    best, bs = None, -1
    for c in cand[:1500]:
        m = min(dist(c, s) for s in sel)
        if m > bs: best, bs = c, m
    sel.append(best); cand = [c for c in cand if c is not best and ok(c, [best])]
print(len(sel), file=sys.stderr)
print('[' + ','.join('[' + ','.join(map(str, d)) + ']' for d in sel) + ']')
