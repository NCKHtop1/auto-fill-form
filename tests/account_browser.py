#!/usr/bin/env python3
"""Check account UX against simulated APIs. No orders or payments are submitted."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs,urlparse
from playwright.sync_api import sync_playwright
import functools,json,base64
ROOT=Path(__file__).resolve().parent.parent/"native"
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
base="http://127.0.0.1:"+str(server.server_address[1])
import os
email='student@example.test'
profile=dict(signedIn=True, user=dict(id='1',email=email), billingEnabled=True, configured=True,
             purchasesEnabled=True, availableCredits=637, unitPriceVnd=500,
             topupPackages=[dict(id='popular',name='Phổ biến',credits=100,priceVnd=45000,listPriceVnd=50000,discountPercent=10,popular=True),
                            dict(id='pro',name='Chuyên sâu',credits=500,priceVnd=200000,listPriceVnd=250000,discountPercent=20)],
             promotionGrants=[dict(id='promo',name='Trải nghiệm',credits=15,grantedAt='2026-12-19')])
order=dict(id='2',kind='buy',topic='SPSS · Hành vi mua sắm',resourceId='1',status='new',reported=True,available=True,priceVnd=150000,createdAt='2026-12-19')
requests=[order]
orders=[dict(id='10',orderCode='PD00010',quantity=100,amountVnd=45000,status='approved',createdAt='2026-12-20')]
writes=[]
fail=False
def api(route):
 req=route.request
 if req.method!='GET':writes.append(req.url)
 action=parse_qs(urlparse(req.url).query).get('action',[''])[0]
 if fail and action=='orders':
  route.fulfill(status=503,json=dict(ok=False))
  return
 data={'profile':profile,'orders':dict(orders=orders),'myInquiries':dict(requests=requests,email=email,shopEmail='shop@example.test')}.get(action,dict(signedIn=True,configured=True,email=email,resources=[]))
 route.fulfill(json=dict(ok=True,**data))
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
  page=browser.new_page(viewport=dict(width=1440,height=850))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page.route('**/api/**',api)
  page.on('pageerror',lambda e:print(e))
  page.set_default_timeout(4000)
  page.goto(base)
  bar=page.locator('.pb-account-bar')
  hub=page.locator('.pb-hub')
  bar.wait_for()
  assert '637' in bar.inner_text()
  for width in [1440,390,320]:
   page.set_viewport_size(dict(width=width,height=800))
   assert bar.evaluate('e=>e.scrollWidth<=e.clientWidth')
   bar.get_by_text('Đơn hàng').click()
   hub.get_by_text('Gửi biên lai',exact=True).click()
   page.locator('.ps-flow[open]').get_by_text('Gửi biên lai qua email').wait_for()
   page.keyboard.press('Escape')
   page.locator('.nav-actions button').click()
   hub.get_by_text('Chi tiết').click()
   page.locator('.pb-modal').get_by_text('PD00010',exact=False).first.wait_for()
   page.locator('.pb-close').click()
   bar.get_by_text('Ưu đãi').click()
   assert 'Đã cộng +15' in hub.inner_text() and '50.000 đ' in hub.inner_text()
   assert hub.evaluate('e=>e.scrollWidth<=e.clientWidth')
   hub.get_by_text('Chọn gói').last.click()
   page.locator('.pb-package-card.is-selected').get_by_text('Chuyên sâu',exact=False).first.wait_for()
   page.locator('.pb-close').click()
   print(width,'passed')
  bar.get_by_text('Đơn hàng').click()
  receipt=hub.get_by_text('Gửi biên lai',exact=True)
  receipt.wait_for()
  order['status']='fulfilled'
  receipt.click()
  page.get_by_text('Tải tài liệu đã mua',exact=True).first.wait_for()
  page.keyboard.press('Escape')
  orders.extend([dict(orders[0],id=str(i)) for i in range(20,24)])
  bar.get_by_text('Đơn hàng').click()
  hub.get_by_label('Lọc loại đơn').select_option('Nạp phiếu')
  assert hub.locator('article').count()==5
  fail=True
  hub.get_by_text('Làm mới').click()
  hub.get_by_text('Chưa tải được lịch sử nạp.').wait_for()
  assert 'Tải tài liệu' in hub.inner_text()
  page.keyboard.press('Escape')
  fail=False
  requests.clear()
  orders.clear()
  bar.get_by_text('Đơn hàng').click()
  hub.get_by_text('Tải CSV mẫu').wait_for()
  profile.update(signedIn=False,user=None)
  page.evaluate('PandaBilling.refresh()')
  assert not hub.is_visible() and not bar.is_visible()
  assert not writes,writes
finally:
 server.shutdown()
