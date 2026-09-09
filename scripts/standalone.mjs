import {build} from 'vite';
import {readFile,writeFile,readdir} from 'node:fs/promises';
await build({configFile:false,base:'./',build:{outDir:'standalone',assetsInlineLimit:Infinity,rollupOptions:{output:{inlineDynamicImports:true}}}});
let html=await readFile('standalone/index.html','utf8');
const js=html.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/),css=html.match(/<link[^>]*href="([^"]+\.css)"[^>]*>/);
if(!js||!css)throw new Error('Build output did not contain expected script and stylesheet');
const code=await readFile('standalone/'+js[1].replace(/^\.\//,''),'utf8');const style=await readFile('standalone/'+css[1].replace(/^\.\//,''),'utf8');
html=html.replace(js[0],()=>'<script type="module">'+code.replaceAll('</script','<\\/script')+'</script>').replace(css[0],()=>'<style>'+style+'</style>');
await writeFile('standalone/Mantaray.html',html);console.log('Standalone application: standalone/Mantaray.html');
