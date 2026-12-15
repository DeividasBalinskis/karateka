# Naujų tekstų vertimai → žodynai. Failas: {"Lietuviškai": ["English", "Русский"], …}
#   python tools/vertimai/ideti.py <failas.json> [--budo]    --budo: dar ir į Budo žodyną (taika.tsv, po to - build.py)
# Esami vertimai atnaujinami. Tekstai, kuriuos rodo naršyklės kodas (T('…'), tr('…')), įrašomi ir į app/lang/js.php.
import glob
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', '..', 'public_html')
new = json.load(io.open(sys.argv[1], encoding='utf-8'))
q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def edit(name, fn):
    p = os.path.join(APP, 'app', 'lang', name)
    s = io.open(p, encoding='utf-8', newline='').read()
    out = fn(s)
    if out != s:
        io.open(p, 'w', encoding='utf-8', newline='').write(out)


def add(i):
    def fn(s):
        extra = ''
        for k, v in new.items():
            line = re.search(r'^    ' + re.escape(q(k)) + r' => .*$', s, re.M)
            row = '    ' + q(k) + ' => ' + q(v[i]) + ','
            if line:
                s = s.replace(line.group(0), row)
            else:
                extra += row + '\n'
        e = s.rstrip().rindex('];')
        return s[:e] + extra + s[e:]
    return fn


edit('en.php', add(0))
edit('ru.php', add(1))
code = '\n'.join(io.open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(APP, 'assets', '*.js')))
js = [k for k in new if re.search(r"\b(?:T|tr)\((?:'" + re.escape(k.replace("'", "\\'")) + "'|\"" + re.escape(k) + '")', code)]
edit('js.php', lambda s: (lambda e: s[:e] + ''.join('    ' + q(k) + ',\n' for k in js if '    ' + q(k) + ',' not in s) + s[e:])(s.rstrip().rindex('];')))
if '--budo' in sys.argv:
    p = os.path.join(HERE, 'taika.tsv')
    rows = [r for r in io.open(p, encoding='utf-8').read().split('\n') if r and r.split('\t')[0] not in new]
    io.open(p, 'w', encoding='utf-8', newline='\n').write('\n'.join(rows + ['\t'.join([k] + v) for k, v in new.items()]) + '\n')
print(len(new), 'tekstai; naršyklės kode', len(js))
