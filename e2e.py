from playwright.sync_api import sync_playwright
B="http://localhost:3111"; R=[]
def ok(n,c,extra=""): R.append((n,bool(c),extra)); print(("PASS " if c else "FAIL ")+n,extra)
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':1440,'height':810}); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: m.type=="error" and errs.append(m.text))
    pg.goto(B); pg.wait_for_timeout(1500); pg.screenshot(path="/home/claude/s_land_1440.png")
    ok("landing: 19 aspiration + object hotspots", pg.locator("button.hot").count()>=28, str(pg.locator("button.hot").count()))
    # label button geometry sits on the illustrated pill (bounding box inside scene)
    bb=pg.get_by_role("button",name="financial freedom").bounding_box(); ok("financial freedom label has box",bb and bb['width']>100,str(bb))
    pg.get_by_role("button",name="financial freedom").click(); pg.wait_for_url("**/journal/finance"); ok("financial freedom → finance",True)
    pg.goto(B); pg.get_by_role("button",name="dream job").click(); pg.wait_for_url("**/journal/career"); ok("dream job → career",True)
    pg.goto(B); pg.get_by_role("button",name="Dream Life vision board").click(); pg.wait_for_url("**/journal/vision-board"); ok("vision board object → vision-board",True)
    pg.goto(B); pg.wait_for_timeout(800); pg.get_by_role("button",name="Open My Journal").click(); pg.wait_for_url("**/journal",timeout=8000); ok("Open My Journal → contents (animated)",True)
    pg.wait_for_timeout(1200); pg.screenshot(path="/home/claude/s_contents_1440.png")
    pg.get_by_role("button",name="Chapter 9: Health & Fitness, page 72").click(); pg.wait_for_url("**/journal/health"); ok("contents row → health",True)
    # 10K cherries
    pg.wait_for_selector(".cherry-btn"); n=pg.locator("#steps .cherry-btn").count(); ok("steps: exactly 30 cherries",n==30,str(n))
    ok("steps: all start unfilled", pg.locator("#steps .cherry-btn[aria-pressed=true]").count()==0)
    pg.locator("#steps .cherry-btn").nth(6).click(); ok("steps: only cherry 7 filled", pg.locator("#steps .cherry-btn[aria-pressed=true]").count()==1 and pg.locator("#steps .cherry-btn").nth(6).get_attribute("aria-pressed")=="true")
    pg.locator("#steps .cherry-btn").nth(6).click(); ok("steps: undo by second click", pg.locator("#steps .cherry-btn[aria-pressed=true]").count()==0)
    pg.locator("#steps .cherry-btn").nth(2).click(); pg.wait_for_timeout(600)
    # glow-up matrix
    cells=pg.locator("#glow-up table.matrix tbody td button"); ok("glow-up: 30x8 cells",cells.count()==240,str(cells.count()))
    cells.nth(8*4+3).click(); ok("glow-up: single cell toggles", pg.locator("#glow-up td button[aria-pressed=true]").count()==1)
    # new instance with +
    pg.locator("#steps button.plus").click(); pg.wait_for_timeout(300); ok("steps: + creates fresh unfilled instance", pg.locator("#steps .cherry-btn[aria-pressed=true]").count()==0 and pg.locator("#steps [role=tab]").count()==2)
    pg.screenshot(path="/home/claude/s_health.png",full_page=True)
    pg.reload(); pg.wait_for_selector("#steps .cherry-btn"); pg.wait_for_timeout(600)
    ok("persistence: 2 steps instances survive reload", pg.locator("#steps [role=tab]").count()==2)
    pg.locator("#steps [role=tab]").first.click(); ok("persistence: cherry 3 still filled on first instance", pg.locator("#steps .cherry-btn").nth(2).get_attribute("aria-pressed")=="true")
    ok("persistence: glow-up cell survived", pg.locator("#glow-up td button[aria-pressed=true]").count()==1)
    # growth: reading + bookshelf
    pg.goto(B+"/journal/growth"); pg.wait_for_selector("#reading .cherry-btn"); ok("reading: exactly 100 cherries", pg.locator("#reading .cherry-btn").count()==100)
    pg.locator("#reading .cherry-btn").nth(49).click(); ok("reading: only cherry 50 filled", pg.locator("#reading .cherry-btn[aria-pressed=true]").count()==1)
    pg.get_by_role("button",name="Book 1, empty").click(); pg.get_by_label("Title").first.fill("Pride and Prejudice")
    pg.get_by_label("Finished this book").check(); pg.get_by_label("Colour #5B7334").click(); pg.get_by_role("button",name="Done").click(); pg.wait_for_timeout(700)
    ok("bookshelf: title in spine + finished", pg.get_by_role("button",name="Book 1: Pride and Prejudice, finished").count()==1)
    ok("bookshelf: 100 spines", pg.locator("#bookshelf [role=group] g[role=button]").count()==100)
    pg.locator("#bookshelf").scroll_into_view_if_needed(); pg.screenshot(path="/home/claude/s_shelf.png")
    pg.locator("#bookshelf button.plus").click(); pg.wait_for_timeout(300); ok("bookshelf: + creates new empty shelf, old kept", pg.locator("#bookshelf [role=tab]").count()==2 and pg.get_by_role("button",name="Book 1, empty").count()==1)
    # lamp
    pg.get_by_role("switch").click(); pg.wait_for_timeout(300); ok("lamp: night theme", pg.evaluate("document.documentElement.dataset.theme")=="night")
    pg.reload(); pg.wait_for_timeout(1000); ok("lamp: night persists", pg.evaluate("document.documentElement.dataset.theme")=="night")
    # notebook persistence
    pg.goto(B+"/journal/notes"); pg.get_by_label("Notes & Thoughts writing page").fill("I deserve everything good."); pg.wait_for_timeout(600); pg.reload(); pg.wait_for_timeout(800)
    ok("notebook: text persists", pg.get_by_label("Notes & Thoughts writing page").input_value()=="I deserve everything good.")
    # edit mode, rename, lock
    pg.goto(B); pg.wait_for_timeout(600); pg.get_by_role("button",name="Personalize the cover").click()
    pg.get_by_role("button",name="Lock layout").click(); ok("edit: + Aspiration disabled when locked", pg.get_by_role("button",name="+ Aspiration").is_disabled())
    pg.get_by_role("button",name="Unlock layout").click(); pg.get_by_role("button",name="+ Aspiration").click(); pg.wait_for_timeout(300)
    ok("edit: custom aspiration added", pg.get_by_role("button",name="new aspiration").count()>=1 if False else pg.locator("button.hot.custom").count()==1)
    pg.get_by_role("button",name="Restore original").click(); ok("edit: restore original removes custom", pg.locator("button.hot.custom").count()==0)
    ctx.close()
    # mobile
    for w,h in ((390,844),(360,740),(768,1024),(1024,768)):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=w<700,is_mobile=w<700); q=c.new_page(); q.goto(B); q.wait_for_timeout(1200)
        sw=q.evaluate("document.documentElement.scrollWidth"); ok(f"{w}px landing: no page-level horizontal overflow",sw<=w+1,str(sw)); q.screenshot(path=f"/home/claude/s_land_{w}.png")
        q.goto(B+"/journal"); q.wait_for_timeout(1200); sw=q.evaluate("document.documentElement.scrollWidth"); ok(f"{w}px contents: no overflow",sw<=w+1,str(sw)); q.screenshot(path=f"/home/claude/s_cont_{w}.png"); c.close()
    print("PAGE ERRORS:",[e for e in errs if 'favicon' not in e][:5])
    b.close()
print(sum(1 for r in R if r[1]),"/",len(R),"passed"); 
