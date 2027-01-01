from playwright.sync_api import sync_playwright
from pathlib import Path
import http.server, threading, functools, json, re, subprocess, sys
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':390,'height':844},locale='en-US',accept_downloads=True)
 p=context.new_page()
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('dialog',lambda dialog:dialog.accept())
 p.goto(url)
 p.locator('#save').wait_for()
 assert p.locator('html').get_attribute('lang')=='en',p.locator('body').inner_text()
 assert p.locator('#regular').inner_text()=='Primary income'
 assert 'Housing and bills' in p.locator('#rows').inner_text()
 assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
 p.locator('#income').fill('130000.25')
 assert '130' in p.locator('#remaining').inner_text()
 initial=p.evaluate("localStorage.getItem('oddmoney-v2')")
 p.locator('#language').click()
 assert p.locator('html').get_attribute('lang')=='ru'
 assert 'Жильё и счета' in p.locator('#rows').inner_text()
 assert p.evaluate("localStorage.getItem('oddmoney-v2')")==initial
 p.reload()
 assert p.locator('html').get_attribute('lang')=='ru'
 assert p.evaluate("localStorage.getItem('oddmoney-v2')")==initial
 p.locator('#language').click()
 # all main screen labels English; retain underlying default name even if opened and applied.
 assert not re.search('[А-Яа-яЁё]',p.locator('main').inner_text()),p.locator('main').inner_text()
 p.locator('#rows button').first.click()
 assert p.locator('#modalName').inner_text()=='Category'
 assert p.locator('#catName').input_value()=='Housing and bills'
 p.locator('#form .primary').click()
 assert json.loads(p.evaluate("localStorage.getItem('oddmoney-v2')"))['drafts'][0]['cats'][0]['name']=='Жильё и счета'
 # category custom name stays as entered across locale changes
 p.locator('#rows button').first.click();p.locator('#catName').fill('Custom rent')
 p.locator('#form .primary').click()
 p.locator('#fixed').click()
 assert 'Required payments' in p.locator('#modalName').inner_text()
 p.locator('#addBill').click()
 assert 'Due date' in p.locator('#bills').inner_text()
 p.locator('#bills .title').fill('Rent')
 p.locator('#bills .sum').fill('10000')
 p.locator('#form .primary').click()
 assert '120' in p.locator('#remaining').inner_text()
 p.locator('#plans').click()
 assert p.locator('#modalName').inner_text()=='Templates'
 p.locator('#planName').fill('My template')
 p.locator('#form .primary').click()
 p.locator('#goal').click()
 assert p.locator('#modalName').inner_text()=='Savings goal'
 p.locator('#goalName').fill('Trip')
 p.locator('#target').fill('50000')
 p.locator('#saved').fill('1000')
 p.locator('#contribution').fill('100')
 p.locator('#form .primary').click()
 p.locator('#save').click()
 p.locator('#historyBtn').click()
 assert p.locator('#modalName').inner_text()=='History and statistics'
 p.locator('#records details summary').first.click()
 assert 'Primary income' in p.locator('#records').inner_text()
 assert 'Custom rent' in p.locator('#records').inner_text()
 p.locator('#x').click()
 p.locator('#backup').click()
 assert p.locator('#modalName').inner_text()=='Backup and transfer'
 with p.expect_download() as info:p.locator('#csv').click()
 csv=info.value.path().read_text(encoding='utf-8-sig')
 assert '"Date";"Type";"Income"' in csv
 # Test import of English CSV in Russian on a fresh context.
 other=browser.new_context(locale='ru-RU')
 q=other.new_page();q.on('dialog',lambda d:d.accept());q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(url);q.locator('#backup').click()
 q.locator('#file').set_input_files({'name':'test.csv','mimeType':'text/csv','buffer':csv.encode()})
 q.locator('#apply').wait_for();q.locator('#apply').click()
 assert len(json.loads(q.evaluate("localStorage.getItem('oddmoney-v2')"))['records'])==1
 assert q.locator('html').get_attribute('lang')=='ru'
 # Verify English JSON export and import, plus service worker offline app reload.
 with p.expect_download() as info:p.locator('#export').click()
 data=info.value.path().read_bytes();p.locator('#x').click()
 q.locator('#backup').click();q.locator('#file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':data})
 q.locator('#apply').wait_for();q.locator('#apply').click()
 assert json.loads(q.evaluate("localStorage.getItem('oddmoney-v2')"))['goal']['saved']==1100
 p.evaluate('navigator.serviceWorker.ready')
 p.wait_for_function("() => navigator.serviceWorker.controller !== null")
 context.set_offline(True)
 p.reload();assert p.locator('#regular').inner_text()=='Primary income'
 assert p.locator('#rows').inner_text().find('Custom rent')>=0
 context.set_offline(False)
 # Switch while editing history without losing mode/data.
 p.locator('#historyBtn').click();p.locator('#records details summary').first.click();p.locator('.editRow').first.click()
 p.locator('#language').click();assert p.locator('#save').inner_text()=='Обновить запись'
 p.locator('#cancelEdit').click()
 assert not errors,errors
 print('Browser smoke passed: RU/EN, retained data and names, payment/template/goal/history, bilingual CSV import, JSON, offline, editing.')
 for width in [320,360,375,390,430,768,1024]:
  ctx=browser.new_context(viewport={'width':width,'height':900},locale='en-US')
  r=ctx.new_page();r.goto(url)
  assert r.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),width
  assert r.locator('#language').is_visible()
  r.locator('#language').click();assert r.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),width
  ctx.close()
 print('Responsive check passed at 320–1024 px in both languages.')
 # Generate reproducible promo cards from the real UI, with synthetic financial data only.
 if '--screenshots' in sys.argv:
  out=root/'promo-output';out.mkdir(exist_ok=True)
  fixture=json.loads(subprocess.check_output(['node','-e',"""const {calculate, legacy}=require('./budget.js');
const d=legacy({}); const a=d.drafts[0]; const b=d.drafts[1];
a.amount=60000; b.amount=12000;
a.bills=[{id:'bill-a',name:'Payment A',amount:15000,repeat:true,skip:false,paid:false},{id:'bill-b',name:'Payment B',amount:5000,repeat:true,skip:false,paid:false}];
d.goal={name:'',target:50000,saved:20000,link:'savings'};
const c=calculate(b);d.records=[{id:'demo-extra',mode:1,date:b.date,amount:b.amount,fixed:c.fixed,rem:c.rem,plan:b,items:b.cats.map((cat,i)=>({name:cat.name,pct:cat.pct,amount:c.amounts[i]}))}];
console.log(JSON.stringify(d));"""],cwd=root,text=True))
  for lang in ['ru','en']:
   for theme in ['dark','light']:
    state=json.loads(json.dumps(fixture));state['dark']=theme=='dark';state['goal']['name']='Отпуск' if lang=='ru' else 'Vacation'
    for i,bill in enumerate(state['drafts'][0]['bills']):bill['name']=(('Платёж ' if lang=='ru' else 'Payment ')+chr(65+i))
    ctx=browser.new_context(viewport={'width':500,'height':1000},device_scale_factor=2,locale='ru-RU' if lang=='ru' else 'en-GB')
    ctx.add_init_script(script="localStorage.setItem('oddmoney-v2',"+json.dumps(json.dumps(state,ensure_ascii=False))+");localStorage.setItem('oddmoney-language',"+json.dumps(lang)+");")
    shot=ctx.new_page();shot.goto(url)
    assert shot.locator('html').get_attribute('lang')==lang
    shot.locator('#rows button').first.wait_for()
    shot.add_style_tag(content='''html { background: #e8e3f9 !important; }
body { margin: 0 !important; padding: 24px !important; background: linear-gradient(145deg,#f6f3ff,#ded7f5) !important; }
main { width: 100% !important; max-width: 452px !important; border-radius: 25px; padding: 3px 15px 16px !important; background: var(--bg); box-shadow: 0 16px 38px #23175336; border: 1px solid var(--line); }
.action { position: static !important; padding-bottom: 0 !important; }
''')
    shot.screenshot(path=str(out/f'{lang}-main-{theme}.png'),full_page=True,animations='disabled')
    assert (out/f'{lang}-main-{theme}.png').stat().st_size>10000
    shot.locator('#goal').click()
    shot.locator('#modalName').wait_for()
    shot.screenshot(path=str(out/f'{lang}-goal-{theme}.png'),full_page=False,animations='disabled')
    assert (out/f'{lang}-goal-{theme}.png').stat().st_size>10000
    ctx.close()
  print('Generated eight RU/EN promotional previews with synthetic data.')
 browser.close()
server.shutdown()
