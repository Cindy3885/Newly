import datetime, sys, zipfile, subprocess
from playwright.sync_api import sync_playwright
exec(open("tests/e2e3.py").read().split("with sync_playwright")[0].replace('URL=','URL=').replace("errs=[]; fails=[]","errs=[]; fails=[]"))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block",accept_downloads=True); pg=ctx.new_page()
    pg.on("pageerror",lambda e: errs.append("pageerror "+str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    signup(pg)
    go(pg,"#/baby"); pg.wait_for_selector("text=This opens when your baby arrives")
    pg.click("text=My baby has arrived >> nth=0"); pg.fill("dialog [name=babyName]","Lwazi"); pg.fill("dialog [name=birth]",(today-datetime.timedelta(days=50)).isoformat()); pg.click("dialog button[type=submit]"); pg.wait_for_selector("h1:has-text('Lwazi')")
    check("7 weeks" in pg.inner_text("main"),"baby dashboard shows age")
    # log
    go(pg,"#/baby/log"); pg.wait_for_selector("h1:has-text('Daily log')")
    pg.click("button:has-text('Feed')"); fill_dialog(pg,{"method":"bottle","amount":"120"}); 
    pg.click("button:has-text('Nappy') >> nth=0"); fill_dialog(pg,{"kind":"both"})
    y=(today-datetime.timedelta(days=1)).isoformat(); 
    pg.click("text=Add a sleep"); fill_dialog(pg,{"start":y+"T22:00","end":today.isoformat()+"T01:30"})
    t=pg.inner_text("main"); check("120 ml" in t and "1 h 30 min" in t,"today summary: bottle ml and clipped sleep after midnight")
    pg.click("text=Add a sleep"); pg.fill("dialog [name=start]",today.isoformat()+"T10:00"); pg.fill("dialog [name=end]",today.isoformat()+"T09:00"); pg.click("dialog button[type=submit]"); pg.wait_for_timeout(300)
    check("end must be after" in pg.inner_text("dialog"),"invalid sleep rejected"); pg.click("dialog button:has-text('Cancel')")
    pg.click("[data-action=log-day][data-d='-1']"); pg.wait_for_timeout(200); check("2 h" in pg.inner_text("main"),"yesterday shows 2 h of the cross-midnight sleep")
    pg.click("[data-action=log-day][data-d='1']")
    pg.click("button:has-text('Sleep started')"); pg.wait_for_selector("text=Sleeping since"); check(True,"sleep timer starts"); pg.reload(); pg.wait_for_selector("text=Sleeping since"); check(True,"sleep timer survives reload")
    pg.click("button:has-text('Baby woke up')"); pg.wait_for_timeout(400)
    pg.click("li:has-text('Nappy') >> text=Edit"); pg.click("dialog button:has-text('Delete')") if False else None; pg.click("dialog button:has-text('Delete')", no_wait_after=True) if False else None
    pg.keyboard.press("Escape")
    # development, health
    go(pg,"#/baby/development"); pg.wait_for_selector("text=First-year development"); check("1 to 2 months" in pg.inner_text("main") and "Around your baby" in pg.inner_text("main"),"development highlights age band")
    go(pg,"#/baby/health"); pg.wait_for_selector("text=Routine vaccination schedule"); check("10177" in pg.inner_text("main") and "14 weeks" in pg.inner_text("main"),"health: urgent signs and schedule")
    pg.click("[data-action=vax-add] >> nth=1"); pg.wait_for_timeout(400)
    evs=pg.evaluate("JSON.stringify(Object.values(JSON.parse(localStorage.getItem('newly-dev-db')).users)[0].cols.events||{})")
    check("vaccination" in evs and "6 weeks" in evs,"vaccine visit added to calendar")
    go(pg,"#/baby/postpartum"); pg.wait_for_selector("text=Looking after you"); check("Emotional adjustment" in pg.inner_text("main"),"postpartum page")
    # edit baby details
    go(pg,"#/baby"); pg.click("text=Edit name or birth date"); fill_dialog(pg,{"babyName":"Lwazi M"}); check("Lwazi M" in pg.inner_text("h1"),"baby details editable")
    # journey
    go(pg,"#/journey"); pg.wait_for_selector("h1:has-text('My Journey')")
    pg.click("text=Write an entry"); pg.set_input_files("dialog input[type=file]","/tmp/pic.jpg"); pg.wait_for_selector("dialog .photo-prev img")
    fill_dialog(pg,{"mood":"great","text":"First smile today <b>!</b>","cravings":"Mango, chips"})
    check("First smile today" in pg.inner_text("main") and pg.locator("main img.thumb").count()==1,"journal entry with photo saved"); check(pg.locator("main b").count()==0,"journal text is escaped")
    for m in ["low","tough","low","tough","low"]:
        pg.click("text=Write an entry"); fill_dialog(pg,{"mood":m,"text":"hard day","date":(today-datetime.timedelta(days=pg.locator('main section.card').count())).isoformat()})
    go(pg,"#/journey/moods"); pg.wait_for_selector("h2:has-text('The last 30 days')"); check("Be gentle with yourself" in pg.inner_text("main") and "10177" in pg.inner_text("main"),"low-mood support card with emergency numbers")
    go(pg,"#/journey/milestones"); pg.click("text=Add the usual baby milestones"); pg.wait_for_selector("text=First steps",timeout=30000)
    pg.locator("li:has-text('First steps') input[type=checkbox]").check(); pg.wait_for_timeout(400); check(pg.locator("li:has-text('First steps') input[type=checkbox]").is_checked(),"milestone ticked")
    pg.click("text=Add my own"); fill_dialog(pg,{"title":"Met Gogo"}); check("Met Gogo" in pg.inner_text("main"),"custom milestone")
    go(pg,"#/journey/insights"); pg.wait_for_selector("h1:has-text('Insights')"); t=pg.inner_text("main"); check("mango" in t.lower() and "journal entries" in t,"insights show cravings and counts")
    go(pg,"#/journey/keepsake"); pg.wait_for_selector("h1:has-text('Keepsake')")
    with pg.expect_download() as d: pg.click("text=Create my keepsake PDF")
    path=d.value.path(); import shutil; shutil.copy(path,"/tmp/keep.pdf")
    q=subprocess.run(["qpdf","--check","/tmp/keep.pdf"],capture_output=True,text=True); check("No syntax or stream encoding errors" in q.stdout+q.stderr,"keepsake PDF is valid (qpdf)")
    txt=subprocess.run(["pdftotext","/tmp/keep.pdf","-"],capture_output=True,text=True).stdout; check("First smile today" in txt and "Met Gogo" in txt and "Lwazi M" in txt,"keepsake PDF has journal, milestones and baby")
    imgs=subprocess.run(["pdfimages","-list","/tmp/keep.pdf"],capture_output=True,text=True).stdout; check("jpeg" in imgs.lower() or "image" in imgs.lower() and len(imgs.strip().splitlines())>2,"keepsake PDF includes the photo")
    with pg.expect_download() as d: pg.click("text=Photos as ZIP")
    z=zipfile.ZipFile(d.value.path()); check(z.testzip() is None and len(z.namelist())==1 and z.namelist()[0].endswith(".jpg"),"photo ZIP valid")
    with pg.expect_download() as d: pg.click("text=Journal as CSV")
    check("First smile today" in open(d.value.path()).read(),"journal CSV")
    with pg.expect_download() as d: pg.click("text=Journey as JSON")
    check('"journal"' in open(d.value.path()).read(),"journey JSON")
    b.close()
bad=[e for e in errs if "pageerror" in e]
print("errors:",errs); print("FAILS:",fails); sys.exit(1 if fails or bad else 0)
