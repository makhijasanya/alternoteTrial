import os
d=os.path.dirname(os.path.abspath(__file__))
r=lambda f: open(os.path.join(d,f)).read()
head='''<title>AlterNote Prototype</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gloock&family=Hanken+Grotesk:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
'''
js='\n'.join(r(f) for f in ['data.js','core.js','screens-auth.js','screens-orders.js','screens-clients.js','screens-bills.js','screens-studio.js','sheets.js','web.js','actions.js'])
out=head+'<style>\n'+r('styles-base.css')+r('styles-extra.css')+r('styles-round3.css')+'</style>\n'+r('shell.html')+'\n<script>\n(() => {\n'+js+'\n})();\n</script>\n'
open(os.path.join(d,'..','the-rail.html'),'w').write(out)
print(len(out)//1024,'KB')
