"""Independent bag-by-bag check for the reviewed example."""
import json
from collections import Counter
from pathlib import Path


def bundle(run, template, html):
    data, measured, declared = run['data'], run['measure'], run['ledger']
    rows, notes, menu = data['orders'], data['notes'], data['menu']
    before = {i: (person, menu[k]) for i, person, k in rows}
    if len(before) != len(rows) or len(notes) != len(data['demoReview']):
        raise ValueError('duplicate ID or missing decision')
    now = {i: item for i, (_, item) in before.items()}
    records = measured['records']
    if [(r['n'] + [r['expected']]) for r in records] != [
        list(n) + [e] for n, e in zip(notes, data['expected'], strict=True)
    ] + run['boundaries']:
        raise ValueError('the measured inputs or targets differ from the fixtures')
    for n, (code, justification) in zip(notes, data['demoReview'], strict=True):
        _, i, name, _ = n
        if not justification.strip():
            raise ValueError('every review needs a reason')
        if code == 'KEEP':
            continue
        if i not in before or before[i][0] != name:
            raise ValueError('mismatched bag or identity')
        if code not in ['DROP'] + ['A' + str(k + 1) for k in range(len(menu))]:
            raise ValueError('invalid decision')
        now[i] = None if code == 'DROP' else menu[int(code[1:])-1]
    packing = [dict(id=i, name=person, **{'from': item, 'to': now[i]})
               for i, (person, item) in before.items() if item != now[i]]
    original = Counter(item for _, item in before.values())
    final = Counter(now.values())
    kitchen = [dict(name=m, before=original[m], now=final[m], delta=final[m]-original[m])
               for m in menu]
    bags = [[i, p, -1 if now[i] is None else menu.index(now[i])] for i, (p, _) in before.items()]
    if declared != dict(counts=kitchen, changes=packing, after=bags,
                        total=len(rows)-final[None], pending=0):
        raise ValueError('packing and kitchen reconciliation failed')
    if template.count('@@PAYLOAD@@') != 1:
        raise ValueError('missing template slot')
    def classify(r):
        try:
            return json.loads(r['result']['raw'])['code']
        except (ValueError, TypeError, KeyError):
            return None
    score = dict(n=len(records), model=sum(classify(r) == r['expected'] for r in records),
                 guarded=sum(r['checked']['code'] == r['expected'] for r in records),
                 ms=sum(r['result']['ms'] for r in records))
    payload = json.dumps({**run, 'score': score}, ensure_ascii=False).replace('<', '\\u003c')
    Path(html).write_text(template.replace('@@PAYLOAD@@', payload), encoding='utf-8')
    return dict(kitchen=kitchen, packing=packing, score=score, note='Synthetic orders and simulated staff decisions')
