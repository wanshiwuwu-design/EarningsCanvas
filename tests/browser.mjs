import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const require=createRequire(path.resolve('.qa/package.json'));
const {chromium}=require('playwright-core');
const {build}=require('esbuild');
const out=await build({stdin:{contents:'import {createRoot} from "react-dom/client";import Home from "./app/page";createRoot(document.getElementById("root")).render(<Home/>);',resolveDir:process.cwd(),loader:'tsx'},nodePaths:[path.resolve('.qa/node_modules')],jsx:'automatic',bundle:true,minify:true,write:false,define:{'process.env.NODE_ENV':'"production"'}});
const browser=await chromium.launch({executablePath:execFileSync('which',['google-chrome']).toString().trim(),headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(7000);
 const host='https://fixture.test';
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin!==host)return route.abort();
  const key=u.pathname;
  if(key==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+readFileSync('app/globals.css','utf8')+'</style></head><body><div id="root"></div><script src="/ui.js"></script></body></html>'});
  if(key==='/ui.js')return route.fulfill({contentType:'application/javascript',body:out.outputFiles[0].text});
  if(key.startsWith('/logos/'))return route.fulfill({path:'public'+key});
  if(key==='/earnings/manifest.json')return route.fulfill({path:'feed/manifest.json',contentType:'application/json'});
  return route.abort();
 });
 await page.goto(host);
 await page.waitForSelector('.company');
 assert.equal(await page.locator('.company').count(),12);
 assert.equal(await page.locator('.metric').count(),4);
 await page.getByRole('button',{name:/英伟达/}).click();
 await page.getByText('近 20 季',{exact:true}).click();
 await page.getByText('数据明细',{exact:true}).click();
 assert.equal(await page.locator('tbody tr').count(),20);
 await page.getByText('利润流向',{exact:true}).click();
 await page.getByTestId('edit-layout-button').click();
 await page.getByTestId('element-layer-select').selectOption({index:2});
 await page.getByTestId('edit-layout-button').click();
 const [png]=await Promise.all([page.waitForEvent('download'),page.getByTestId('export-button').click()]);
 const bytes=readFileSync(await png.path());
 assert.equal(bytes.readUInt32BE(16),1920);assert.equal(bytes.readUInt32BE(20),1080);
 console.log('PNG bytes:',bytes.length);
 await page.getByText('年度',{exact:true}).click();
 await page.getByText('财务趋势',{exact:true}).click();
 for(const width of [1440,1120,1024,768,390,360]){
  await page.setViewportSize({width,height:850});
  const m=await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('.canvas-frame.visible canvas').clientWidth]);
  console.log('Viewport / document / chart',width,...m);
  assert.ok(m[0]<=width&&m[1]>0);
 }
 await page.getByTestId('company-select').selectOption('tsm');
 await page.getByText('季度',{exact:true}).click();
 await page.getByTestId('quarter-start-select').selectOption({index:0});
 assert.match(await page.locator('.unit').innerText(),/新台币/);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
