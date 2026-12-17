const {chromium}=require('playwright-core');const Q=require('qrcode');const fs=require('fs');const path=require('path');
const [,,D,S]=process.argv;const {SCANNER_URL}=require(D+'/form/patch.js');
const GOOD='ABCDEFGHIJKLMN2611000947XYZ', BAD='https://example.com/not-a-car';
function y4m(text,file){const W=640,H=480,q=Q.create(text).modules,n=q.size,s=Math.floor(260/n),ox=(W-n*s)>>1,oy=(H-n*s)>>1;const Y=Buffer.alloc(W*H,225);for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.get(y,x))for(let a=0;a<s;a++)Y.fill(25,(oy+y*s+a)*W+ox+x*s,(oy+y*s+a)*W+ox+x*s+s);const C=Buffer.alloc(W*H/2,128);const f=Buffer.concat([Buffer.from('FRAME\n'),Y,C]);fs.writeFileSync(file,Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`),f,f,f]))}
const UC='https://n-abc123-0lu-script.googleusercontent.com';
const mock=`<script>window.calls=[];window.google={script:{run:new Proxy({},{get(){return undefined}})}};(function(){function mk(){const o={_s:null,withSuccessHandler(f){o._s=f;return o},withFailureHandler(){return o},searchOrder(n){calls.push(['searchOrder',n]);const s=o._s;setTimeout(()=>s&&s('ﾎﾞﾃﾞｨｺｰﾃｨﾝｸﾞ(L)'),50)},onScan(...a){calls.push(['onScan',...a]);const s=o._s;setTimeout(()=>s&&s(),100)}};return o}Object.defineProperty(google.script,'run',{get:mk})})()</script>`;
const allow="accelerometer *; autoplay *; clipboard-read *; clipboard-write *; fullscreen *; geolocation *";
const sb="allow-downloads allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-top-navigation-by-user-activation allow-storage-access-by-user-activation";
async function env(video,perm){const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+video]});
 const c=await b.newContext({viewport:{width:390,height:800},permissions:[]});if(perm)await c.grantPermissions(['camera'],{origin:new URL(SCANNER_URL).origin});
 const html=(r,body)=>r.fulfill({contentType:'text/html; charset=utf-8',body});
 await c.route('**/*',r=>{const u=r.request().url().split('#')[0];
  if(u.startsWith('https://script.google.com/'))return html(r,`<iframe src="${UC}/outer" allow="${allow}" sandbox="${sb}" style="width:100%;height:780px;border:0"></iframe>`);
  if(u===UC+'/outer')return html(r,`<iframe src="/panel" allow="${allow}" style="width:100%;height:760px;border:0"></iframe>`);
  if(u===UC+'/panel')return html(r,mock+fs.readFileSync(S+'/form_new.html','utf8'));
  if(u.includes('unpkg.com'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(S+'/lib/238.js')});
  if(u.startsWith(SCANNER_URL)){const f=u.slice(SCANNER_URL.length)||'index.html';const p=path.join(D,'docs',f);return fs.existsSync(p)?r.fulfill({path:p}):r.fulfill({status:404})}
  return r.abort()});
 const pg=await c.newPage();const errs=[];c.on('page',p=>p.on('pageerror',e=>errs.push(e.message)));pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('https://script.google.com/exec');const f=pg.frameLocator('iframe').frameLocator('iframe');await f.locator('#btn').waitFor();await pg.waitForLoadState('load');const fr=pg.frames().find(x=>x.url()===UC+'/panel');await fr.waitForLoadState('load');return {b,c,pg,f,fr,errs}}
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'OK ':'NG ')+n+' '+x)};
(async()=>{y4m(GOOD,S+'/good.y4m');y4m(BAD,S+'/bad.y4m');await Q.toFile(S+'/photo.png',GOOD,{width:700});
 {const {b,c,pg,f,fr,errs}=await env(S+'/good.y4m',true);
  ok('枠の中はカメラ禁止のまま',!(await fr.evaluate(()=>document.featurePolicy.allowsFeature('camera'))));
  await pg.screenshot({path:S+'/shot_form.png'});
  for(const i of [1,2]){const t=Date.now();const [p]=await Promise.all([c.waitForEvent('page'),f.locator('#qr-live').click()]);if(i===1)setTimeout(()=>p.screenshot({path:S+'/shot_scan.png'}).catch(()=>{}),700);
   await p.waitForEvent('close',{timeout:20000}).then(()=>ok(i+'回目 読み取り後に自動で閉じる',true,(Date.now()-t)+'ms')).catch(async()=>{ok(i+'回目 自動で閉じる',false,await p.locator('#message').innerText())});
   await pg.waitForTimeout(300);const n=await f.locator('#scanned-number').innerText();ok(i+'回目 番号と受注メニューが入る',n.includes('2611000947')&&n.includes('ｺｰﾃｨﾝｸﾞ'),JSON.stringify(n));
   await f.locator('#person').selectOption({index:1});await f.locator('#coating').selectOption({index:2});await f.locator('#btn').click();await f.getByText('を送信しました。').waitFor();
   const calls=await fr.evaluate(()=>window.calls);const l=calls[calls.length-1];ok(i+'回目 送信',l[0]==='onScan'&&l[1]===2611000947,JSON.stringify(l))}
  await f.locator('#qr-file').setInputFiles(S+'/photo.png');await pg.waitForTimeout(2500);ok('予備の写真読み取り',(await f.locator('#scanned-number').innerText()).includes('2611000947'));
  await fr.evaluate(()=>{window.before=calls.length;window.postMessage({type:'coating-qr',number:'9999999999'},'*')});await pg.waitForTimeout(300);ok('関係ない画面からの番号は無視',!(await f.locator('#scanned-number').innerText()).includes('9999999999'));
  ok('画面のエラーなし',errs.length===0,errs.join(' / '));await b.close()}
 {const {b,c,f}=await env(S+'/bad.y4m',true);const [p]=await Promise.all([c.waitForEvent('page'),f.locator('#qr-live').click()]);await p.waitForTimeout(4000);const m=await p.locator('#message').innerText();ok('違うQRコード',m.includes('車両のQRコードではない')&&!p.isClosed(),JSON.stringify(m));ok('番号は入らない',(await f.locator('#scanned-number').innerText())==='なし');await b.close()}
 {const {b,c,f}=await env(S+'/good.y4m',false);const [p]=await Promise.all([c.waitForEvent('page'),f.locator('#qr-live').click()]);await p.waitForTimeout(3000);ok('カメラ不許可の案内',(await p.locator('#message').innerText()).includes('許可'),JSON.stringify(await p.locator('#message').innerText()));
  const d=await c.newPage();await d.goto(SCANNER_URL);await d.waitForTimeout(800);ok('直接開いたときの案内',(await d.locator('#message').innerText()).includes('ボタンから開いて'));await b.close()}
 console.log(bad?'失敗 '+bad+'件':'すべて成功')})().catch(e=>{console.error(e);process.exit(1)});
