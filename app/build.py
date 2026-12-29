import json, re, io, os
base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)
signs = json.load(open(os.path.join(root, 'research', 'guandi_100.json'), encoding='utf-8'))
# 校验
assert len(signs) == 100
for i, s in enumerate(signs, 1):
    assert s['id'] == i, (i, s.get('id'))
    for k in ('ganzhi', 'luck', 'name', 'poem', 'shengyi', 'jieyue', 'shiyi', 'dongpo', 'bixian', 'zhanyan', 'gushi'):
        assert s.get(k), (i, k)
    assert len(s['poem']) == 32, (i, s['poem'])
data = json.dumps(signs, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
tpl = open(os.path.join(base, 'template.html'), encoding='utf-8').read()
assert '__SIGNS_JSON__' in tpl
html = tpl.replace('__SIGNS_JSON__', data)
out = os.path.join(root, '关帝灵签_求签解签.html')
open(out, 'w', encoding='utf-8').write(html)
print('built', out, len(html), 'chars')
