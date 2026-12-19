from playwright.sync_api import sync_playwright
import time,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 t.on('pageerror',lambda e: print('ERROR',e,e.stack[:400],flush=True))
 t.on('console',lambda e: print(e.text[:160],flush=True) if e.type=='error' else None)
 t.set_default_timeout(7000)
 t.goto('http://localhost:'+os.getenv('TEST_PORT','3000'))
 def snap(n):
  t.wait_for_timeout(500);t.screenshot(path='new'+n+'.png');print('screen',n,t.locator('body').inner_text()[:80],flush=True)
 def tap(s):
  print('tap',s,flush=True);t.get_by_role('button',name=s,exact=True).first.tap()
 def fill(s,x):t.locator('[aria-label="'+s+'"]').first.fill(x)
 try:
  t.wait_for_timeout(2200);snap('home');tap('Profile');tap('Sign up')
  email=str(time.time())+'@test.invalid'
  fill('Name','Sky');fill('Email',email);fill('Password','test123456');fill('Confirm password','test123456');tap('Create account');tap('Sign out');tap('Sign in');fill('Email',email);fill('Password','test123456');tap('Sign in');t.wait_for_selector('text=Edit profile')
  tap('Movies');tap('Get tickets');tap('Save movie');tap('Showtimes')
  t.locator('[aria-label*=", "]').nth(2).tap()
  tap('11:00 AM');tap('D4');snap('seats');tap('3D view');t.wait_for_timeout(2000);snap('3d');tap('Next seat');tap('Select D5')
  tap('Checkout');tap('Add Nachos');tap('Confirm booking');t.wait_for_selector('text=Your ticket');snap('pass')
  t.reload();t.wait_for_timeout(2300);tap('Tickets');t.locator('[aria-label^="Ticket "]').first.tap();tap('Cancel reservation');tap('Yes, cancel');t.wait_for_selector('text=Cancelled · Test ticket')
  print('PASSED',flush=True)
 except:
  snap('error');raise
