import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const resolve=(p)=>new URL('../'+p,import.meta.url);
const [html,css,license]=await Promise.all(['src/page.html','src/style.css','THIRD-PARTY-LICENSE.txt'].map(p=>readFile(resolve(p),'utf8')));
const b=await build({entryPoints:[fileURLToPath(resolve('src/main.mjs'))],bundle:true,write:false,minify:true,format:'iife',legalComments:'none',target:'es2022'});
const js=b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile(resolve('index.html'),html.replace('/*__STYLE__*/',()=>css).replace('/*__BUNDLE__*/',()=> '/*!\n'+license.replace(/\*\//g,'')+'\n*/\n'+js));
