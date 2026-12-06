#!/usr/bin/env python3
"""Playwright QA for Monster Motel, using iPhone 14 emulation (portrait + touch)."""
from __future__ import annotations

import http.server
import json
import os
import socketserver
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOT = ROOT / "qa"
PORT = 8765
BASE = f"http://127.0.0.1:{PORT}"
CHROME = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome-stable")

failures = []
logs = []


def log(msg):
    print(msg, flush=True)
    logs.append(msg)


def ok(name, cond, detail=""):
    if cond:
        log(f"  PASS  {name}")
        return True
    failures.append(name)
    log(f"  FAIL  {name}  {detail}")
    return False


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        return


def start_server():
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), QuietHandler)
    httpd.allow_reuse_address = True
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


def start_game(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(f"{BASE}/?e2e=1", wait_until="networkidle")
    title = page.locator("#title-screen")
    if title.is_visible():
        page.locator("#btn-start").tap()
        page.wait_for_timeout(450)
    page.wait_for_function("() => window.Motel && window.Motel.getState()")
    return errors


def main():
    SHOT.mkdir(exist_ok=True)
    httpd = start_server()
    time.sleep(0.2)

    with sync_playwright() as p:
        device = {k: v for k, v in p.devices["iPhone 14"].items() if k != "default_browser_type"}
        browser = p.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        context = browser.new_context(**device)
        page = context.new_page()

        # 1. load
        log("== load ==")
        errors = start_game(page)
        ok("HUD cash visible", page.locator("#cash").is_visible())
        ok("dock visible", page.locator("#dock").is_visible())
        vp = page.viewport_size
        ok("portrait viewport", vp["width"] < vp["height"], f"{vp}")
        ok("has touch", context._impl_obj._options.get("has_touch", True) or device.get("has_touch"))
        ok("no console errors on load", errors == [], "\n".join(errors))
        page.screenshot(path=str(SHOT / "iphone14-portrait.png"))
        log(f"  saved {SHOT / 'iphone14-portrait.png'}")

        # 2. PWA
        log("== PWA ==")
        tags = page.evaluate(
            """() => {
              const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.content || null;
              return {
                capable: meta("apple-mobile-web-app-capable"),
                mobileCapable: meta("mobile-web-app-capable"),
                status: meta("apple-mobile-web-app-status-bar-style"),
                title: meta("apple-mobile-web-app-title"),
                icon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
                manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href"),
                viewport: document.querySelector('meta[name="viewport"]')?.content || "",
              };
            }"""
        )
        ok("apple-mobile-web-app-capable", tags["capable"] == "yes", tags)
        ok("mobile-web-app-capable", tags["mobileCapable"] == "yes")
        ok("status-bar-style", tags["status"] == "black-translucent")
        ok("apple title", tags["title"] == "Monster Motel")
        ok("apple-touch-icon", "icon-180" in (tags["icon"] or ""))
        ok("manifest link", "manifest.json" in (tags["manifest"] or ""))
        ok("no pinch zoom viewport", "user-scalable=no" in tags["viewport"] and "viewport-fit=cover" in tags["viewport"])
        manifest = page.evaluate("async () => (await fetch('./manifest.json')).json()")
        ok("manifest standalone", manifest.get("display") == "standalone")
        ok("manifest portrait", manifest.get("orientation") == "portrait")
        ok("manifest icons", len(manifest.get("icons") or []) >= 2)

        # 3. clean + check-in
        log("== check-in ==")
        errors.clear()
        page.evaluate(
            """() => {
              const s = window.Motel.getState();
              s.cash = 25;
              s.queue = [];
              s.rooms.forEach((r, i) => { r.guest = null; r.dirty = i !== 0; r.goo = false; });
              s.rooms[0].dirty = false;
              s.arriveIn = 999999;
              s.queue = [{
                id: "g-test", type: "goblin", name: "Grimble",
                patience: 40000, left: 10000, arrivedAt: s.time, quick: false, met: false
              }];
              window.Motel.setState(s);
            }"""
        )
        before = page.evaluate("() => window.Motel.getState().cash")
        page.wait_for_selector('.guest-chip[data-gid="g-test"]')
        page.wait_for_timeout(200)
        page.locator('.guest-chip[data-gid="g-test"]').tap(timeout=5000)
        page.wait_for_timeout(150)
        page.locator(".room.empty").first.tap(timeout=5000)
        occupied = page.evaluate("() => window.Motel.getState().rooms.some(r => r.guest && r.guest.name === 'Grimble')")
        ok("checked Grimble in", occupied)
        page.evaluate("() => window.Motel.tick(15000)")
        after = page.evaluate("() => window.Motel.getState()")
        ok("cash increased after stay", after["cash"] > before, after["cash"])
        ok("guest served", after["stats"]["served"] > 0)
        ok("review written", len(after["reviews"]) > 0)
        ok("no errors during check-in", errors == [], "\n".join(errors))

        # 4. save/load
        log("== save/load ==")
        page.evaluate(
            """() => {
              const s = window.Motel.getState();
              s.cash = 1337;
              s.lifetime = 2000;
              s.stars = 3.3;
              s.rooms[0].level = 4;
              s.staff.maid = 1;
              window.Motel.setState(s);
              window.Motel.save();
            }"""
        )
        page.reload(wait_until="networkidle")
        title = page.locator("#title-screen")
        if title.is_visible():
            page.locator("#btn-start").tap()
        loaded = page.evaluate(
            """() => {
              const s = window.Motel.getState();
              return { cash: s.cash, level: s.rooms[0].level, maid: s.staff.maid, stars: s.stars };
            }"""
        )
        ok("cash persisted", loaded["cash"] == 1337, loaded)
        ok("room level persisted", loaded["level"] == 4)
        ok("staff persisted", loaded["maid"] == 1)
        ok("stars persisted", loaded["stars"] == 3.3)

        # 5. offline earnings
        log("== offline ==")
        # Hook tests the 3h cap. Also verify a true reload by freezing lastTick
        # so the pagehide save handler cannot clobber the stored clock.
        page.evaluate(
            """() => {
              const s = window.Motel.getState();
              s.cash = 40;
              s.lifetime = Math.max(s.lifetime, 40);
              s.staff = { maid: 1, bellhop: 1, manager: 0 };
              s.rooms.forEach((r) => { r.dirty = false; r.goo = false; r.guest = null; });
              s.queue = [];
              s.arriveIn = 200;
              s.maidCd = 0;
              s.bellCd = 0;
              window.Motel.setState(s);
            }"""
        )
        info = page.evaluate("() => window.Motel.applyAway(4 * 60 * 60 * 1000)")
        log(f"  applyAway: {info}")
        modal = page.locator("#modal")
        visible = False
        try:
            modal.wait_for(state="visible", timeout=4000)
            visible = True
        except Exception as e:
            log("  modal wait: " + str(e))
        ok("away popup shown", visible, info)
        if visible:
            text = page.locator("#modal-card").inner_text()
            ok("away title", "While you were away" in text, text)
            ok("capped at 3 hours", "capped at 3 hours" in text, text)
            earned = page.locator(".modal-cash").inner_text()
            ok("earned amount shown", earned.startswith("+$") and earned != "+$0", earned)
            cash = page.evaluate("() => window.Motel.getState().cash")
            ok("cash grew after offline", cash > 40, cash)
            ok("offline info capped flag", bool(info and info.get("capped")), info)
            page.screenshot(path=str(SHOT / "iphone14-away.png"))
            page.locator("#modal-card button").first.tap()

        # reload path: persist a stale lastTick without the live save() stamp
        page.evaluate(
            """() => {
              window._qaSkipSave = true;
              const raw = window.Motel.getState();
              raw.lastTick = Date.now() - 2 * 60 * 60 * 1000;
              raw.staff = { maid: 1, bellhop: 1, manager: 0 };
              raw.rooms.forEach((r) => { r.dirty = false; r.goo = false; r.guest = null; });
              raw.arriveIn = 200;
              const before = raw.cash;
              localStorage.setItem(window.Motel.key, JSON.stringify(raw));
              window._qaCashBefore = before;
            }"""
        )
        page.reload(wait_until="networkidle")
        # returning save skips the title screen and should show the away modal
        visible2 = False
        try:
            page.locator("#modal").wait_for(state="visible", timeout=4000)
            visible2 = True
        except Exception as e:
            log("  reload modal wait: " + str(e))
            if page.locator("#title-screen").is_visible():
                page.locator("#btn-start").tap()
                try:
                    page.locator("#modal").wait_for(state="visible", timeout=2000)
                    visible2 = True
                except Exception as e2:
                    log("  after start: " + str(e2))
        ok("away popup after reload", visible2)
        if visible2:
            text = page.locator("#modal-card").inner_text()
            ok("reload away title", "While you were away" in text, text)
            page.locator("#modal-card button").first.tap()

        # 6. mute
        log("== mute ==")
        # start if title somehow showing
        if page.locator("#title-screen").is_visible():
            page.locator("#btn-start").tap()
        before_m = page.evaluate("() => window.Motel.getState().muted")
        page.locator("#btn-mute").tap()
        after_m = page.evaluate("() => window.Motel.getState().muted")
        ok("mute toggles", after_m != before_m, f"{before_m} -> {after_m}")
        page.reload(wait_until="networkidle")
        loaded_m = page.evaluate("() => window.Motel.getState().muted")
        ok("mute persisted", loaded_m == after_m)

        # 7. sheets via touch
        log("== sheets ==")
        if page.locator("#title-screen").is_visible():
            page.locator("#btn-start").tap()
        page.locator('#dock button[data-sheet="shop"]').tap()
        ok("shop opens", page.locator("#sheet").is_visible() and page.locator("#sheet-title").inner_text() == "Shop")
        page.locator('#dock button[data-sheet="staff"]').tap()
        ok("staff opens", page.locator("#sheet-title").inner_text() == "Staff")
        ok("ghost maid listed", page.get_by_text("Ghost Maid").count() > 0)
        page.locator('#dock button[data-sheet="reviews"]').tap()
        ok("reviews opens", page.locator("#sheet-title").inner_text() == "Reviews")
        page.locator('.sheet-head [data-close="sheet"]').tap()
        ok("sheet closes", not page.locator("#sheet").is_visible())

        # 8. pacing
        log("== pacing (5 + 10 min autoplay) ==")
        # fresh game for a fair pace test
        page.evaluate("() => { window.Motel.newGame(); window.Motel.start(); }")
        t0 = time.time()
        five = page.evaluate("() => window.Motel.autoPlay(5 * 60 * 1000)")
        log(f"  5min result ({time.time()-t0:.1f}s wall): {json.dumps(five)}")
        ok("5min lifetime > 200", five["lifetime"] > 200, five)
        ok("5min served > 8", five["served"] > 8, five)
        ok("5min progress (rooms/staff/reviews)", five["rooms"] >= 4 or five["staff"]["maid"] >= 1 or five["reviews"] >= 5, five)
        t1 = time.time()
        ten = page.evaluate("() => window.Motel.autoPlay(5 * 60 * 1000)")
        log(f"  10min result ({time.time()-t1:.1f}s wall): {json.dumps(ten)}")
        ok("10min lifetime > 800", ten["lifetime"] > 800, ten)
        ok("10min served > 20", ten["served"] > 20, ten)
        ok("10min rooms or maid", ten["rooms"] >= 5 or ten["staff"]["maid"] >= 1, ten)
        ok("10min reviews > 5", ten["reviews"] > 5, ten)
        live = page.evaluate(
            """() => {
              const s = window.Motel.getState();
              const dirty = s.rooms.filter(r => !r.guest && (r.dirty || r.goo)).length;
              const ready = s.rooms.filter(r => !r.guest && !r.dirty && !r.goo).length;
              const occ = s.rooms.filter(r => r.guest).length;
              return { dirty, ready, occ, queue: s.queue.length, cash: s.cash, staff: s.staff };
            }"""
        )
        log(f"  live: {json.dumps(live)}")
        ok("world still moving", live["occ"] > 0 or live["queue"] > 0 or live["dirty"] > 0 or live["staff"]["maid"] > 0, live)
        page.screenshot(path=str(SHOT / "iphone14-midgame.png"))

        context.close()
        browser.close()

    httpd.shutdown()
    log("")
    if failures:
        log(f"{len(failures)} FAILED: {', '.join(failures)}")
        return 1
    log("ALL PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
