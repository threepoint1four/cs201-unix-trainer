// Optional portable copy. The multi-file app also runs directly from index.html.
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const svg='data:image/svg+xml;base64,'+Buffer.from(read('logo.svg')).toString('base64');
const html=read('index.html').replaceAll('logo.svg',svg)
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'\n</style>')
 .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>');
fs.writeFileSync(process.argv[2]||'ZooShell.html',html);
