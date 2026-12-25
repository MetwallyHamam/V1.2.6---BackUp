"""Browser smoke for a built frontend served on loopback with fixture API responses."""

import os
import re
import time
from urllib.error import URLError
from urllib.request import urlopen

from playwright.sync_api import BrowserContext, Page, Route, expect, sync_playwright

BASE = "http://127.0.0.1:4173/MILLENSYS/MIHUB/"
APP = f"{BASE}support-assistant-app"

CALL_CENTER = [
    "support_assistant.call_center.access",
    "support_assistant.call_center.pre_ticket_queue.view",
    "support_assistant.call_center.created_tickets.view",
    "ticket.pre_ticket.queue.view",
    "ticket.view.own",
    "ticket.create",
]
ENGINEER = ["support_assistant.mine.view", "ticket.view.own"]


def mock_api(context: BrowserContext, permissions: list[str]) -> None:
    user = {
        "id": 41,
        "full_name": "Browser smoke agent",
        "username": "smoke",
        "email": "smoke@example.test",
        "user_type": "EMPLOYEE",
        "permissions": permissions,
        "default_page": "home",
        "default_dashboard_scope": "GENERAL",
        "theme_mode": "SYSTEM",
        "theme_preset": "MILLENSYS",
        "preferred_language": "en",
        "require_password_change": False,
    }

    def handle(route: Route) -> None:
        endpoint = route.request.url.split("/api/v1/", 1)[1].split("?", 1)[0]
        if endpoint in {"auth/login", "auth/refresh"}:
            reply = {"access_token": "browser-smoke-access", "refresh_token": "browser-smoke-refresh"}
        elif endpoint in {"auth/me", "auth/me/appearance", "auth/me/language"}:
            if route.request.method == "PUT":
                user.update(route.request.post_data_json)
            reply = user
        elif endpoint == "system/site-settings/support-assistant":
            reply = {"values": {}}
        elif endpoint == "tickets/support-assistant/preferences":
            reply = {"default_tab": "mine", "pinned_ticket_ids": [], "custom_tabs": [], "revision": "initial"}
        elif endpoint == "auth/logout":
            reply = {"ok": True}
        else:
            reply = []
        route.fulfill(json=reply)

    context.route(f"{BASE}backend/api/v1/**", handle)


def sign_in(page: Page) -> None:
    page.goto(APP)
    page.get_by_label("Username or email").fill("smoke")
    page.get_by_label("Password", exact=True).fill("SyntheticSmoke123!")
    page.get_by_role("button", name="Sign in", exact=True).click()


def call_center_flow(page: Page) -> None:
    sign_in(page)
    page.get_by_role("button", name="Quick actions").click()
    page.get_by_role("menuitem", name="Create ticket", exact=True).click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_role("button", name="Back", exact=True).click()
    expect(dialog).to_have_count(0)
    expect(page).to_have_url(APP)

    page.get_by_role("combobox", name="Default tab").click()
    page.get_by_role("option", name="Tickets I created").click()
    page.reload()
    expect(page.get_by_role("tab", name="Tickets I created")).to_have_attribute("aria-selected", "true")

    page.get_by_role("button", name="User profile").click()
    page.get_by_role("menuitem", name="Profile preferences").click()
    page.get_by_role("combobox", name="Theme").click()
    page.get_by_role("option", name="Dark").click()
    with page.expect_request("**/auth/me/appearance") as request:
        page.get_by_role("button", name="Save", exact=True).click()
    assert request.value.post_data_json == {"theme_mode": "DARK", "profile_picture_url": None}
    expect(page.get_by_role("dialog")).to_have_count(0)

    page.get_by_role("button", name="Language", exact=True).click()
    page.get_by_role("menuitem", name="العربية").click()
    expect(page.locator("html")).to_have_attribute("dir", "rtl")
    page.get_by_role("button", name="اللغة", exact=True).click()
    page.get_by_role("menuitem", name="English").click()
    expect(page.locator("html")).to_have_attribute("dir", "ltr")
    page.get_by_role("button", name="User profile").click()
    page.get_by_role("menuitem", name="Logout", exact=True).click()
    expect(page).to_have_url(f"{APP}/login")


def main() -> None:
    for _ in range(30):
        try:
            with urlopen(APP, timeout=1) as response:
                if response.status == 200:
                    break
        except URLError:
            time.sleep(1)
    else:
        raise RuntimeError("The frontend preview did not become ready on 127.0.0.1:4173.")

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("MIHUB_SMOKE_BROWSER"))
        for permissions, width in ((CALL_CENTER, 480), (ENGINEER, 768), ([], 768)):
            context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
            try:
                mock_api(context, permissions)
                page = context.new_page()
                if permissions == CALL_CENTER:
                    call_center_flow(page)
                else:
                    sign_in(page)
                    if permissions == ENGINEER:
                        expect(page.get_by_role("tab", name=re.compile(r"^Mine\b", re.I))).to_be_visible()
                        expect(page.get_by_role("button", name="Create ticket", exact=True)).to_have_count(0)
                    else:
                        expect(page).to_have_url(re.compile(re.escape(f"{APP}/unauthorized") + r"(?:\?.*)?$"))
            finally:
                context.close()
        browser.close()
    print("Support Assistant browser smoke passed for Call Center, Support Engineer, and restricted accounts.")


if __name__ == "__main__":
    main()
