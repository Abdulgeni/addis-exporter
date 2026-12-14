import re,sys,hashlib,pathlib
root=pathlib.Path(__file__).resolve().parent.parent
src=root/'src'
page=(src/'page.html').read_text(encoding='utf-8')
for k,f in (('APP','app.js'),('TRACE','trace.js'),('MOTION','motion.js')):
    js=(src/f).read_text(encoding='utf-8')
    assert '</script' not in js.lower()
    page=page.replace('/*@%s@*/'%k,js)
def esc_js(s): return ''.join(c if ord(c)<128 else ('\\u%04x'%ord(c) if ord(c)<0x10000 else ''.join('\\u%04x'%u for u in divmod(ord(c)-0x10000,0x400) and (0xd800+(ord(c)-0x10000)//0x400,0xdc00+(ord(c)-0x10000)%0x400))) for c in s)
def esc_css(s): return ''.join(c if ord(c)<128 else '\\%x '%ord(c) for c in s)
def esc_html(s): return ''.join(c if ord(c)<128 else '&#x%X;'%ord(c) for c in s)
out=[];pos=0
for m in re.finditer(r'(<script\b[^>]*>)(.*?)(</script>)|(<style\b[^>]*>)(.*?)(</style>)',page,re.S):
    out.append(esc_html(page[pos:m.start()]))
    if m.group(1): out.append(m.group(1)+esc_js(m.group(2))+m.group(3))
    else: out.append(m.group(4)+esc_css(m.group(5))+m.group(6))
    pos=m.end()
out.append(esc_html(page[pos:]))
html=''.join(out)
assert all(ord(c)<128 for c in html), 'non-ascii left'
out=root/'prototype'/'index.html';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html,encoding='ascii',newline='\n')
print('built',len(html),'bytes sha256',hashlib.sha256(html.encode()).hexdigest()[:16])
