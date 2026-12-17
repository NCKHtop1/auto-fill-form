#!/usr/bin/env python3
"""PandaStudy support UI browser QA: mocked backend, no live messages."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright
import functools
import json
import time

ROOT = Path(__file__).resolve().parent.parent / "native"
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_address[1]}"
rows=[]
state={"online":False,"counter":0,"uploads":[],"ai_calls":0}
def next_message(role,body,attachments=None):
    state["counter"]+=1
    return {"id":state["counter"],"sender_role":role,"body":body,"attachments":attachments or [],"created_at":"2026-12-14T10:20:00.000Z"}

def page_for(browser,role,width,ai_available=True,ai_denied=False):
    context=browser.new_context(viewport={"width":width,"height":850})
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    user_email="bennten008@gmail.com" if role=="admin" else "student@example.test"
    page.route("**/api/auth/status",lambda route:route.fulfill(status=200,content_type="application/json",body=json.dumps({"configured":True,"signedIn":True,"email":user_email})))
    def api(route):
        req=route.request
        parsed=urlparse(req.url)
        params=parse_qs(parsed.query)
        data=req.post_data_json if req.method=="POST" else {}
        action=data.get("action") or params.get("action",["status"])[0]
        result={"ok":True}
        if action=="status":
            result.update({"isAdmin":role=="admin","online":state["online"],"aiAvailable":ai_available,"aiProvider":"Google Gemini","aiModel":"gemini-3.5-flash-lite","aiSupportsImages":True})
        elif action=="presence":
            if role!="admin":
                route.fulfill(status=403,content_type="application/json",body='{"ok":false,"error":"Forbidden"}')
                return
            state["online"]=data.get("active") is True
            result.update({"online":state["online"]})
        elif action=="me":
            result.update({"conversation":{"id":"1"} if rows else None,"messages":rows[:],"hasMore":False,"unread":len([m for m in rows if m["sender_role"]=="admin"]),"online":state["online"],"isAdmin":False})
        elif action=="inbox":
            result.update({"conversations":[{"id":"1","user_email":"student@example.test","unread":1,"last_message_at":"2026-12-14T10:20:00Z","last_body":rows[-1]["body"]}] if rows else [],"totalUnread":len([m for m in rows if m["sender_role"]=="user"])})
        elif action=="thread":
            result.update({"conversation":{"id":"1","user_email":"student@example.test"},"messages":rows[:],"hasMore":False})
        elif action=="send":
            attachments=[]
            for file in data.get("attachments",[]):
                state["uploads"].append(file)
                attachments.append({"id":str(len(state["uploads"])),"name":file["name"],
                                    "mime":"text/csv" if file["name"].endswith(".csv") else "image/png",
                                    "size":len(file["data"])//2})
            msg=next_message(role,data.get("message",""),attachments)
            rows.append(msg)
            result.update({"conversationId":"1","message":msg})
        elif action=="assist":
            state["ai_calls"]+=1
            if ai_denied:
                route.fulfill(status=503,content_type="application/json",
                  body=json.dumps({"ok":False,"code":"AI_PROVIDER_GEMINI_403_PERMISSION_DENIED",
                    "error":"Google Gemini API từ chối xác thực hoặc quyền sử dụng. Kiểm tra GEMINI_API_KEY."},ensure_ascii=False))
                return
            msg=next_message("ai","**1. Mình hiểu vấn đề:** lỗi nhập Excel.\n**2. Nguyên nhân có thể:** sai tên cột.\n**3. Bạn hãy kiểm tra:** so tên cột với câu hỏi, sửa ánh xạ rồi thử lại.")
            rows.append(msg)
            result.update({"model":"google/gemini-3-flash","message":msg})
        elif action=="read":
            result.update({"read":True})
        else:
            route.fulfill(status=400,content_type="application/json",body='{"ok":false,"error":"Unknown"}')
            return
        route.fulfill(status=200,content_type="application/json",body=json.dumps(result,ensure_ascii=False))
    page.route("**/api/support-chat*",api)
    page.goto(url+"/#home",wait_until="domcontentloaded")
    page.locator(".ps-support-launch").wait_for(state="visible",timeout=15000)
    return context,page,errors

try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        user_context,user,user_errors=page_for(browser,"user",390)
        assert user.locator(".ps-support-launch").is_visible()
        user.locator(".ps-support-launch").click()
        user.locator('[data-support-tab="faq"]').click()
        assert user.locator(".ps-support-faq button").count()>=10
        user.locator(".ps-support-faq button").first.click()
        assert "Bước 1" in user.locator(".ps-support-answer").inner_text()
        user.get_by_role("button",name="Tôi vẫn cần hỗ trợ").click()
        user.locator(".ps-support-compose textarea").fill("Em cần hỗ trợ nhập Excel")
        user.locator(".ps-support-send").click()
        user.wait_for_timeout(300)
        assert any(m["body"]=="Em cần hỗ trợ nhập Excel" for m in rows),rows
        assert "Em cần hỗ trợ nhập Excel" in user.locator("#psSupportChat").inner_text()
        assert user.evaluate("document.documentElement.scrollWidth <= innerWidth")
        admin_context,admin,admin_errors=page_for(browser,"admin",1280)
        admin.locator(".ps-support-launch").click()
        admin.get_by_role("button",name="Hộp thư quản trị").click()
        admin.get_by_role("button",name="student@example.test").click()
        assert "Em cần hỗ trợ nhập Excel" in admin.locator("#psSupportChat").inner_text()
        admin.locator(".ps-support-compose textarea").fill("Mình sẽ hướng dẫn bạn từng bước.")
        admin.locator(".ps-support-send").click()
        admin.wait_for_timeout(300)
        assert any(m["sender_role"]=="admin" for m in rows),rows
        user.reload(wait_until="domcontentloaded")
        user.locator(".ps-support-launch").wait_for(state="visible")
        assert "Quản trị viên online" in user.locator(".ps-support-launch").inner_text()
        user.locator(".ps-support-launch").click()
        user.get_by_role("button",name="Chat quản trị viên").click()
        user.locator("#psSupportChat").get_by_text("Mình sẽ hướng dẫn bạn từng bước.", exact=False).wait_for(state="visible", timeout=12000)
        # Upload CSV and request detailed AI diagnosis. All network operations are mocked.
        user.locator("#psSupportFileInput").set_input_files({"name":"data.csv","mimeType":"text/csv","buffer":b"column,value\nA,7\n"})
        assert user.locator(".ps-support-file-chip").count()==1
        user.locator(".ps-support-compose textarea").fill("Mình tải CSV nhưng tên cột không khớp")
        user.locator(".ps-support-ask-ai").click()
        user.locator("#psSupportChat").get_by_text("Mình hiểu vấn đề:",exact=False).wait_for(state="visible",timeout=12000)
        assert state["ai_calls"]==1
        assert len(state["uploads"])==1
        assert state["uploads"][0]["name"]=="data.csv"
        assert "column,value" in state["uploads"][0].get("preview","")
        assert user.locator(".ps-support-ai-bubble").count()==1
        # Paste a screenshot into the chat input (no native file picker needed).
        user.locator(".ps-support-compose textarea").evaluate("""el => {
           const data=new DataTransfer();
           data.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10])],"anh-loi.png",{type:"image/png"}));
           el.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,bubbles:true,cancelable:true}));
        }""")
        assert user.locator(".ps-support-file-chip").count()==1
        user.locator(".ps-support-compose textarea").fill("Ảnh chụp lỗi")
        user.locator(".ps-support-send").click()
        user.locator("#psSupportChat").get_by_text("Ảnh chụp lỗi",exact=False).wait_for(state="visible",timeout=12000)
        assert len(state["uploads"])==2
        assert state["uploads"][1]["name"].startswith("anh-dan-")
        assert state["uploads"][1]["name"].endswith(".png")
        # User previously uploaded a screenshot and their input is now empty:
        # Hỏi AI should analyze the previous message instead of silently ignoring the click.
        before_ai=state["ai_calls"]
        before_rows=len([r for r in rows if r["sender_role"]=="user"])
        user.locator(".ps-support-compose textarea").fill("")
        user.locator(".ps-support-ask-ai").click()
        user.wait_for_function("window.performance.now()>0")  # Let the mocked request settle.
        user.locator(".ps-support-ai-bubble").nth(1).wait_for(state="visible",timeout=12000)
        assert state["ai_calls"]==before_ai+1
        assert len([r for r in rows if r["sender_role"]=="user"])==before_rows
        # A long pasted filename must retain its extension and never widen the widget.
        payload=bytes([137,80,78,71,13,10,26,10])+b'A'*48
        user.locator("#psSupportFileInput").set_input_files({
          "name":"A"*240+".png","mimeType":"image/png","buffer":payload
        })
        assert user.locator(".ps-support-file-chip").count()==1
        assert len(user.locator(".ps-support-file-chip").inner_text())<110
        assert user.locator(".ps-support-panel").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
        user.locator(".ps-support-compose textarea").fill("File ảnh này có lỗi gì?")
        user.locator(".ps-support-send").click()
        user.locator("#psSupportChat").get_by_text("File ảnh này có lỗi gì?",exact=False).wait_for(state="visible",timeout=12000)
        assert state["uploads"][-1]["name"].endswith(".png")
        assert len(state["uploads"][-1]["name"])<140
        assert user.locator(".ps-support-panel").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
        # Admins can request AI on a message THEY wrote without forwarding user files.
        assert admin.locator(".ps-support-ask-ai").is_visible()
        admin.locator(".ps-support-compose textarea").fill("Các bước xử lý lỗi vừa rồi?")
        admin.locator(".ps-support-ask-ai").click()
        admin.wait_for_function("document.querySelectorAll('#psSupportChat .ps-support-ai-bubble').length >= 3",timeout=12000)
        assert state["ai_calls"]==before_ai+2
        # Production-like case: no direct provider API key is configured. AI button must
        # NOT be disabled or silently ignore a click, and no AI call is sent.
        offline_context,offline,offline_errors=page_for(browser,"user",390,ai_available=False)
        offline.locator(".ps-support-launch").click()
        offline.get_by_role("button",name="Chat quản trị viên").click()
        offline.locator(".ps-support-compose textarea").wait_for(state="visible",timeout=12000)
        assert offline.locator(".ps-support-ask-ai").is_enabled()
        assert offline.locator("#psSupportAIState").is_visible()
        offline_ai_before=state["ai_calls"]
        offline.locator(".ps-support-ask-ai").click()
        offline.get_by_text("Panda AI chưa được cấu hình API key",exact=False).wait_for(state="visible",timeout=12000)
        assert state["ai_calls"]==offline_ai_before
        # Uploading a data file and regular chat must STILL work without AI.
        file_before=len(state["uploads"])
        offline.locator("#psSupportFileInput").set_input_files({
          "name":"kiem-tra.csv","mimeType":"text/csv","buffer":b"column,value\nA,1\n"
        })
        offline.locator(".ps-support-compose textarea").fill("Kiểm tra upload khi AI chưa kích hoạt")
        offline.locator(".ps-support-send").click()
        offline.get_by_text("Kiểm tra upload khi AI chưa kích hoạt",exact=False).wait_for(state="visible",timeout=12000)
        assert len(state["uploads"])==file_before+1
        assert state["uploads"][-1]["name"]=="kiem-tra.csv"
        assert offline.locator(".ps-support-panel").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
        admin_off_context,admin_off,admin_off_errors=page_for(browser,"admin",1280,ai_available=False)
        admin_off.locator(".ps-support-launch").click()
        admin_off.get_by_role("button",name="Hộp thư quản trị").click()
        admin_off.get_by_role("button",name="student@example.test").click()
        admin_off.locator(".ps-support-compose textarea").wait_for(state="visible",timeout=12000)
        assert admin_off.locator(".ps-support-ask-ai").is_enabled()
        assert admin_off.locator(".ps-support-ai-setup-link").is_visible()
        admin_off.locator(".ps-support-ask-ai").click()
        admin_off.locator(".ps-support-compose-error").get_by_text("Panda AI chưa có API key",exact=False).wait_for(state="visible",timeout=12000)
        assert state["ai_calls"]==offline_ai_before
        assert not offline_errors,offline_errors
        assert not admin_off_errors,admin_off_errors
        admin_off_context.close()
        offline_context.close()
        # If the API key is configured but the provider rejects permission
        # with 403, show the backend's explanation without swallowing the error.
        denied_context,denied,denied_errors=page_for(browser,"user",390,ai_available=True,ai_denied=True)
        denied.locator(".ps-support-launch").click()
        denied.get_by_role("button",name="Chat quản trị viên").click()
        denied.locator(".ps-support-compose textarea").fill("Tại sao nhập Excel không được?")
        calls_before=state["ai_calls"]
        denied.locator(".ps-support-ask-ai").click()
        denied.get_by_text("Google Gemini API từ chối xác thực",exact=False).wait_for(state="visible",timeout=12000)
        assert state["ai_calls"]==calls_before+1
        assert denied.locator(".ps-support-ask-ai").is_enabled()
        assert denied.locator(".ps-support-send").is_enabled()
        assert not denied_errors,denied_errors
        denied_context.close()
        assert not user_errors,user_errors
        assert not admin_errors,admin_errors
        print("PASS PandaStudy support widget: FAQ, chat, admin reply, online presence and mobile")
        admin_context.close()
        user_context.close()
        browser.close()
finally:
    server.shutdown()
