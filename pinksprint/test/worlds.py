"""Worlds test: the two new backgrounds (קופה ראשית 10,000, הישרדות 16,000 — D29 doubled every world
price) are in the shop, locked until
bought, cost exactly their price, unlock and select on purchase, and the run in them renders — in the
3D scene and in the 2D fallback when WebGL is unavailable."""
import sys, json, os
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8123/index.html"
TAG = sys.argv[2] if len(sys.argv) > 2 else "worlds"
OUT = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(OUT, exist_ok=True)
errors, r = [], {}
# The profile is seeded once per browser context (init scripts run on every load, so only seed when the
# save is missing — otherwise a reload after a purchase would reset it).
SEED = 'try{if(!localStorage.getItem("pink-sprint.v1"))localStorage.setItem("pink-sprint.v1",JSON.stringify(%s));}catch(e){}'
ALL = ["mia", "adi", "noy", "shaked"]   # D28: doron removed
RUN = """(()=>{const g=document.querySelector('.ps-scene-game'),a=document.querySelector('.ps-game-art');
 let items=[];try{items=JSON.parse(g?.dataset.items||'[]')}catch(e){}
 return {mode:document.querySelector('.ps-stage')?.dataset.mode||'',renderer:g?.dataset.renderer||a?.dataset.renderer||'',
  theme:g?.dataset.trainTheme||'',phase:g?.dataset.phase||'',items:items.length,trains:(()=>{try{return JSON.parse(g?.dataset.trainPositions||'[]').length}catch(e){return -1}})(),
  dialog:!!document.querySelector('dialog[open]')};})()"""

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])

    def open_page(profile, no_gl=False):
        ctx = b.new_context(viewport={"width": 430, "height": 900}, device_scale_factor=1, locale="he-IL")
        pg = ctx.new_page()
        pg.add_init_script("window.__psScoresCfg={pantry:\'\'};")   # keep this test off the shared board
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.on("console", lambda m: errors.append(f"console.error: {m.text[:200]}") if m.type == "error" and "favicon" not in m.text else None)
        pg.add_init_script("localStorage.setItem('ps_ok','1');localStorage.setItem('pink-sprint.intro.v1','true');window.__psDebugOn=true;")
        if no_gl:
            pg.add_init_script("(()=>{const orig=HTMLCanvasElement.prototype.getContext;"
                               "HTMLCanvasElement.prototype.getContext=function(t,...a){if(String(t).startsWith('webgl'))return null;return orig.call(this,t,...a);};})()")
        pg.add_init_script(SEED % json.dumps(profile))
        pg.goto(URL, wait_until="load")
        pg.wait_for_timeout(1500)
        return ctx, pg

    try:
        ctx, page = open_page({"coins": 20000, "owned": ALL, "runner": "mia", "world": 0, "worlds": [0]})

        # --- the worlds list: seven of them, the last two locked with their prices (D29: x2) ---
        r["prices"] = page.evaluate("""(()=>[...document.querySelectorAll('.ps-home .ps-worlds button')].map(x=>x.querySelector('.ps-world-lock')?.textContent?.trim()||''))()""")
        r["home_worlds"] = page.evaluate("""(()=>[...document.querySelectorAll('.ps-home .ps-worlds button')].map(x=>({
            w:+x.dataset.world, owned:x.dataset.owned, pressed:x.getAttribute('aria-pressed'),
            name:x.querySelector('strong')?.textContent||'', sub:x.querySelector('small')?.textContent||'',
            lock:x.querySelector('.ps-world-lock')?.textContent?.trim()||''})))()""")
        r["home_count"] = page.evaluate("document.querySelectorAll('.ps-home .ps-worlds button').length")
        page.screenshot(path=f"{OUT}/{TAG}-01-home-worlds.png")
        # the CSS marks for the two new worlds are drawn (not an empty box)
        r["icons"] = page.evaluate("""(()=>{const out={};for(const i of [5,6]){
            const a=document.querySelector(`.ps-world-icon-${i} i`),e=document.querySelector(`.ps-world-icon-${i} em`);
            const drawn=(el)=>!!el&&(getComputedStyle(el).backgroundImage!=='none'||parseFloat(getComputedStyle(el).borderTopWidth)>0);
            out[i]={i:drawn(a),em:drawn(e),w:Math.round(a?.getBoundingClientRect().width||0),h:Math.round(a?.getBoundingClientRect().height||0)};}
            return out;})()""")

        # --- not enough coins: הישרדות (16,000) stays locked and the game says how much is missing ---
        # 12,000 in the bank: enough for קופה ראשית (10,000), not enough for הישרדות (16,000).
        page.evaluate("(()=>{const p=JSON.parse(localStorage.getItem('pink-sprint.v1'));p.coins=12000;p.world=0;p.worlds=[0];localStorage.setItem('pink-sprint.v1',JSON.stringify(p));})()")
        page.reload(wait_until="load")
        page.wait_for_timeout(1000)
        page.click(".ps-home .ps-worlds button[data-world='6']")
        page.wait_for_timeout(250)
        r["poor_msg"] = page.inner_text(".ps-home .ps-message") if page.query_selector(".ps-home .ps-message") else ""
        r["poor_no_dialog"] = page.evaluate("!document.querySelector('.ps-world-purchase')")
        r["poor_profile"] = page.evaluate("JSON.parse(localStorage.getItem('pink-sprint.v1')||'{}')")
        page.screenshot(path=f"{OUT}/{TAG}-02-poor.png")

        # --- buy קופה ראשית (world 5, 10000): confirm first, then it is owned and selected ---
        page.click(".ps-home .ps-worlds button[data-world='5']")
        page.wait_for_timeout(250)
        r["confirm5"] = page.inner_text(".ps-world-purchase p") if page.query_selector(".ps-world-purchase") else ""
        page.screenshot(path=f"{OUT}/{TAG}-03-confirm-5.png")
        page.click(".ps-world-purchase button.ps-primary")
        page.wait_for_timeout(700)
        prof = page.evaluate("JSON.parse(localStorage.getItem('pink-sprint.v1')||'{}')")
        r["after5"] = {"world": prof.get("world"), "worlds": prof.get("worlds"), "coins": prof.get("coins")}
        r["msg5"] = page.inner_text(".ps-home .ps-message") if page.query_selector(".ps-home .ps-message") else ""
        r["tag5"] = (page.inner_text(".ps-zone") if page.query_selector(".ps-zone") else "").replace("\n", " ")
        r["worlds_after5"] = page.evaluate("""(()=>[...document.querySelectorAll('.ps-home .ps-worlds button')].map(x=>({w:+x.dataset.world,owned:x.dataset.owned,pressed:x.getAttribute('aria-pressed'),lock:x.querySelector('.ps-world-lock')?.textContent?.trim()||''})))()""")
        page.wait_for_timeout(600)
        page.screenshot(path=f"{OUT}/{TAG}-04-bought-5.png")
        r["home5"] = page.evaluate("""(()=>{const t=document.querySelector('.ps-track'),c=document.querySelector('.ps-home-art'),g=document.querySelector('.ps-scene-home');
            return {label:t?.getAttribute('aria-label')||'',renderer:c?.dataset.renderer||g?.dataset.renderer||'',
                    homeWorld:c?.dataset.homeWorld||g?.dataset.homeWorld||'',zone:document.querySelector('.ps-zone')?.textContent||''};})()""")

        # --- run in קופה ראשית ---
        page.click(".ps-primary")
        page.wait_for_timeout(5200)
        r["run5"] = page.evaluate(RUN)
        page.screenshot(path=f"{OUT}/{TAG}-05-run-5.png")
        page.keyboard.press("Escape")
        page.wait_for_timeout(400)
        r["pause5"] = page.evaluate("document.querySelector('.ps-stage')?.dataset.mode")
        page.click(".ps-secondary:has-text('לסיים')")
        page.wait_for_timeout(600)
        page.click(".ps-secondary:has-text('בחזרה למסלול')")
        page.wait_for_timeout(700)

        # --- the wardrobe shop lists them too ---
        page.click(".ps-tabs button:nth-child(3)")
        page.wait_for_timeout(700)
        r["shop_worlds"] = page.evaluate("""(()=>[...document.querySelectorAll('.ps-world-shop button')].map(x=>({
            w:+x.dataset.world, owned:x.dataset.owned, pressed:x.getAttribute('aria-pressed'),
            text:x.textContent.replace(/\\s+/g,' ').trim()})))()""")
        page.screenshot(path=f"{OUT}/{TAG}-06-shop.png")

        # --- buy הישרדות (world 6, 16000) with exactly 16000 in the bank ---
        page.evaluate("(()=>{const p=JSON.parse(localStorage.getItem('pink-sprint.v1'));p.coins=16000;localStorage.setItem('pink-sprint.v1',JSON.stringify(p));})()")
        page.reload(wait_until="load")
        page.wait_for_timeout(1000)
        page.click(".ps-home .ps-worlds button[data-world='6']")
        page.wait_for_timeout(250)
        r["confirm6"] = page.inner_text(".ps-world-purchase p") if page.query_selector(".ps-world-purchase") else ""
        page.click(".ps-world-purchase button.ps-primary")
        page.wait_for_timeout(700)
        prof = page.evaluate("JSON.parse(localStorage.getItem('pink-sprint.v1')||'{}')")
        r["after6"] = {"world": prof.get("world"), "worlds": prof.get("worlds"), "coins": prof.get("coins")}
        r["tag6"] = (page.inner_text(".ps-zone") if page.query_selector(".ps-zone") else "").replace("\n", " ")
        page.wait_for_timeout(600)
        page.screenshot(path=f"{OUT}/{TAG}-07-bought-6.png")
        page.click(".ps-primary")
        page.wait_for_timeout(5200)
        r["run6"] = page.evaluate(RUN)
        page.screenshot(path=f"{OUT}/{TAG}-08-run-6.png")
        page.keyboard.press("Escape")
        page.wait_for_timeout(400)

        # --- the save survives a reload: both worlds stay owned and הישרדות stays selected ---
        page.reload(wait_until="load")
        page.wait_for_timeout(1200)
        r["after_reload"] = page.evaluate("""(()=>{const p=JSON.parse(localStorage.getItem('pink-sprint.v1')||'{}');const t=document.querySelector('.ps-track');
            return {world:p.world,worlds:p.worlds,label:t?.getAttribute('aria-label')||'',
                    pressed:[...document.querySelectorAll('.ps-home .ps-worlds button')].filter(x=>x.getAttribute('aria-pressed')==='true').map(x=>+x.dataset.world)};})()""")

        # --- a world already owned never charges again ---
        page.click(".ps-home .ps-worlds button[data-world='5']")
        page.wait_for_timeout(500)
        r["reclick"] = page.evaluate("JSON.parse(localStorage.getItem('pink-sprint.v1')||'{}')")
        r["reclick_dialog"] = page.evaluate("!!document.querySelector('.ps-world-purchase')")
        r["reclick_label"] = page.evaluate("document.querySelector('.ps-track')?.getAttribute('aria-label')||''")
        ctx.close()

        # --- 2D fallback (no WebGL): both new worlds still draw, with their own art ---
        ctx2, p2 = open_page({"coins": 0, "owned": ALL, "runner": "mia", "world": 5, "worlds": [0, 5, 6]}, no_gl=True)
        p2.wait_for_timeout(800)
        r["fallback_home5"] = p2.evaluate("""(()=>{const c=document.querySelector('.ps-home-art'),g=document.querySelector('.ps-scene-home');
            return {label:document.querySelector('.ps-track')?.getAttribute('aria-label')||'',renderer:c?.dataset.renderer||g?.dataset.renderer||''};})()""")
        p2.screenshot(path=f"{OUT}/{TAG}-09-fallback5-home.png")
        p2.click(".ps-primary")
        p2.wait_for_timeout(5000)
        r["fallback_run5"] = p2.evaluate(RUN)
        p2.screenshot(path=f"{OUT}/{TAG}-10-fallback5-run.png")
        p2.keyboard.press("Escape")
        p2.wait_for_timeout(400)
        p2.click(".ps-secondary:has-text('לסיים')")
        p2.wait_for_timeout(600)
        p2.click(".ps-secondary:has-text('בחזרה למסלול')")
        p2.wait_for_timeout(600)
        p2.click(".ps-home .ps-worlds button[data-world='6']")
        p2.wait_for_timeout(900)
        r["fallback_home6"] = p2.evaluate("document.querySelector('.ps-track')?.getAttribute('aria-label')||''")
        p2.screenshot(path=f"{OUT}/{TAG}-11-fallback6-home.png")
        p2.click(".ps-primary")
        p2.wait_for_timeout(5000)
        r["fallback_run6"] = p2.evaluate(RUN)
        p2.screenshot(path=f"{OUT}/{TAG}-12-fallback6-run.png")
        ctx2.close()
    except Exception as e:
        errors.append("test: " + str(e))
    try:
        b.close()
    except Exception:
        pass

print(json.dumps({"results": r, "errors": errors}, ensure_ascii=False, indent=1))
