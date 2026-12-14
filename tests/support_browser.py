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
state={"online":False,"counter":0}
def next_message(role,body):
    state["counter"]+=1
    return {"id":state["counter"],"sender_role":role,"body":body,"created_at":"2026-12-14T10:20:00.000Z"}

def page_for(browser,role,width):
    context=browser.new_context(viewport={"width":width,"height":850})
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    user_email="trangnguyen11850@gmail.com" if role=="admin" else "student@example.test"
    page.route("**/api/auth/status",lambda route:route.fulfill(status=200,content_type="application/json",body=json.dumps({"configured":True,"signedIn":True,"email":user_email})))
    def api(route):
        req=route.request
        parsed=urlparse(req.url)
        params=parse_qs(parsed.query)
        data=req.post_data_json if req.method=="POST" else {}
        action=data.get("action") or params.get("action",["status"])[0]
        result={"ok":True}
        if action=="status":
            result.update({"isAdmin":role=="admin","online":state["online"]})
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
            msg=next_message(role,data.get("message",""))
            rows.append(msg)
            result.update({"conversationId":"1","message":msg})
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
        assert not user_errors,user_errors
        assert not admin_errors,admin_errors
        print("PASS PandaStudy support widget: FAQ, chat, admin reply, online presence and mobile")
        admin_context.close()
        user_context.close()
        browser.close()
finally:
    server.shutdown()
