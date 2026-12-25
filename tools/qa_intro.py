"""Shared QA step: leave the disclaimer and boot screens the way a player does."""


def pass_intro(page):
    if page.locator('#fan-disclaimer-screen').is_visible():
        page.click('#btn-enter-terminal')
        page.click('#btn-skip-intro')
