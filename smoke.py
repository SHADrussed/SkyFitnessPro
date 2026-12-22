"""Run against the production preview on port 4191 with Playwright and Chromium."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright

def check(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 850})
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type in ("error","warning") else None)
    yoga = json.loads(Path("fixtures/yoga.json").read_text())
    page.route("**/api/fitness/courses",lambda route: route.fulfill(path="fixtures/courses.json"))
    page.route("**/api/fitness/courses/"+yoga["_id"],lambda route: route.fulfill(path="fixtures/yoga.json"))
    page.goto("http://127.0.0.1:4191/")
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    def click(text):
        page.get_by_text(text, exact=True).click()
    try:
        page.locator("article").first.wait_for()
        print(width, "fixtures", page.locator("article").count(), errors, flush=True)
        fits()
        click("Йога")
        page.get_by_text("Направления").wait_for()
        fits()
    except Exception:
        print(page.locator("body").inner_text(), errors, flush=True)
        raise
    state = {"selectedCourses": [], "email":"demo@example.test"}
    progress = {}
    key = page.url.split("/")[-1]
    def mock(route):
        req = route.request
        path = req.url.split("/fitness/")[-1]
        if path.startswith("courses/") and path.count("/") == 1 or path == "courses":
            return route.fallback()
        data = {}
        if path == "auth/login":
            data = {"token":"test"}
        elif path == "users/me":
            data = state
        elif path == "users/me/courses":
            assert req.post_data_json["courseId"] == key
            state["selectedCourses"] = [key]
        elif path.startswith("users/me/courses/"):
            assert req.method == "DELETE"
            state["selectedCourses"] = []
        elif path.startswith("users/me/progress"):
            data = progress if "workoutId" in path else ({"workoutsProgress":[progress]} if progress else {})
        elif path.endswith("/reset"):
            progress.clear()
        elif path.endswith("/workouts"):
            data = [{"_id": lesson, "name":"Разминка"}]
        elif path == "workouts/"+lesson:
            data = {"name":"Разминка", "video":"", "exercises":[{"name":"Шаги","quantity":5}]}
        elif path.endswith("/workouts/"+lesson):
            assert req.post_data_json == {"progressData":[5]}
            progress.update(workoutId=lesson, workoutCompleted=True, progressData=[5])
        else:
            raise ValueError(path)
        route.fulfill(json=data)
    lesson = yoga["workouts"][0]
    page.route("**/api/fitness/**", mock)
    click("Войдите, чтобы добавить курс")
    page.get_by_placeholder("Эл. почта").fill(state["email"])
    page.get_by_placeholder("Пароль").fill("Mock!!")
    page.locator("form button").first.click()
    click("Добавить курс")
    click("Начать тренировки")
    click("Разминка")
    click("Начать")
    click("Заполнить свой прогресс")
    page.get_by_role("spinbutton").fill("6")
    click("Сохранить")
    assert not progress
    page.get_by_role("spinbutton").fill("5")
    click("Сохранить")
    click("Продолжить")
    fits()
    page.reload()
    page.get_by_text("Шаги · 100%").wait_for()
    click("← Мои курсы")
    page.get_by_text("Прогресс 0%", exact=False).wait_for(state="hidden")
    click("Продолжить")
    page.get_by_text("Разминка ✓ Завершена").wait_for()
    page.get_by_label("Закрыть").click()
    click("Сбросить прогресс")
    click("Подтвердить")
    page.get_by_text("Прогресс 0%").wait_for()
    page.get_by_label("Удалить курс").click()
    click("Подтвердить")
    page.get_by_text("Выбрать курс →").wait_for()
    click("Выйти")
    page.get_by_text("Войти",exact=True).wait_for()
    assert not errors, errors
    print(width, "OK")
    page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--no-sandbox"])
    for width in [1366,390]:
        check(browser, width)
    browser.close()
