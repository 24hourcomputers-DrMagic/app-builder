"""End-to-end test for App Builder. Run: python3 tools/test_e2e.py [base_url]"""
import sys, json, zipfile, io, os, time
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
SHOTS = "/workspace/app-builder-shots"
CATS = ["games","casino","entertainment","health","education","productivity","social","finance","travel","food","fitness","shopping","kids","utilities"]
SKIP_ACTS = {"go","more","closeSheet","wipeData","resetData","signOut","shareText","copyInv","nfEnable","mapLocate","admExport","togglePremium"}
problems = []

def note(msg):
    print("  !", msg); problems.append(msg)

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
    page.goto(BASE); page.wait_for_selector(".cat-grid")
    page.screenshot(path=f"{SHOTS}/01-dashboard-empty.png", full_page=True)

    for cid in CATS:
        page.goto(BASE + "#/"); page.wait_for_selector(f"[data-instant={cid}]")
        page.click(f"[data-instant={cid}]")
        page.wait_for_selector("#frame")
        fr = None
        for _ in range(50):
            fr = page.frame_locator("#frame")
            try:
                if page.frames[-1].evaluate("!!(window.A && A.tabs && A.tabs.length && document.getElementById('screen'))"): break
            except Exception: pass
            time.sleep(0.1)
        f = [x for x in page.frames if x != page.main_frame][-1]
        f.evaluate("window.__errs=[]; window.addEventListener('error', e=>__errs.push(e.message)); window.addEventListener('unhandledrejection', e=>__errs.push(String(e.reason)))")
        tabs = f.evaluate("A.tabs.map(t=>t.id)")
        clicked = 0
        for t in tabs:
            f.evaluate(f"A.go('{t}')")
            txt = f.evaluate("document.getElementById('view').innerText")
            if "Something went wrong" in txt or len(txt.strip()) < 5: note(f"{cid}/{t}: render problem: {txt[:120]!r}")
            acts = f.evaluate("""Array.from(document.querySelectorAll('#view [data-act]')).map((e,i)=>[i,e.getAttribute('data-act')])""")
            seen = set()
            for i, a in acts:
                if a in SKIP_ACTS or a in seen: continue
                seen.add(a)
                try:
                    f.evaluate(f"(()=>{{const e=document.querySelectorAll('#view [data-act]')[{i}]; if(e && !e.disabled) e.click();}})()")
                    clicked += 1
                    time.sleep(0.05)
                    # submit any open sheet form with defaults where valid
                    f.evaluate("""(()=>{const s=document.querySelector('#sheet form'); if(s){ s.querySelectorAll('input[required]').forEach(i=>{ if(!i.value) i.value = i.type==='number' ? '5' : 'Test'; }); s.requestSubmit ? s.requestSubmit() : s.submit(); } A.closeSheet();})()""")
                except Exception as e:
                    note(f"{cid}/{t}/{a}: {e}")
                f.evaluate(f"A.go('{t}')")
            # submit forms on screen
            forms = f.evaluate("Array.from(document.querySelectorAll('#view form[data-form]')).map(f=>f.getAttribute('data-form'))")
            for fm in forms:
                f.evaluate(f"""(()=>{{const s=document.querySelector('#view form[data-form="{fm}"]'); if(!s) return; s.querySelectorAll('input[required],textarea[required]').forEach(i=>{{ if(!i.value) i.value = i.type==='number' ? '5' : 'Test entry'; }}); s.requestSubmit();}})()""")
                time.sleep(0.05); f.evaluate(f"A.closeSheet(); A.go('{t}')")
        fe = f.evaluate("window.__errs")
        if fe: note(f"{cid}: frame errors {fe}")
        print(f"ok {cid}: {len(tabs)} screens, {clicked} actions exercised")
        if cid in ("games", "casino", "food", "finance"):
            f.evaluate(f"A.go(A.tabs[0].id)"); time.sleep(0.3)
            page.screenshot(path=f"{SHOTS}/app-{cid}.png")

    # Device toggles
    page.click("[data-dev=desktop]"); time.sleep(0.6); page.screenshot(path=f"{SHOTS}/app-desktop-frame.png")
    page.click("[data-dev=tablet]"); time.sleep(0.4)
    page.click("[data-dev=phone]"); time.sleep(0.4)

    # Exports
    for kind, ext in (("html", ".html"), ("spec", ".md"), ("json", ".json"), ("zip", ".zip")):
        with page.expect_download() as d:
            page.click(f"[data-ex={kind}]")
        path = d.value.path(); data = open(path, "rb").read()
        print(f"ok export {kind}: {d.value.suggested_filename} {len(data)} bytes")
        if not d.value.suggested_filename.endswith(ext): note(f"export {kind} bad name")
        if kind == "zip":
            z = zipfile.ZipFile(io.BytesIO(data)); names = z.namelist(); print("   zip:", names)
            if z.testzip() is not None: note("zip CRC failure")
            os.makedirs("/tmp/abzip", exist_ok=True); z.extractall("/tmp/abzip")
        if kind == "html": open("/tmp/ab-export.html", "wb").write(data)
        if kind == "json": json.loads(data)

    # Standalone exported HTML runs on its own (file://)
    sp = ctx.new_page(); serr = []
    sp.on("pageerror", lambda e: serr.append(str(e)))
    sp.goto("file:///tmp/ab-export.html"); sp.wait_for_selector("#screen"); time.sleep(0.3)
    if serr: note(f"standalone html errors: {serr}")
    print("ok standalone html title:", sp.title()); sp.close()

    # Manual wizard flow
    page.goto(BASE + "#/new"); page.wait_for_selector(".cat-opt")
    page.screenshot(path=f"{SHOTS}/02-wizard-step1.png", full_page=True)
    if not page.is_disabled("#next"): note("continue enabled without category")
    page.click(".cat-opt[data-v=fitness]"); page.click("#next")
    page.wait_for_selector("#f-appName")
    page.fill("#f-appName", "Coach Kay"); page.fill("#f-purpose", "Personal training plans and session booking.")
    page.click("#next"); page.wait_for_selector("#f-audience"); page.fill("#f-audience", "Busy professionals")
    page.click("#next"); page.wait_for_selector("[data-multi=features]")
    for fid in ("booking", "chat", "profiles", "payments", "notifications"): page.click(f"[data-multi=features][data-v={fid}]")
    page.screenshot(path=f"{SHOTS}/03-wizard-features.png", full_page=True)
    page.click("#next"); page.wait_for_selector(".plat"); page.click(".plat[data-v=iOS]"); page.click(".plat[data-v=Web]")
    page.click("#next"); page.wait_for_selector(".swatch"); page.click(".swatch[data-v='#4F46E5']")
    page.click("#next"); page.wait_for_selector("[data-bool=needsAuth]"); page.click("[data-bool=needsAuth][data-v='1']")
    page.click("#next"); page.wait_for_selector("#f-monetization"); page.select_option("#f-monetization", "Subscription"); page.fill("#f-price", "$19 per month")
    page.click("#next"); page.wait_for_selector("#launch"); time.sleep(0.8)
    body = page.inner_text("#root")
    for s in ("Due today", "$0 CAD", "$9.99 CAD", "Start 7-day free trial"):
        if s not in body: note(f"checkout missing {s!r}")
    page.screenshot(path=f"{SHOTS}/04-checkout.png", full_page=True)
    page.click("#launch"); page.wait_for_selector(".launch-banner"); time.sleep(1.5)
    page.screenshot(path=f"{SHOTS}/05-app-view.png")
    # sign-in gate in the generated app
    f = [x for x in page.frames if x != page.main_frame][-1]
    if "Welcome to Coach Kay" not in f.inner_text("body"): note("auth gate not shown")
    f.fill("input[name=name]", "Paul"); f.click("button[type=submit]"); time.sleep(0.3)
    tabs = f.evaluate("A.tabs.map(t=>t.id)"); print("ok wizard app tabs:", tabs)
    for need in ("booking", "chat", "profile", "wallet", "notifications", "premium"):
        if need not in tabs: note(f"wizard app missing {need}")
    # template + duplicate
    page.click("#save-tpl"); page.click("#tpl-form button.primary"); time.sleep(0.2)
    page.click("#dup"); page.wait_for_selector("#f-appName")
    if "copy" not in page.input_value("#f-appName"): note("duplicate name")
    # full screen run page
    pid = page.evaluate("AB_STORE.projects().find(p=>p.answers.appName==='Coach Kay').id")
    rp = ctx.new_page(); rerr = []; rp.on("pageerror", lambda e: rerr.append(str(e)))
    rp.goto(BASE + "run.html?id=" + pid); rp.wait_for_selector("#view"); time.sleep(0.4)
    if rerr: note(f"run.html errors {rerr}")
    if "Paul" not in json.dumps(rp.evaluate("A.state")): note("run.html doesn't share data with preview")
    rp.close()
    page.goto(BASE + "#/"); page.wait_for_selector(".project-grid"); time.sleep(0.3)
    page.screenshot(path=f"{SHOTS}/06-dashboard.png", full_page=True)
    page.goto(BASE + "#/templates"); page.wait_for_selector(".project-grid")

    # dark mode + mobile
    m = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    mp = m.new_page(); merr = []; mp.on("pageerror", lambda e: merr.append(str(e)))
    mp.goto(BASE); mp.wait_for_selector(".cat-grid"); mp.screenshot(path=f"{SHOTS}/07-mobile-dashboard-dark.png")
    mp.click("[data-instant=shopping]"); mp.wait_for_selector("#frame"); time.sleep(1.2)
    mp.screenshot(path=f"{SHOTS}/08-mobile-app-view.png", full_page=True)
    sw = mp.evaluate("document.documentElement.scrollWidth"); 
    if sw > 392: note(f"mobile horizontal overflow {sw}")
    mp.goto(BASE + "#/new"); mp.wait_for_selector(".cat-opt"); mp.click(".cat-opt[data-v=kids]")
    sw = mp.evaluate("document.documentElement.scrollWidth")
    if sw > 392: note(f"mobile wizard overflow {sw}")
    mp.screenshot(path=f"{SHOTS}/09-mobile-wizard.png", full_page=True)
    if merr: note(f"mobile errors {merr}")

    real = [e for e in errs if "favicon" not in e]
    if real: note(f"builder console errors: {real[:10]}")
    br.close()

print("\nRESULT:", "PASS" if not problems else f"{len(problems)} problem(s)")
for x in problems: print(" -", x)
