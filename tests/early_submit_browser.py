#!/usr/bin/env python3
"""Early-Submit Form planner browser regression, fully mocked, no real Google writes."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import functools,json
root=Path(__file__).resolve().parent.parent/"native"
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_address[1]}"
form_url="https://docs.google.com/forms/d/AbCdEfG123456/edit"
form={
 "id":"AbCdEfG123456","title":"Khảo sát đã có nhánh nộp sớm","description":"Chỉ mô phỏng",
 "accessMode":"public","collectsEmail":None,"responseCount":None,
 "acceptingResponses":True,"pageCount":2,"pageHistory":"0,1",
 "unsupportedNavigation":False,"hasEarlySubmit":True,"supportedCount":2,"unsupportedCount":1,
 "navigation":{"pageIds":[100,200],"sections":[{"id":100,"after":-2},{"id":200,"after":-3}],
    "questionRoutes":{"101":{"Có":-2,"Không":-3}}},
 "questions":[
 {"id":"101","index":0,"title":"Bạn có phải sinh viên?","helpText":"","required":True,
   "supported":True,"options":["Có","Không"],"type":"multiple_choice","entryIds":["400"],"pageIndex":0},
 {"id":"102","index":1,"title":"Bạn học ngành nào?","helpText":"","required":True,
   "supported":True,"options":[],"type":"short_text","entryIds":["401"],"pageIndex":1},
 {"id":"103","index":2,"title":"Hãy tải tệp xác nhận sinh viên","helpText":"","required":True,
   "supported":False,"options":[],"type":"file_upload","entryIds":[],"pageIndex":1}
 ]
}
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True)
  ctx=browser.new_context(viewport={"width":1150,"height":820})
  page=ctx.new_page()
  errors=[];posted=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.route("**/api/auth/status",lambda r:r.fulfill(status=200,content_type="application/json",
   body=json.dumps({"configured":True,"signedIn":True,"email":"qa@example.test"})))
  page.route("**/api/qa-status**",lambda r:r.fulfill(status=200,content_type="application/json",
   body=json.dumps({"ok":True,"canSend":True,"configured":True,"signedIn":True,"formAllowed":True,
   "admin":True,"earlySubmitSupported":True,"reasons":[]})))
  def bridge(route):
   req=route.request.post_data_json;name=req.get("name")
   if name=="importOwnedForm":response=form
   elif name=="validatePlan":
    records=req["args"][1]
    rows=[]
    for idx,item in enumerate(records):
     ans=item.get("answers",item)
     correct=ans.get("101")=="Không" and "102" not in ans and "103" not in ans
     rows.append({"index":idx+1,"valid":correct,"issues":[] if correct else ["Nhánh không đúng"]})
    response={"valid":all(r["valid"] for r in rows),"total":len(rows),
      "invalid":sum(not r["valid"] for r in rows),"results":rows}
   elif name=="getBillingProfile":response={"configured":True,"billingEnabled":False,"availableCredits":100}
   elif name=="getScheduledQaRuns":response=[]
   else:
    route.fulfill(status=400,content_type="application/json",body='{"error":"unmocked"}');return
   route.fulfill(status=200,content_type="application/json",body=json.dumps(response,ensure_ascii=False))
  page.route("**/api/bridge",bridge)
  page.route("**/api/qa-verify",lambda r:r.fulfill(status=200,content_type="application/json",
   body=json.dumps({"ok":True,"count":5+len(posted),"source":"google-sheet-public-csv","note":"mock"})))
  def submit(route):
   item=route.request.post_data_json
   assert item["confirmedTestOnly"] is True
   assert item["answers"].get("101")=="Không"
   assert "102" not in item["answers"] and "103" not in item["answers"]
   posted.append(item)
   route.fulfill(status=200,content_type="application/json",
    body=json.dumps({"ok":True,"status":"page-confirmed","receivedAt":"2026-12-20T15:00:00Z","note":"Mock Google confirmation"}))
  page.route("**/api/qa-submit",submit)
  page.goto(url+"/#app",wait_until="domcontentloaded")
  page.locator("#formUrl").fill(form_url)
  page.locator("#importFormBtn").click()
  page.locator("#questionList .question-card").first.wait_for(timeout=14000)
  page.locator('.generator-mode[value="fixed"]').first.check()
  page.locator(".fixed-select").first.select_option(label="Không")
  page.locator("#responseCount").fill("1")
  page.locator("#buildPlanBtn").click()
  page.wait_for_function("window.PandaStudyQA?.getRows()?.length===1",timeout=14000)
  row=page.evaluate("window.PandaStudyQA.getRows()[0]")
  assert row["answers"]=={"101":"Không"},row
  page.locator("#validatePlanBtn").click()
  page.locator("#planTableBody .status-chip.success").first.wait_for(state="visible",timeout=15000)
  assert not errors,errors
  page.locator("#qaSheetUrl").fill("https://docs.google.com/spreadsheets/d/1T_gGTt8xFY_-Jylbm_Di-90J69BdNsElyv2lLNaiks8/edit")
  page.locator("#qaConsent").check()
  page.wait_for_function("document.getElementById('qaRunStartOne').disabled===false",timeout=12000)
  page.locator("#qaRunStartOne").click()
  page.wait_for_function("document.getElementById('qaRunCounters').textContent.includes('Đã nhận: 1')",timeout=15000)
  assert len(posted)==1
  assert page.locator("#planTableBody").get_by_text("Đã gửi",exact=False).count()>0
  assert not errors,errors
  ctx.close();browser.close()
  print("PASS Early Submit: generated No branch skips required later sections, validates and dispatches only QA fields")
finally:
 server.shutdown()
