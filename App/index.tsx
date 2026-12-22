import { useEffect, useState } from "react";
import { api, Course, User, Lesson, Summary, percent, photo } from "../api";
import Card from "../Card";
import Auth from "../Auth";
import Training from "../Training";
import "./style.css";
type Modal = "auth" | "menu" | "choose" | "remove" | "reset" | "saved" | "";
export default function App() {
  const [route, navigate] = useState(location.hash),
    [courses, list] = useState<Course[]>([]),
    [user, identify] = useState<User>(),
    [summaries, update] = useState<Record<string, Summary>>({}),
    [detail, show] = useState<Course>(),
    [modal, popup] = useState<Modal>(""),
    [current, select] = useState(""),
    [lessons, load] = useState<Lesson[]>([]),
    [chosen, pick] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [version, retry] = useState(0);
  const [partial, setPartial] = useState(false);
  const [page, id, wid] = route.slice(1).split("/");
  const profile = page === "profile",
    privatePage = profile || page === "training";
  function close() {
    popup("");
    fail("");
  }
  function logout() {
    localStorage.removeItem("fitness-token");
    identify(undefined);
    setPartial(false);
    update({});
    close();
    location.hash = "";
  }
  async function refresh() {
    const session = localStorage.getItem("fitness-token");
    const me = await api<User>("users/me");
    if (!session || session !== localStorage.getItem("fitness-token")) return;
    identify(me);
    const entries = await Promise.allSettled(
      me.selectedCourses.map(
        async (key) =>
          [
            key,
            await api<Summary>("users/me/progress?courseId=" + key),
          ] as const,
      ),
    );
    if (session !== localStorage.getItem("fitness-token")) return;
    setPartial(entries.some((entry) => entry.status === "rejected"));
    update(
      Object.fromEntries(
        entries.flatMap((entry) =>
          entry.status === "fulfilled" ? [entry.value] : [],
        ),
      ),
    );
  }
  async function run(action: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await action();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    function change() {
      navigate(location.hash);
      close();
      window.scrollTo(0, 0);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", escape);
    window.addEventListener("expired", logout);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("expired", logout);
    };
  }, []);
  useEffect(() => {
    void run(async () => {
      list((await api<Course[]>("courses")).sort((a, b) => a.order - b.order));
      if (localStorage.getItem("fitness-token")) await refresh();
    });
  }, [version]);
  useEffect(() => {
    let active = true;
    show(undefined);
    if (page === "course" && id)
      api<Course>("courses/" + encodeURIComponent(id))
        .then((c) => {
          if (active) show(c);
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    return () => {
      active = false;
    };
  }, [page, id, version]);
  function choose(key: string) {
    if (busy) return;
    select(key);
    pick("");
    void run(async () => {
      const items = await api<Lesson[]>("courses/" + key + "/workouts");
      load(items);
      popup("choose");
    });
  }
  function toggle(key: string) {
    if (busy) return;
    select(key);
    if (!user) return popup("auth");
    if (user.selectedCourses.includes(key)) return popup("remove");
    void run(async () => {
      await api("users/me/courses", "POST", { courseId: key });
      await refresh();
      location.hash = "profile";
    });
  }
  const owned = (key: string) => !!user?.selectedCourses.includes(key);
  const warning = error && (
    <p role="alert">
      {error}{" "}
      <button
        className="plain"
        onClick={() => {
          close();
          retry(version + 1);
        }}
      >
        Обновить
      </button>
    </p>
  );
  return (
    <>
      <header>
        <a href="#">
          <b>▶</b> SkyFitnessPro
          <small>Онлайн-тренировки для занятий дома</small>
        </a>
        <button onClick={() => popup(user ? "menu" : "auth")}>
          {user ? user.email.split("@")[0] + " ⌄" : "Войти"}
        </button>
      </header>
      {busy && <div role="status">Загрузка…</div>}
      {!modal && warning}
      {partial && user && (
        <p role="alert">
          Часть данных о прогрессе не загрузилась.{" "}
          <button onClick={() => run(refresh)}>Повторить</button>
        </p>
      )}
      {privatePage && !user ? (
        !busy && (
          <button onClick={() => popup("auth")}>Войдите в аккаунт</button>
        )
      ) : page === "training" ? (
        owned(id) &&
        courses.find((c) => c._id === id)?.workouts.includes(wid) ? (
          <Training
            key={wid + version}
            id={id}
            wid={wid}
            saved={async () => {
              await refresh();
              popup("saved");
            }}
          />
        ) : (
          <p>Тренировка недоступна</p>
        )
      ) : page === "course" ? (
        detail && (
          <>
            <div
              className="banner"
              style={{
                backgroundImage:
                  "linear-gradient(90deg,#091225bb,transparent),url(" +
                  photo(detail) +
                  ")",
              }}
            >
              <h1>{detail.nameRU}</h1>
            </div>
            <h2>Подойдёт для вас, если</h2>
            <div className="grid">
              {detail.fitting.map((item, i) => (
                <div className="reason" key={item}>
                  <b>{i + 1}</b>
                  {item}
                </div>
              ))}
            </div>
            <h2>Направления</h2>
            <div className="grid green">
              {detail.directions.map((d) => (
                <div key={d}>✦ {d}</div>
              ))}
            </div>
            <section className="box">
              <h2>{detail.nameRU}</h2>
              <p>{detail.description}</p>
              <button onClick={() => (owned(id) ? choose(id) : toggle(id))}>
                {owned(id)
                  ? "Начать тренировки"
                  : user
                    ? "Добавить курс"
                    : "Войдите, чтобы добавить курс"}
              </button>
            </section>
          </>
        )
      ) : (
        <>
          {profile ? (
            <>
              <h1>Мой профиль</h1>
              <section className="box">
                <h2>{user?.email.split("@")[0]}</h2>
                <p>Почта — {user?.email}</p>
                <button className="outline" onClick={logout}>
                  Выйти
                </button>
              </section>
              <h2>Мои курсы</h2>
              {!user?.selectedCourses.length && <a href="#">Выбрать курс →</a>}
            </>
          ) : (
            <div className="intro">
              <h1>
                Начните заниматься спортом
                <br /> и улучшите качество жизни
              </h1>
              <aside>
                Измени своё тело
                <br /> за полгода!
              </aside>
            </div>
          )}
          <main className="grid">
            {courses
              .filter((c) => !profile || owned(c._id))
              .map((c) => {
                const key = c._id;
                return (
                  <Card
                    key={key}
                    course={c}
                    owned={owned(key)}
                    open={() =>
                      owned(key)
                        ? choose(key)
                        : (location.hash = "course/" + key)
                    }
                    toggle={() => toggle(key)}
                    reset={() => {
                      if (busy) return;
                      select(key);
                      popup("reset");
                    }}
                    progress={
                      profile && summaries[key]
                        ? percent(
                            summaries[key]?.workoutsProgress?.filter(
                              (p) => p.workoutCompleted,
                            ).length ?? 0,
                            c.workouts.length,
                          )
                        : undefined
                    }
                  />
                );
              })}
          </main>
          <footer>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              Наверх ↑
            </button>
          </footer>
        </>
      )}
      {modal && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) close();
          }}
        >
          <div className="dialog" role="dialog" aria-modal="true">
            <button
              aria-label="Закрыть"
              className="cross plain"
              onClick={close}
            >
              ×
            </button>
            {modal === "auth" && (
              <Auth
                done={async () => {
                  await refresh();
                  close();
                }}
              />
            )}
            {modal === "menu" && (
              <>
                <h2>{user?.email.split("@")[0]}</h2>
                <p>{user?.email}</p>
                <button
                  onClick={() => {
                    close();
                    location.hash = "profile";
                  }}
                >
                  Мой профиль
                </button>
                <button className="outline" onClick={logout}>
                  Выйти
                </button>
              </>
            )}
            {modal === "choose" && (
              <>
                <h2>Выберите тренировку</h2>
                {lessons.map((l) => (
                  <label key={l._id}>
                    <input
                      type="radio"
                      name="lesson"
                      checked={chosen === l._id}
                      onChange={() => pick(l._id)}
                    />
                    {l.name}
                    {summaries[current]?.workoutsProgress?.some(
                      (p) => p.workoutId === l._id && p.workoutCompleted,
                    ) && " ✓ Завершена"}
                  </label>
                ))}
                <button
                  disabled={!chosen}
                  onClick={() => {
                    close();
                    location.hash = "training/" + current + "/" + chosen;
                  }}
                >
                  Начать
                </button>
              </>
            )}
            {(modal === "reset" || modal === "remove") && (
              <>
                <h2>
                  {modal === "reset" ? "Сбросить прогресс" : "Удалить курс"} «
                  {courses.find((c) => c._id === current)?.nameRU}»?
                </h2>
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      if (modal === "reset")
                        await api("courses/" + current + "/reset", "PATCH");
                      else await api("users/me/courses/" + current, "DELETE");
                      await refresh();
                      close();
                    })
                  }
                >
                  Подтвердить
                </button>
                <button className="outline" onClick={close}>
                  Отмена
                </button>
              </>
            )}
            {modal === "saved" && (
              <>
                <h2>Ваш прогресс сохранён!</h2>
                <button onClick={close}>Продолжить</button>
              </>
            )}
            {warning}
          </div>
        </div>
      )}
    </>
  );
}
