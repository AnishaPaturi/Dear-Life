// Run from a local-only production build with Chrome and playwright-core installed.
// A generated EAN-13 fixture exercises the actual decoder, not the native API.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4194,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({serviceWorkers:'block'})
p.setDefaultTimeout(9000)
p.on('pageerror',e=>console.log('ERROR',e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
await p.route('**/*', route => ['http://127.0.0.1:4194','https://world.openfoodfacts.org'].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort())
const click=t=>p.getByText(t,{exact:true}).first().click()
const body=()=>p.locator('body').innerText()
const label=t=>p.getByLabel(t,{exact:true})
const check=async t=>{await p.getByText(t).first().waitFor();console.log('pass',t)}
await p.goto('http://127.0.0.1:4194')

await check('Local only')
await click('Kitty Bites')
await p.evaluate(()=>{delete window.BarcodeDetector})
const code='3017620422003'
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
const R=L.map(t=>t.replace(/[01]/g,x=>x==='0'?'1':'0'))
const G=R.map(t=>t.split('').reverse().join(''))
const bits='101'+[...code.slice(1,7)].map((x,i)=>('LLGGGL'[i]==='L'?L:G)[x]).join('')+'01010'+[...code.slice(7)].map(x=>R[x]).join('')+'101'
const png=await p.evaluate(bits=>{const c=document.createElement('canvas');c.width=480;c.height=200;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,480,200);ctx.fillStyle='black';[...bits].forEach((x,i)=>{if(x==='1')ctx.fillRect(48+4*i,15,4,170)});return c.toDataURL().split(',')[1]},bits)
await label('Scan product barcode').setInputFiles({name:'code.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
await p.getByText('Open Food Facts · ODbL').waitFor({timeout:20000})
assert.equal(await p.getByPlaceholder(/Search foods/).inputValue(),code)
await check('Open Food Facts · ODbL')
const kcal=Number((await body()).match(/100 g • (\d+) kcal/)[1]); await label('Servings').fill('0.25');await click('Log');await p.reload();await click('Kitty Bites');await check('0.25 × 100 g • '+ Math.round(kcal/4)+' kcal')

}finally{await browser.close();server.httpServer.close()}
