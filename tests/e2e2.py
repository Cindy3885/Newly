import datetime, json, sys, re
from playwright.sync_api import sync_playwright
URL="http://localhost:8765/index.html?backend=local"
today=datetime.date.today(); lmp=(today-datetime.timedelta(weeks=22,days=3)).isoformat()
errs=[]; fails=[]
def check(c,m):
    print(("PASS " if c else "FAIL ")+m)
    if not c: fails.append(m)
def signup(pg,name="Thandi",email="t@example.com"):
    pg.goto(URL); pg.wait_for_selector("form[data-form=signin]"); pg.click("text=Create a free account")
    pg.fill("#sn",name); pg.fill("#se",email); pg.fill("#sp","longenough1"); pg.click("form[data-form=signup] button[type=submit]")
    pg.wait_for_selector("form[data-form=ob0]"); pg.click("form[data-form=ob0] button[type=submit]")
    pg.fill("#od",lmp); pg.click("form[data-form=ob1] button[type=submit]"); pg.check("input[name=agree]"); pg.click("form[data-form=ob2] button[type=submit]"); pg.wait_for_selector(".hero")
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block"); pg=ctx.new_page()
    pg.on("pageerror",lambda e: errs.append(str(e)))
    ai_calls=[]
    # enable AI endpoint by rewriting config.js, and mock the AI service
    def cfg(route):
        r=route.fetch(); route.fulfill(response=r, body=r.text().replace('endpoint: "",','endpoint: "https://doula.test/ask",'))
    pg.route("**/js/config.js",cfg)
    mode={"v":"ok"}
    def ai(route):
        req=route.request; ai_calls.append({"auth":req.headers.get("authorization"),"body":json.loads(req.post_data)})
        if req.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*"})
        if mode["v"]=="ok": route.fulfill(status=200,headers={"access-control-allow-origin":"*","content-type":"application/json"},body=json.dumps({"reply":"Small meals help <b>a lot</b>. Ask your provider."}))
        elif mode["v"]=="quota": route.fulfill(status=429,headers={"access-control-allow-origin":"*","content-type":"application/json"},body='{"error":"quota"}')
        else: route.fulfill(status=502,headers={"access-control-allow-origin":"*","content-type":"application/json"},body='{"error":"x"}')
    pg.route("https://doula.test/**",ai)
    signup(pg)
    # --- pregnancy sub pages
    pg.goto(URL+"#/pregnancy/guide"); pg.wait_for_selector(".week-grid")
    check(pg.locator(".week-grid .chip").count()==42,"42 weeks listed")
    pg.click("text=Go to my week"); pg.wait_for_selector("text=Practical tip")
    check("Week 22" in pg.inner_text("h1"),"week page for my week")
    check("Get medical help straight away" in pg.inner_text("main") and "10177" in pg.inner_text("main"),"warning signs + emergency numbers on week page")
    pg.click("a[aria-label='Next week']"); pg.wait_for_selector("h1:has-text('Week 23')"); check(True,"next week nav")
    pg.goto(URL+"#/pregnancy/symptoms"); pg.wait_for_selector("text=Common symptoms"); pg.click("text=Heartburn and indigestion"); pg.wait_for_selector("text=Get urgent help if")
    check("Never assume" in pg.inner_text("main") or "not a diagnosis" in pg.inner_text("main"),"symptom page safety note")
    pg.goto(URL+"#/pregnancy/nutrition"); pg.wait_for_selector("text=Foods and substances"); check("Alcohol" in pg.inner_text("main") and "Do not start, stop or change" in pg.inner_text("main"),"nutrition + medication notice")
    pg.goto(URL+"#/pregnancy/birth"); pg.wait_for_selector("text=What to pack"); check("clinic card" in pg.inner_text("main") and "may need to change" in pg.inner_text("main"),"birth prep content")
    pg.goto(URL+"#/pregnancy/partner"); pg.wait_for_selector("text=During labour"); check(True,"partner page")
    # appointments + contacts
    pg.goto(URL+"#/pregnancy/appointments"); pg.click("text=Add >> nth=0"); pg.wait_for_selector("form[data-form=event]")
    pg.fill("#et","Check-up"); pg.fill("#ed",(today+datetime.timedelta(days=4)).isoformat()); pg.fill("#en","Ask about scan"); pg.click("form[data-form=event] button[type=submit]"); pg.wait_for_selector("dialog",state="detached")
    check("Check-up" in pg.inner_text("main"),"appointment listed")
    pg.click("text=Add >> nth=1"); pg.wait_for_selector("dialog form"); pg.fill("#f_name","Dr Naidoo"); pg.fill("#f_phone","+27 11 555 0100"); pg.click("dialog button[type=submit]"); pg.wait_for_selector("dialog",state="detached")
    check(pg.locator("a[href='tel:+27115550100']").count()==1,"contact with tel link")
    # --- labour timer
    pg.goto(URL+"#/pregnancy/labour"); pg.wait_for_selector("text=Contraction timer")
    check("Never use contraction timings alone" in pg.inner_text("main"),"labour safety notice")
    for i in range(3):
        pg.click("text=Contraction started"); pg.wait_for_timeout(1300); pg.click("text=Contraction ended"); pg.wait_for_selector("text=Contraction started")
        pg.wait_for_timeout(300)
    check("3" in pg.inner_text(".stat-row"),"3 contractions recorded")
    check(pg.locator("section .list li").count()>=3,"contraction log rows")
    pg.click("text=Contraction started"); pg.wait_for_timeout(1700); live=pg.inner_text("#ct-live"); check(live not in ("0:00",),"live timer runs: "+live)
    pg.reload(); pg.wait_for_selector("text=Contraction ended"); check(True,"running timer survives reload")
    pg.click("text=Contraction ended"); pg.wait_for_selector("text=Contraction started")
    pg.screenshot(path="/home/claude/build/m2-labour.png",full_page=True)
    pg.once("dialog",lambda d:d.accept()); pg.click("text=Clear the log"); pg.wait_for_selector("text=Nothing recorded yet"); check(True,"log cleared")
    # --- doula with AI
    pg.goto(URL+"#/doula"); pg.wait_for_selector("form[data-form=doula-ack]")
    check("not liable" in pg.inner_text("main") and "10177" in pg.inner_text("main"),"liability + emergency disclaimer gate before first use")
    pg.click("form[data-form=doula-ack] button[type=submit]"); check("tick the box" in pg.inner_text("form[data-form=doula-ack] [data-error]"),"cannot continue without agreeing")
    pg.check("input[name=agree]"); pg.click("form[data-form=doula-ack] button[type=submit]"); pg.wait_for_selector("form[data-form=doula]")
    check("I am an AI assistant" in pg.inner_text("main"),"AI disclosure shown")
    pg.fill("#dq","I have heartburn at night"); pg.press("#dq","Enter") if False else pg.click("form[data-form=doula] button[type=submit]")
    pg.wait_for_selector(".msg.bot:has-text('Small meals help')")
    check("<b>" in pg.inner_text(".msg.bot") ,"AI reply is escaped (shown as text, not HTML)")
    call=ai_calls[-1]; check(call["auth"]=="Bearer dev-token","token sent")
    sent=json.dumps(call["body"]); check("t@example.com" not in sent and "Thandi" not in sent,"no name or email sent to AI")
    check(call["body"]["ctx"]["weeks"]==22 and len(call["body"]["notes"])>=1,"week + library notes sent")
    check("AI-generated" in pg.inner_text(".msg.bot"),"AI label on reply")
    # urgent: AI must NOT be called
    n=len(ai_calls); pg.fill("#dq","my baby has stopped moving"); pg.click("form[data-form=doula] button[type=submit]"); pg.wait_for_selector("text=Please get help now")
    check(len(ai_calls)==n,"urgent message never goes to the AI"); check("10177" in pg.inner_text("#chat"),"urgent shows emergency number")
    # AI down -> library fallback
    mode["v"]="down"; pg.fill("#dq","what should I pack for hospital"); pg.click("form[data-form=doula] button[type=submit]"); pg.wait_for_selector("text=not available right now")
    check("clinic card" in pg.inner_text("#chat"),"falls back to library when AI fails")
    # daily free allowance used up -> unavailable notice + donate button, library answer still shown
    mode["v"]="quota"; pg.fill("#dq","what should I pack for hospital again"); pg.click("form[data-form=doula] button[type=submit]"); pg.wait_for_selector("text=AI is resting")
    check("check back tomorrow" in pg.inner_text("#chat").lower(),"quota notice says check back tomorrow")
    dl=pg.locator("#chat a:has-text('Donate')"); check(dl.count()>=1 and "wa.me/27662309214" in dl.first.get_attribute("href"),"donate button falls back to WhatsApp when no link configured")
    check("clinic card" in pg.inner_text("#chat"),"library answer still shown during quota")
    n=len(ai_calls); pg.fill("#dq","what should I pack for hospital once more"); pg.click("form[data-form=doula] button[type=submit]"); pg.wait_for_selector("text=AI is resting >> nth=1")
    check(len(ai_calls)==n,"after quota, no further AI calls today")
    pg.screenshot(path="/home/claude/build/m2-quota.png",full_page=True)
    mode["v"]="ok"
    # support page
    pg.goto(URL+"#/support"); pg.wait_for_selector("text=Help keep Newly free"); check("Donate" in pg.inner_text("main") and "Donations are voluntary" in pg.inner_text("main"),"support page")
    check("Support Newly" in pg.inner_text(".site-footer"),"footer link to support")
    pg.goto(URL+"#/legal/disclaimer"); pg.wait_for_selector("text=Limitation of liability"); check("no liability" in pg.inner_text("main"),"disclaimer has liability limitation")
    # AI switched off in settings -> no call
    pg.goto(URL+"#/settings"); pg.wait_for_selector("text=Use AI to write Virtual Doula answers"); pg.uncheck("input[data-action=toggle-ai]"); pg.wait_for_timeout(300)
    n=len(ai_calls); pg.goto(URL+"#/doula"); pg.wait_for_selector("form[data-form=doula]"); pg.fill("#dq","tell me about week 24"); pg.click("form[data-form=doula] button[type=submit]"); pg.wait_for_selector("text=Practical tip")
    check(len(ai_calls)==n,"AI off: no call made"); check("switched off" in pg.inner_text("main"),"settings off message")
    pg.screenshot(path="/home/claude/build/m2-doula.png",full_page=True)
    # chips answerable
    pg.click("button.chip >> nth=0"); pg.wait_for_selector(".msg.bot >> nth=-1"); check(True,"chip works")
    ctx.close(); b.close()
real=[e for e in errs]
print("page errors:",real); print("FAILS:",fails); sys.exit(1 if fails or real else 0)
