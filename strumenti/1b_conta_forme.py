"""Step 1b. For every word form, count which (lemma, tag) readings spaCy chose across all sentences.
usage: python 1b_conta_forme.py frasi.jsonl forme.json"""
import collections, json, sys
f = collections.defaultdict(collections.Counter)
for r in open(sys.argv[1], encoding="utf8"):
    for _, t, l, p in json.loads(r)[2]: f[t.lower()][(l, p)] += 1
json.dump({k: [[a, b, n] for (a, b), n in v.most_common(5)] for k, v in f.items()}, open(sys.argv[2], "w", encoding="utf8"), ensure_ascii=False)
