// From the project root, use a local-only build with Chrome installed:
// npm install --no-save --package-lock=false playwright-core
// npm run build
// node tests/browser.mjs
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const origin = 'http://127.0.0.1:4187';
const server = await preview({ preview: { host: '127.0.0.1', port: 4187, strictPort: true } });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const run = async (name, scenario) => {
    console.log(name);
    const p = await browser.newPage({ serviceWorkers: 'block' });
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    await p.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    p.setDefaultTimeout(6000);
    await p.goto(origin);
    const click = text => p.getByText(text,{ exact: true }).first().click();
    const label = text => p.getByLabel(text,{ exact: true });
    const check = async text => {
      await p.getByText(text).first().waitFor();
      console.log('PASS', text);
    };
    await check('Local only');
    await scenario({p,click,label,check});
    assert.deepEqual(errors, []);
    await p.close();
  };
  await run('diary', async ({ p, click, label, check }) => {
    await click('Nourishment');
    await click('Log');
    await check('123 / 2000')
    await label('Diary date').fill('2025-01-01');
    await check('0 / 2000')
    await label('Servings').fill('2');
    await click('Log');
    await check('246 / 2000')
    await click('Custom foods')
    for(const [k,val] of Object.entries({'Food name':'QA tofu','Barcode (optional)':'0012345','Calories':'80','Protein (g)':'10','Carbs (g)':'1','Fat (g)':'4'}))await label(k).fill(val)
    await click('Save food');
    await check('Saved QA tofu')
    await label('Manage foods').selectOption({label:'QA tofu'});
    await label('Calories').fill('90');
    await click('Save food')
    await p.reload();
    await click('Nourishment');
    await p.getByPlaceholder(/Search foods/).fill('0012345');
    await check('90 kcal')
    await click('Log');
    await check('213 / 2000')
    await click('Custom foods');
    await label('Manage foods').selectOption({label:'QA tofu'})
    p.once('dialog',d=>d.accept());
    await click('Delete food');
    await check('Food deleted');
    await check('213 / 2000')
    await label('Delete QA tofu').click();
    await check('123 / 2000')
  });
  await run('kitchen', async ({ p, click, label, check }) => {
    await click('Nourishment');
    await click('Kitchen & Grocery')
    await label('Pantry item').fill('Oats');
    await label('Quantity').fill('500 g');
    await click('Add to pantry');
    await check('Oats · 500 g')
    await label('Recipe name').fill('Rice bowl');
    await label('Makes (servings)').fill('2')
    await label('Ingredient 1').selectOption('brown-rice-cooked');
    await label('Grams 1').fill('150')
    await click('+ Ingredient');
    await label('Ingredient 2').selectOption('brown-rice-cooked');
    await label('Grams 2').fill('50')
    await click('Save recipe');
    await check('123 kcal per serving');
    await click('Plan Rice bowl');
    await click('Log serving');
    await check('123 / 2000')
    await p.reload();
    await click('Nourishment');
    await click('Kitchen & Grocery');
    await check('Logged');
    await check('Oats · 500 g')
    if(await p.getByText('Log serving').count())throw Error('duplicate')
    await click('Food Diary');
    await label('Delete Rice bowl').click();
    await check('0 / 2000')
    await click('Kitchen & Grocery');
    await click('Log serving');
    await check('123 / 2000')
    await p.getByPlaceholder('Add grocery item...').fill('Milk');
    await click('Add');
    await click('Milk');
    await label('Remove Milk').click();
    await check('Your grocery list is empty.')
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(450);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
  });
  await run('input', async ({ p, click, label, check }) => {
    await click('Nourishment')
    await p.evaluate(()=>{window.BarcodeDetector=class{async detect(){return [{rawValue:'1234567890123'}]}}})
    await label('Scan product barcode').setInputFiles('public/pwa-192x192.png');
    await check('Scanned 1234567890123')
    await click('Nourishment AI Coach');
    await label('Meal photo').setInputFiles('public/pwa-192x192.png');
    await check('sends this photo');
    await click('Analyze Meal');
    await check('offline mode');
    await click('Remove photo')
    await p.getByPlaceholder(/150 g brown rice/).fill('150 g brown rice');
    await click('Analyze Meal');
    await check('Confirm 1.5');
    await p.getByText(/Confirm 1.5/).click();
    await check('185 / 2000')
    await click('Food Diary');
    await label('Delete Brown rice (cooked)').click();
    await check('0 / 2000')
  });
  await run('wellness', async ({ p, click, label, check }) => {
    await click('Habits');
    await click('New habit');
    await p.getByPlaceholder(/Evening tea/).fill('QA walk');
    await click('Save habit');
    await check('QA walk')
    await click('Wellness');
    await label('Custom water amount in ml').fill('');
    const add=p.getByText('Add ml',{exact:true});
    if(await add.isEnabled())await add.click()
    if(await add.isEnabled())throw Error('blank water');
    await label('Custom water amount in ml').fill('300');
    await add.click();
    await check('1150 ml')
    await click('Sleep Dial');
    await p.locator('#bedtime-input').fill('23:00');
    await p.locator('#waketime-input').fill('07:00');
    await p.getByText(/^(Save|Update) sleep log$/).click()
    await click('Fitness');
    await click('Set exact');
    await label('Total steps today').fill('');
    await click('Save');
    if(!await label('Total steps today').isVisible())throw Error('blank saved');
    await label('Total steps today').fill('4321');
    await click('Save');
    await check('4,321')
    await p.reload();
    await click('Habits');
    await check('QA walk')
    await click('Wellness');
    await click('Sleep Dial');
    assert.equal(await p.locator('#bedtime-input').inputValue(),'23:00');
    assert.equal(await p.locator('#waketime-input').inputValue(),'07:00')
    await click('Growth');
    await click('Goals');
    await click('New goal');
    await p.getByPlaceholder('Goal title').fill('QA goal');
    await click('Save goal');
    await check('QA goal')
    await click('Chapters');
    await click('Brain Dump');
    await p.locator('textarea').first().fill('QA thought');
    await p.waitForTimeout(1000);
    await p.reload();
    await click('Chapters');
    await click('Brain Dump');
    await p.waitForTimeout(850);
    assert.equal(await p.locator('textarea').first().inputValue(),'QA thought');
    await click('Growth');
    await click('Goals');
    await check('QA goal')
  });
  await run('planning', async ({ p, click, label, check }) => {
    await click('Focus');
    await click('Start session');
    await click('Pause');
    await p.reload();
    await click('Focus');
    await check('Resume');
    await click('Resume');
    await click('Complete');
    await check('Start session')
    await click('Planner');
    await click('New task');
    await p.getByPlaceholder('Task title').fill('QA plan');
    await click('Save task');
    await p.reload();
    await click('Planner');
    await click('Tasks');
    await check('QA plan')
    await p.evaluate(()=>localStorage.setItem('dear_life_nutrition_v1','invalid'))
    await p.reload();
    await check('Nourishment cannot save');
    assert.equal(await p.evaluate(()=>localStorage.getItem('dear_life_nutrition_v1')),'invalid')
  });
  await run('backup', async ({ p, click, label, check }) => {
    await click('Journal');
    await p.locator('textarea').first().fill('QA journal');
    await click('Save entry')
    await click('Finance');
    await click('Add spending');
    await p.getByPlaceholder('e.g. Groceries & veggies').fill('QA spending');
    await p.getByPlaceholder('0',{exact:true}).first().fill('100');
    await click('Spend from wallet');
    await check('32,551')
    await p.reload();
    await click('Journal');
    await check('QA journal')
    await click('Settings');
    const download=p.waitForEvent('download');
    await click('Export JSON backup')
    const stream=await (await download).createReadStream();
    let data=''
    for await(const chunk of stream) data+=chunk
    assert.ok(JSON.stringify(JSON.parse(data)).includes('QA journal'))
    assert.ok(data.includes('QA spending'))
  });
} finally {
  await browser?.close();
  server.httpServer.close();
}
