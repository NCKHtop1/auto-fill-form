#!/usr/bin/env python3
"""Data/Ebook UI browser QA: simulated API, no real uploads or payments."""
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
pdf=b"%PDF-1.5\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n"
resources=[
 {"id":str(i),"kind":"dataset","title":title,"summary":"Dữ liệu mô phỏng gốc để thực hành phân tích; không phải khảo sát thật.",
  "subject":subject,"methodology":"Cronbach / EFA / CFA / SEM","sampleSize":samples,
  "materialKind":"synthetic","priceVnd":price,"sizeBytes":4000+samples*30,
  "ext":"csv","status":"published","createdAt":"2026-12-20T10:00:00Z"}
 for i,title,subject,samples,price in [
  (1,"SPSS · Hành vi mua sắm trực tuyến (180 mẫu mô phỏng)","SPSS",180,150000),
  (3,"SPSS · Chất lượng dịch vụ & sự hài lòng (260 mẫu mô phỏng)","SPSS",260,250000),
  (4,"SmartPLS · Chấp nhận AI trong học tập (320 mẫu mô phỏng)","SmartPLS",320,350000),
  (5,"AMOS · Trải nghiệm thương hiệu & lòng trung thành (450 mẫu mô phỏng)","AMOS",450,450000)]
]
resources[0].update({"catalogKey":"ps-spss-online-shopping-v1","groups":[["CL",4],["GT",4],["NT",4],["YD",3]],"preview":[["id","CL1"],["1","4"],["2","3"],["3","5"]]})
resources[0]["distribution"]={"CL1":[5,25,90,50,10],"CL2":[10,45,65,50,10]}
resources.append({
 "id":"2","kind":"ebook","title":"Hướng dẫn EFA miễn phí","summary":"Bài giảng do tác giả cho phép chia sẻ","subject":"SPSS",
 "methodology":"","sampleSize":None,"materialKind":"educational","priceVnd":0,
 "sizeBytes":len(pdf),"ext":"pdf","status":"published","createdAt":"2026-12-20T10:00:00Z"
})
inquiries=[]
uploads={}
counter=[5]
def setup(browser,role,width=430):
 context=browser.new_context(viewport={"width":width,"height":850},accept_downloads=True)
 page=context.new_page()
 errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 email="bennten008@gmail.com" if role=="admin" else "student@example.test"
 page.route("**/api/auth/status",lambda route:route.fulfill(status=200,content_type="application/json",body=json.dumps({"configured":True,"signedIn":True,"email":email})))
 def handler(route):
  req=route.request
  query=parse_qs(urlparse(req.url).query)
  action=query.get("action",[""])[0]
  obj=req.post_data_json if req.method=="POST" else {}
  if req.method=="POST":action=obj.get("action","")
  if action=="chunk" and req.method=="GET":
   route.fulfill(status=200,content_type="application/octet-stream",body=pdf)
   return
  response={"ok":True}
  if action=="list":
   if query.get("review")==["1"]:
    if role!="admin":
     route.fulfill(status=403,content_type="application/json",body='{"ok":false,"error":"ADMIN_ONLY"}')
     return
    rows=[r for r in resources if r["status"]!="uploading"]
   elif query.get("mine")==["1"]:
    rows=[r for r in resources if r.get("ownerEmail")==email]
   else:
    rows=[r for r in resources if r["status"]=="published"]
   kind=query.get("kind",[""])[0]
   if kind:rows=[r for r in rows if r["kind"]==kind]
   response.update({"resources":rows,"isAdmin":role=="admin"})
  elif action=="begin":
   counter[0]+=1
   rid=str(counter[0])
   uploads[rid]={"metadata":obj,"parts":[]}
   response.update({"id":rid,"chunkBytes":614400,"totalChunks":1})
  elif action=="chunk":
   uploads[obj["id"]]["parts"].append(base64.b64decode(obj["data"]))
   response.update({"id":obj["id"],"received":1,"total":1})
  elif action=="finish":
   item=uploads[obj["id"]]["metadata"]
   file_bytes=b"".join(uploads[obj["id"]]["parts"])
   assert file_bytes.startswith(b"%PDF-") or item["kind"]=="dataset"
   entry={"id":obj["id"],"kind":item["kind"],"title":item["title"],"summary":item["summary"],
    "subject":item["subject"],"methodology":item.get("methodology",""),
    "sampleSize":item.get("sampleSize"),"materialKind":item.get("materialKind","educational"),
    "priceVnd":item.get("priceVnd",0),"sizeBytes":len(file_bytes),
    "ext":item["fileName"].split(".")[-1],"status":"pending",
    "ownerEmail":email,"createdAt":"2026-12-20T11:00:00Z"}
   resources.append(entry)
   response["resource"]=entry
  elif action=="moderate":
   if role!="admin":
    route.fulfill(status=403,content_type="application/json",body='{"ok":false,"error":"ADMIN_ONLY"}')
    return
   current=next(r for r in resources if r["id"]==obj["id"])
   current["status"]=obj["status"]
   response["resource"]=current
  elif action=="inquiry":
   inquiries.append({"id":str(len(inquiries)+1),"kind":obj["kind"],"topic":obj["topic"],
    "details":obj["details"],"requester_email":email,"status":"new","resource_id":obj.get("resourceId")})
   response.update({"requestId":str(len(inquiries)),"message":"Đã gửi yêu cầu, chưa phát sinh thanh toán."})
  elif action=="inquiries":
   response["requests"]=inquiries if role=="admin" else []
  elif action=="reportTransfer":
   next(r for r in inquiries if r["id"]==obj["id"])["receiptSent" if obj.get("receiptSent") else "reported"]=True
  elif action=="myInquiries":
   response.update({"email":email,"shopEmail":"shop@example.test","bank":{"bankName":"Test","accountName":"Shop","accountNumber":"12345678"}})
   response["requests"]=[{"id":r["id"],"topic":r["topic"],"kind":r["kind"],"status":r["status"],"resourceId":r.get("resource_id"),"resourceTitle":r["topic"],"available":True,"reported":r.get("reported",False),"receiptSent":r.get("receiptSent",False),"priceVnd":150000} for r in inquiries if r["requester_email"]==email]
  elif action=="inquiryStatus":
   for r in inquiries:
    if r["id"]==obj["id"]:r["status"]=obj["status"]
  elif action=="info":
   response.update({"name":"ebook.pdf","bytes":len(pdf),"chunks":1,"ext":"pdf"})
  else:
   route.fulfill(status=400,content_type="application/json",body='{"ok":false,"error":"unknown"}')
   return
  route.fulfill(status=200,content_type="application/json",body=json.dumps(response,ensure_ascii=False))
 page.route("**/api/resources*",handler)
 page.goto(base+"/#data",wait_until="domcontentloaded")
 page.locator("#psDataGrid .ps-resource-card").first.wait_for(state="visible",timeout=14000)
 return context,page,errors
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True)
  userctx,user,ue=setup(browser,"user",430)
  assert user.locator("#psDataGrid .ps-resource-card").count()==4
  prices=[int(x.replace("đ","").replace(".","").replace("Giá bộ dữ liệu:","").strip()) for x in user.locator("#psDataGrid .ps-resource-price").all_inner_texts()]
  assert sorted(prices)==[150000,250000,350000,450000],prices
  assert user.locator("#mainNav a[href='#data']").count()==1
  assert user.locator("#mainNav a[href='#faq']").count()==0
  assert user.get_by_role("heading",name="Data có sẵn").is_visible()
  demo=user.get_by_role("link",name="Tải miễn phí bộ dữ liệu mẫu CSV (120 dòng)")
  assert demo.is_visible()
  demo_resp=user.request.get(base+demo.get_attribute("href"))
  assert demo_resp.status==200
  assert len(demo_resp.text().splitlines())==121
  assert "DV1,DV2" in demo_resp.text()
  assert user.locator("#mainNav a").all_text_contents()==["Điền form","Data & phần mềm","Kiến thức","Về PandaStudy"]
  user.locator("#psCompare summary").click()
  assert user.locator("#psCompareBody .ps-compare-row").count()==4
  user.locator("#psCompareBody button").first.click()
  assert user.locator("dialog .ps-bar").count()==5
  user.locator("dialog select").select_option("CL2")
  assert "CL2" in user.locator("dialog .ps-distribution p").inner_text()
  user.keyboard.press("Escape")
  user.locator("#psCompare summary").click()
  user.goto(base+"/#data/1")
  user.locator("dialog[open]").wait_for(timeout=6000)
  user.keyboard.press("Escape")
  user.wait_for_function("location.hash==='#data'")
  user.get_by_role("button",name="Xem mẫu").first.click()
  assert user.locator("dialog table tr").count()==4
  user.keyboard.press("Escape")
  user.locator("#psSearch").fill("mua sam")
  assert user.locator("#psDataGrid article").count()==1
  user.locator("#psSearch").fill("")
  user.on("dialog",lambda dialog:dialog.accept())
  user.get_by_role("button",name="Mua bộ dữ liệu").first.click()
  flow=user.locator(".ps-flow[open]")
  assert not inquiries
  flow.get_by_text("Kiểm tra đơn hàng").wait_for()
  flow.get_by_role("button",name="Tạo đơn",exact=False).click()
  flow.get_by_text("PSDH000001",exact=True).wait_for(timeout=6000)
  assert flow.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
  flow.get_by_role("button",name="Tôi đã chuyển khoản",exact=False).click()
  flow.get_by_text("Gửi biên lai qua email").wait_for()
  assert "shop@example.test" in flow.locator(".ps-shop-mail").get_attribute("href")
  user.reload(wait_until="domcontentloaded")
  flow.get_by_text("Gửi biên lai qua email").wait_for()
  flow.get_by_role("button",name="Tôi đã gửi biên lai",exact=False).click()
  flow.get_by_text("Chờ PandaStudy xác nhận").wait_for()
  assert not flow.get_by_text("Tải tài liệu đã mua",exact=False).count()
  flow.get_by_role("button",name="Đóng",exact=False).click()
  assert user.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  assert len(inquiries)==1
  user.goto(base+"/#ebooks",wait_until="domcontentloaded")
  user.locator("#psEbookGrid .ps-resource-card").first.wait_for(timeout=12000)
  assert not user.locator("#psEbookUploadPanel").is_visible()
  user.get_by_role("button",name="Đọc và thực hành").click()
  user.locator("#psLessonChart .ps-bar").first.wait_for(timeout=5000)
  assert "3,08" in user.locator("#psLessonChart p").inner_text()
  user.locator("#psAnswer").fill("41")
  user.locator("#psQuiz button").click()
  assert "Chính xác" in user.locator("#psFeedback").inner_text()
  adminctx,ad,ae=setup(browser,"admin",1280)
  ad.goto(base+"/#ebooks",wait_until="domcontentloaded")
  form=ad.locator("#psEbookUploadForm")
  form.locator("input[name=priceVnd]").fill("150000")
  form.locator("input[name=title]").fill("Sổ tay SPSS tự biên soạn")
  form.locator("textarea[name=summary]").fill("Tự học kiểm định và phân tích")
  form.locator("input[name=rightsStatement]").fill("Tài liệu do tác giả tự biên soạn")
  form.locator("input[name=file]").set_input_files({"name":"ebook.pdf","mimeType":"application/pdf","buffer":pdf})
  form.locator("input[name=rightsConfirmed]").check()
  form.locator("button[type=submit]").click()
  ad.get_by_text("Tài liệu đang chờ quản trị viên kiểm duyệt",exact=False).wait_for(timeout=18000)
  assert len(uploads)==1
  ad.locator("#psMyEbooks").get_by_text("Chờ duyệt").wait_for()
  assert ad.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  ad.locator("#psPendingResources").get_by_text("Sổ tay SPSS tự biên soạn",exact=False).wait_for(timeout=12000)
  assert ad.locator("#psLibraryAdmin").is_visible()
  ad.on("dialog",lambda dialog:dialog.accept())
  ad.locator("#psPendingResources").get_by_role("button",name="Duyệt đăng").click()
  ad.wait_for_function("document.querySelector('#psPendingResources').textContent.includes('Không có tài liệu')")
  user.reload(wait_until="domcontentloaded")
  user.locator("#psEbookGrid").get_by_text("Sổ tay SPSS tự biên soạn",exact=False).wait_for(timeout=12000)
  user.get_by_role("button",name="Mua Ebook").click()
  flow.get_by_role("button",name="Tạo đơn",exact=False).click()
  flow.get_by_text("PSDH000002",exact=True).wait_for(timeout=6000)
  flow.get_by_role("button",name="Đóng",exact=False).click()
  assert ad.locator("#psResourceInquiries").get_by_text("SPSS · Hành vi mua sắm trực tuyến",exact=False).count()>=1
  assert ad.locator("#psDatasetAdmin").count()==1
  ad.goto(base+"/#data",wait_until="domcontentloaded")
  assert ad.locator("#psDatasetAdmin").is_visible()
  data_nav=ad.locator('#mainNav a[href="#data"]')
  assert data_nav.is_visible()
  assert "ps-data-glow" in data_nav.evaluate("el=>getComputedStyle(el).animationName")
  assert data_nav.evaluate("el=>getComputedStyle(el).boxShadow")!="none"
  assert ad.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  ad.goto(base+"/#about",wait_until="domcontentloaded")
  ad.locator("#faq details").first.wait_for(state="visible")
  assert ad.locator("#about").is_visible()
  assert ad.locator("#faq details").count()>=7
  ad.goto(base+"/#faq",wait_until="domcontentloaded")
  ad.wait_for_function("document.body.dataset.pandaPage==='about'")
  assert ad.locator("#faq").is_visible()
  assert ad.locator('#mainNav a[href="#about"]').get_attribute("aria-current")=="page"
  user.goto(base+"/#software")
  user.locator("#psInstall select[name=program]").select_option(label="Stata")
  user.locator("#psInstall button").click()
  user.locator("#psInstallStatus").get_by_text("Đã gửi",exact=False).wait_for()
  assert inquiries[-1]["topic"]=="Hỗ trợ cài Stata"
  for tab,sel in [("custom","#psDataOrder"),("videos","#psShelfTitle"),("how","#how video"),("faq","#faq"),("data","#psDataGrid")]:
   user.goto(base+"/#"+tab)
   user.locator(sel).wait_for(state="visible",timeout=5000)
   assert user.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),tab
  user.get_by_role("button",name="Xem đối soát",exact=True).wait_for(timeout=5000)
  user.get_by_role("button",name="Xem đối soát",exact=True).click()
  flow.get_by_text("Chờ PandaStudy xác nhận").wait_for()
  inquiries[0]["status"]="fulfilled"
  user.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
  flow.get_by_text("Tài liệu đã sẵn sàng").wait_for()
  with user.expect_download() as dl:
   flow.get_by_role("button",name="Tải tài liệu đã mua",exact=False).click()
  assert dl.value.suggested_filename=="ebook.pdf"
  flow.get_by_role("button",name="Đóng",exact=False).click()
  user.locator("#psOrders .ps-resource-toolbar button").click()
  user.locator("#psDataGrid").get_by_role("button",name="Tải lại").wait_for(timeout=5000)
  user.evaluate("""()=>sessionStorage.setItem('psReturn',JSON.stringify({at:Date.now(),route:'#data/1'}))""")
  user.goto(base+"/index.html#app")
  user.locator("dialog[open]").wait_for(timeout=7000)
  assert user.url.endswith("#data/1")
  user.keyboard.press("Escape")
  ad.goto(base+"/#data")
  ad.locator(".ps-admin-filter input").wait_for(timeout=5000)
  ad.locator(".ps-admin-filter input").fill("PSDH000001")
  assert ad.locator("#psResourceInquiries .ps-resource-review:visible").count()==1
  assert not ue,ue
  assert not ae,ae
  userctx.close();adminctx.close();browser.close()
  print("PASS resources UI: catalogue, purchase request, ebook upload, review, publish and mobile")
finally:
 server.shutdown()

