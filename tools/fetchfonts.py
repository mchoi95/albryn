import re, urllib.request, base64, sys
css = open('assets/fonts/fonts.css').read()
blocks = re.findall(r'/\*\s*(\S+)\s*\*/\s*@font-face\s*\{(.*?)\}', css, re.S)
out=[]
for subset, body in blocks:
    if subset!='latin': continue
    fam = re.search(r"font-family: '([^']+)'", body).group(1)
    style = re.search(r"font-style: (\w+)", body).group(1)
    weight = re.search(r"font-weight: (\d+)", body).group(1)
    url = re.search(r"url\((\S+?)\)", body).group(1)
    data = urllib.request.urlopen(url).read()
    name=f"{fam.replace(' ','')}-{weight}-{style}.woff2"
    open('assets/fonts/'+name,'wb').write(data)
    out.append(f"@font-face{{font-family:'{fam}';font-style:{style};font-weight:{weight};font-display:block;src:url(data:font/woff2;base64,{base64.b64encode(data).decode()}) format('woff2');}}")
    print(name, len(data))
open('assets/fonts/embedded.css','w').write('\n'.join(out))
