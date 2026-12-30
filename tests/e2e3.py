import datetime, sys
from playwright.sync_api import sync_playwright
URL="http://localhost:8765/index.html?backend=local"
today=datetime.date.today(); lmp=(today-datetime.timedelta(weeks=22,days=3)).isoformat()
errs=[]; fails=[]
def check(c,m):
    print(("PASS " if c else "FAIL ")+m)
    if not c: fails.append(m)
def signup(pg):
    pg.goto(URL); pg.wait_for_selector("form[data-form=signin]"); pg.click("text=Create a free account")
    pg.fill("#sn","Thandi"); pg.fill("#se","t@example.com"); pg.fill("#sp","longenough1"); pg.click("form[data-form=signup] button[type=submit]")
    pg.wait_for_selector("form[data-form=ob0]"); pg.click("form[data-form=ob0] button[type=submit]")
    pg.fill("#od",lmp); pg.click("form[data-form=ob1] button[type=submit]"); pg.check("input[name=agree]"); pg.click("form[data-form=ob2] button[type=submit]"); pg.wait_for_selector(".hero")
def go(pg,h): pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(250)
def fill_dialog(pg,vals,submit="Save"):
    for k,v in vals.items():
        el=pg.locator(f"dialog [name={k}]")
        if el.evaluate("e=>e.tagName")=="SELECT": el.select_option(v)
        else: el.fill(v)
    pg.click(f"dialog button[type=submit]"); pg.wait_for_timeout(400)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block",permissions=["clipboard-read","clipboard-write"]); pg=ctx.new_page()
    pg.on("pageerror",lambda e: errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    signup(pg)
    go(pg,"#/planner"); pg.wait_for_selector("h1:has-text(\"Baby Planner\")")
    check("Baby essentials" in pg.inner_text("main"),"planner home")
    go(pg,"#/planner/baby"); pg.click("text=Add the starter checklist"); pg.wait_for_selector("text=Cot or bassinet",timeout=30000)
    n=pg.locator("main input[data-action=pl-toggle]").count(); check(n>=50,f"starter checklist loaded ({n})")
    # edit an item with cost and tick it
    pg.locator("li:has-text('Cot or bassinet') >> text=Edit").click(); fill_dialog(pg,{"est":"2500","actual":"2300"})
    check("est. R" in pg.inner_text("main") and "paid R" in pg.inner_text("main"),"item cost saved and shown")
    pg.locator("li:has-text('Cot or bassinet') input[type=checkbox]").check(); pg.wait_for_timeout(400)
    check(pg.locator("li:has-text('Cot or bassinet') input[type=checkbox]").is_checked(),"item ticked and persisted")
    pg.locator("li:has-text('Pram or stroller') >> text=Edit").click(); fill_dialog(pg,{"est":"3000"})
    # custom item
    pg.click("text=Add an item"); fill_dialog(pg,{"name":"Rocking chair","priority":"luxury","est":"1200"}); check("Rocking chair" in pg.inner_text("main"),"custom item added")
    # shopping list
    go(pg,"#/planner/shopping"); pg.wait_for_selector("text=still to buy")
    check("Cot or bassinet" not in pg.inner_text("main") and "Pram or stroller" in pg.inner_text("main"),"shopping list shows only items not bought")
    pg.click("button[data-f=luxury]"); check("Rocking chair" in pg.inner_text("main") and "Pram" not in pg.inner_text("main"),"shopping filter by priority")
    # names
    go(pg,"#/planner/names"); pg.wait_for_selector("#nm-list li")
    pg.fill("#nmq","thabo"); pg.wait_for_timeout(200); check(0<pg.locator("#nm-list li").count()<5 and "Thabo" in pg.inner_text("#nm-list"),"name search")
    pg.click("#nm-list li:has(strong:text-is('Thabo')) [data-k=fav]"); pg.wait_for_timeout(600); pg.click("#nm-list li:has(strong:text-is('Thabo')) [data-k=short]"); pg.wait_for_timeout(600)
    pg.click("button[data-t=fav]"); pg.wait_for_timeout(300); check("Thabo" in pg.inner_text("#nm-list"),"favourite saved")
    pg.click("button[data-t=short]"); pg.wait_for_timeout(300); check("Thabo" in pg.inner_text("#nm-list"),"shortlist saved")
    pg.click("text=Add my own name"); fill_dialog(pg,{"name":"Amani"}); pg.wait_for_timeout(300); pg.fill("#nmq",""); pg.wait_for_timeout(200); pg.click("button[data-t=fav]"); pg.wait_for_timeout(300); check("Amani" in pg.inner_text("#nm-list"),"own name added as favourite")
    # shower
    go(pg,"#/planner/shower"); pg.wait_for_selector("h1:has-text(\"Baby shower\")")
    pg.click("text=Add details"); fill_dialog(pg,{"date":(today+datetime.timedelta(days=30)).isoformat(),"location":"Mom's garden","budget":"1000"})
    check("Mom's garden" in pg.inner_text("main"),"shower details saved")
    pg.click("text=Add a guest"); fill_dialog(pg,{"name":"Auntie Nomsa","status":"yes"}); check("1 guests · 1 coming" in pg.inner_text("main"),"guest added with RSVP count")
    pg.click("text=Add an idea"); fill_dialog(pg,{"name":"Baby blanket"}); check("Baby blanket" in pg.inner_text("main"),"gift idea added")
    pg.click("text=Add a cost"); fill_dialog(pg,{"name":"Cake","est":"400","actual":"350"}); check("R650" in pg.inner_text("main").replace("\xa0","").replace(" ","") or "350" in pg.inner_text("main"),"shower cost added")
    evs=pg.evaluate("JSON.stringify(Object.values(JSON.parse(localStorage.getItem('newly-dev-db')).users)[0].cols.events||{})")
    check('"Baby shower"' in evs and "shower-event" in evs,"shower date added to the calendar")
    # birth
    go(pg,"#/planner/birth"); pg.click("text=Add the starter checklist"); pg.wait_for_selector("text=Hospital bag: for you",timeout=30000)
    pg.fill("#bn","Hands-free labour please"); pg.click("form[data-form=birth-notes] button[type=submit]"); pg.wait_for_timeout(400)
    pg.reload(); pg.wait_for_selector("#bn"); check(pg.input_value("#bn")=="Hands-free labour please","birth notes persist after reload")
    # budget
    go(pg,"#/budget"); pg.wait_for_selector("h2:has-text(\"Overview\")")
    t=pg.inner_text("main").replace("\xa0"," ")
    check("Car seat" not in t,"budget page loads"); check("Cot or bassinet" in t and "from Baby Planner" in t,"planner purchases flow into budget")
    pg.click("text=Set an overall budget"); fill_dialog(pg,{"limit":"20000"}); check("left of" in pg.inner_text("main"),"overall budget and remaining")
    pg.click("text=Add a cost"); fill_dialog(pg,{"name":"Private scan","category":"Medical and healthcare","est":"900","actual":"1000","date":today.isoformat()})
    check("Private scan" in pg.inner_text("main"),"one-off cost added")
    pg.click("text=Add a monthly cost"); fill_dialog(pg,{"name":"Nappies","est":"600","monthActual":"700"}); t=pg.inner_text("main").replace("\xa0"," ")
    check("over the plan" in t,"monthly over plan flagged")
    check("Essential purchases only" in t and "Moderate preparation budget" in t and "Expanded preparation budget" in t,"scenarios shown")
    check("not liable" in t.lower() or "not financial advice" in t.lower() or "Please note" in t,"budget safety note")
    with pg.expect_download() as d: pg.click("text=Download CSV")
    csvtxt=open(d.value.path()).read(); check("Private scan" in csvtxt and "Cot or bassinet" in csvtxt,"CSV export has both sources")
    # currency
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector("select[name=currency]"); pg.select_option("select[name=currency]","USD"); pg.click("text=Save currency"); pg.wait_for_timeout(300)
    go(pg,"#/budget"); check("US$" in pg.inner_text("main") or "$" in pg.inner_text("main"),"currency setting changes display")
    # support through sharing
    go(pg,"#/support"); pg.wait_for_selector("text=Can't donate")
    m=pg.inner_text("main"); check("Every share helps us reach someone new." in m and "Help keep Newly free" in m,"support page: full sharing message + existing donate card")
    hrefs={a:pg.get_attribute(f"a:has-text('{a}')","href") for a in ["Share on Facebook","Share on WhatsApp","Share on LinkedIn"]}
    check("facebook.com/sharer" in hrefs["Share on Facebook"] and "localhost%3A8765" in hrefs["Share on Facebook"],"facebook share uses app URL")
    check(hrefs["Share on WhatsApp"].startswith("https://wa.me/?text=") and "localhost%3A8765" in hrefs["Share on WhatsApp"],"whatsapp share uses app URL")
    check("linkedin.com/sharing" in hrefs["Share on LinkedIn"] and "localhost%3A8765" in hrefs["Share on LinkedIn"],"linkedin share uses app URL")
    check("sites.google.com/view/cindy-swigelaar" in pg.get_attribute("a:has-text('my portfolio')","href"),"portfolio link")
    pg.click("text=Copy Link"); pg.wait_for_timeout(300); check(pg.evaluate("navigator.clipboard.readText()").startswith("http://localhost:8765/"),"copy link copies app URL")
    check("finflow" not in pg.content().lower() and "tradeflow" not in pg.content().lower() and "studioflow" not in pg.content().lower(),"no other app names")
    b.close()
bad=[e for e in errs if "pageerror" in e or "TypeError" in e or "ReferenceError" in e or "SyntaxError" in e]
print("errors:",errs); print("FAILS:",fails); sys.exit(1 if fails or bad else 0)
