"""Write the store into index.html from content.json, using the page's own shopHtml().

    python3 tools/store_static.py          # rewrite the block between the store marks
    python3 tools/store_static.py --check  # exit 1 if the block is out of date

Run it after changing shop.products in content.json or the shop functions in index.html, then tools/csp_hashes.py.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = os.path.join(ROOT, 'index.html')
html = open(page, encoding='utf-8').read()


def fn(name):
    i = html.index('    function %s(' % name)
    return html[i:html.index('\n    }\n', i) + 7]


js = '\n'.join(fn(n) for n in ('esc', 'safeAsset', 'safePaymentLink'))
js += html[html.index('    function shopId('):html.index('    var shopStatic')]
products = json.load(open(os.path.join(ROOT, 'content.json'), encoding='utf-8'))['shop']['products']
js += '\nprocess.stdout.write(shopHtml(%s.filter(p => p && p.name && p.price)));' % json.dumps(products)
store = subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout
new = re.sub(r'<!--store-->.*?<!--/store-->', lambda m: '<!--store--><div id="c-shop">%s</div><!--/store-->' % store, html, flags=re.S)
if '--check' in sys.argv:
    sys.exit(0 if new == html else 'the static store in index.html does not match content.json: run tools/store_static.py')
open(page, 'w', encoding='utf-8').write(new)
print('wrote', len(products), 'products')
