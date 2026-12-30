import datetime, json, sys
from playwright.sync_api import sync_playwright
URL="http://localhost:8765/index.html?backend=local"
today=datetime.date.today()
lmp=(today-datetime.timedelta(weeks=22,days=3)).isoformat()
errs=[]; fails=[]
def check(c,msg):
    print(("PASS " if c else "FAIL ")+msg)
    if not c: fails.append(msg)
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page()
    pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.on("pageerror",lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_selector("form[data-form=signin]")
    pg.screenshot(path="/home/claude/build/s1-signin.png")
    # footer
    ft=pg.inner_text(".site-footer")
    check("© 2026 Cindy Swigelaar" in ft and "+27 66 230 9214" in ft and "Contact me for bugs and support." in ft,"footer text on sign-in")
    href=pg.get_attribute(".site-footer a[href*='wa.me']","href")
    check(href=="https://wa.me/27662309214","footer number links to WhatsApp: "+str(href))
    # wrong login
    pg.fill("#ie","nobody@example.com"); pg.fill("#ip","wrongpass1"); pg.click("form[data-form=signin] button[type=submit]")
    pg.wait_for_selector("form[data-form=signin] [data-error]:not(:empty)")
    check("do not match" in pg.inner_text("form[data-form=signin] [data-error]"),"wrong sign-in message")
    # signup validation
    pg.click("text=Create a free account"); pg.wait_for_selector("form[data-form=signup]")
    pg.fill("#sn","Thandi"); pg.fill("#se","thandi@example.com"); pg.fill("#sp","short"); pg.click("form[data-form=signup] button[type=submit]")
    check("8 characters" in pg.inner_text("form[data-form=signup] [data-error]"),"short password rejected")
    pg.fill("#sp","longenough1"); pg.click("form[data-form=signup] button[type=submit]")
    pg.wait_for_selector("form[data-form=ob0]")
    db=pg.evaluate("JSON.parse(localStorage.getItem('newly-dev-db'))")
    check(len(db["registrations"])==1 and db["registrations"][0]["email"]=="thandi@example.com" and db["registrations"][0]["name"]=="Thandi","registration recorded")
    # onboarding
    check(pg.input_value("#on")=="Thandi","name prefilled")
    pg.screenshot(path="/home/claude/build/s2-onboard.png")
    pg.click("form[data-form=ob0] button[type=submit]"); pg.wait_for_selector("form[data-form=ob1]")
    pg.fill("#od", (today+datetime.timedelta(days=5)).isoformat()); pg.click("form[data-form=ob1] button[type=submit]")
    check("future" in pg.inner_text("form[data-form=ob1] [data-error]"),"future LMP rejected")
    pg.fill("#od",lmp); pg.click("form[data-form=ob1] button[type=submit]"); pg.wait_for_selector("form[data-form=ob2]")
    pg.click("form[data-form=ob2] button[type=submit]")
    check("tick the box" in pg.inner_text("form[data-form=ob2] [data-error]"),"must accept terms")
    pg.check("input[name=agree]"); pg.click("form[data-form=ob2] button[type=submit]")
    pg.wait_for_selector(".hero")
    txt=pg.inner_text(".hero")
    check("Week 22" in txt and "day 3" in txt and "trimester 2" in txt.lower(),"dashboard week/day/trimester: "+txt.replace("\n"," | ")[:80])
    edd=today-datetime.timedelta(weeks=22,days=3)+datetime.timedelta(days=280)
    check(str(edd.year) in txt and str(edd.day) in txt,"due date shown")
    pg.wait_for_timeout(600)
    pg.screenshot(path="/home/claude/build/s3-dash.png",full_page=True)
    prof=pg.evaluate("JSON.parse(localStorage.getItem('newly-dev-db'))")
    u=list(prof["users"].values())[0]; check(u["profile"]["acceptedTerms"]["version"]=="2026-12-28","acceptance stored")
    # footer in app
    check("Contact me for bugs and support." in pg.inner_text(".site-footer"),"footer in app")
    # add event via dashboard
    pg.click("text=Add reminder >> nth=0"); pg.wait_for_selector("form[data-form=event]")
    check(pg.input_value("#et").startswith("Book") or pg.input_value("#et")!="","prefilled title")
    pg.fill("#et","Scan with Dr Naidoo"); pg.fill("#ed",today.isoformat()); pg.fill("#ei","23:30")
    pg.click("form[data-form=event] button[type=submit]"); pg.wait_for_selector("dialog",state="detached")
    check("Scan with Dr Naidoo" in pg.inner_text("main"),"event on dashboard")
    # empty title validation
    pg.click("main >> text=Add >> nth=0"); pg.wait_for_selector("form[data-form=event]"); pg.fill("#et",""); pg.click("form[data-form=event] button[type=submit]")
    check("title" in pg.inner_text("[data-error-for=title]").lower(),"event title required"); pg.click("dialog [data-close]")
    # calendar
    pg.click(".tabbar a[aria-label='My Calendar']"); pg.wait_for_selector(".cal-grid")
    check(pg.locator(".cal-cell .dots i").count()>0,"calendar shows event dots")
    pg.screenshot(path="/home/claude/build/s4-cal.png",full_page=True)
    # edit + mark done
    pg.click(".cal-cell:has(.dots i) >> nth=0")
    pg.click("text=Scan with Dr Naidoo >> nth=0") if pg.locator("section.card:has-text('All upcoming') >> text=Scan").count()==0 else None
    # more sheet
    pg.click(".tabbar >> text=More"); pg.wait_for_selector("dialog .more-list")
    check(pg.locator("dialog .more-list a").count()==8,"8 sections in More sheet")
    pg.screenshot(path="/home/claude/build/s5-more.png")
    pg.click("dialog .more-list >> text=My Virtual Doula"); pg.wait_for_selector("text=Before you start")
    check("not liable" in pg.inner_text("main"),"doula disclaimer gate")
    # settings + export + help
    pg.goto(URL+"#/settings"); pg.wait_for_selector("text=Download my data")
    with pg.expect_download() as d: pg.click("text=Download my data")
    data=json.load(open(d.value.path())); check(len(data["events"])==1 and data["profile"]["name"]=="Thandi","export has data")
    pg.screenshot(path="/home/claude/build/s6-settings.png",full_page=True)
    pg.click("text=Open Help"); pg.wait_for_selector("#hq"); pg.fill("#hq","password"); pg.wait_for_timeout(300); print("FAQ:",pg.inner_text("#faq")[:200].replace("\n"," | "))
    check(pg.locator("#faq details").count()>=1 and "reset" in pg.text_content("#faq").lower(),"help search")
    # baby arrived
    pg.goto(URL+"#/pregnancy"); pg.wait_for_selector("text=My baby has arrived >> nth=0"); pg.click("main >> text=My baby has arrived")
    pg.fill("#an","Lerato"); pg.fill("#ad",(today-datetime.timedelta(days=4)).isoformat()); pg.click("form[data-form=arrived] button[type=submit]"); pg.wait_for_selector("text=days old")
    check("4 days old" in pg.inner_text("main") and "Lerato" in pg.inner_text("main"),"baby view after birth")
    check(pg.locator(".tabbar a").first.get_attribute("aria-label")=="My Baby","nav adapts: My Baby first")
    pg.screenshot(path="/home/claude/build/s7-baby.png",full_page=True)
    # sign out + reset password
    pg.goto(URL+"#/settings"); pg.click("text=Sign out"); pg.wait_for_selector("form[data-form=signin]")
    pg.click("text=Forgot your password?"); pg.fill("#re","thandi@example.com"); pg.click("form[data-form=reset] button[type=submit]")
    pg.wait_for_selector("[data-ok]:not(:empty)")
    check("reset link is on its way" in pg.inner_text("[data-ok]"),"reset confirmation message")
    check(pg.evaluate("JSON.parse(localStorage.getItem('newly-dev-db'))")["resets"]==["thandi@example.com"],"reset requested for the right email")
    # sign in again, persisted data
    pg.click("text=Back to sign in"); pg.fill("#ie","thandi@example.com"); pg.fill("#ip","longenough1"); pg.click("form[data-form=signin] button[type=submit]")
    pg.wait_for_selector(".hero"); check("Lerato" in pg.inner_text("main"),"data persisted after sign-in")
    # delete account
    pg.goto(URL+"#/settings"); pg.click("text=Delete my account"); pg.fill("#dp","wrong"); pg.click("form[data-form=delete] button[type=submit]")
    pg.wait_for_selector("form[data-form=delete] [data-error]:not(:empty)")
    pg.fill("#dp","longenough1"); pg.click("form[data-form=delete] button[type=submit]"); pg.wait_for_selector("form[data-form=signin]")
    check(pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('newly-dev-db')).users).length")==0,"account deleted")
    # legal pages while signed out
    pg.goto(URL+"#/legal/privacy"); pg.wait_for_selector("text=Privacy Policy"); check("EmailJS" in pg.inner_text("body"),"privacy discloses owner notification")
    # horizontal overflow check on mobile
    for hash_ in ["#/legal/terms"]:
        pg.goto(URL+hash_); w=pg.evaluate("document.documentElement.scrollWidth"); check(w<=390,f"no horizontal scroll {hash_} ({w})")
    ctx.close()
    # desktop
    c2=b.new_context(viewport={"width":1280,"height":800}); d=c2.new_page(); d.on("pageerror",lambda e: errs.append(str(e)))
    d.goto(URL); d.wait_for_selector("form[data-form=signin]"); d.click("text=Create a free account"); d.fill("#sn","Ana"); d.fill("#se","ana@example.com"); d.fill("#sp","longenough1"); d.click("form[data-form=signup] button[type=submit]")
    d.wait_for_selector("form[data-form=ob0]"); d.click("input[value=born]"); d.click("form[data-form=ob0] button[type=submit]"); d.fill("#bd",(today-datetime.timedelta(days=10)).isoformat()); d.click("form[data-form=ob1] button[type=submit]")
    d.check("input[name=agree]"); d.click("form[data-form=ob2] button[type=submit]"); d.wait_for_selector(".hero")
    check("10 days old" in d.inner_text("main"),"born-stage onboarding + age")
    check(d.is_visible(".sidebar") and not d.is_visible(".tabbar"),"desktop sidebar layout")
    d.screenshot(path="/home/claude/build/s8-desktop.png")
    b.close()
real=[e for e in errs if "favicon" not in e and "ERR_" not in e]
print("console errors:",real)
print("FAILS:",fails); sys.exit(1 if fails or real else 0)
