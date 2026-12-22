import { useEffect, useState } from "react";
import { api, Lesson, Progress, percent } from "../api";
import "./style.css";
export default function Training({
  id,
  wid,
  saved,
}: {
  id: string;
  wid: string;
  saved: () => Promise<void>;
}) {
  const [lesson, set] = useState<Lesson>(),
    [values, write] = useState<number[]>([]),
    [editing, edit] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    Promise.all([
      api<Lesson>("workouts/" + wid),
      api<Progress>("users/me/progress?courseId=" + id + "&workoutId=" + wid),
    ])
      .then(([l, p]) => {
        set(l);
        write(l.exercises.map((_, i) => p.progressData?.[i] ?? 0));
      })
      .catch((e) => fail(e.message));
  }, [wid, id]);
  const warning = error && <p role="alert">{error}</p>;
  return (
    <>
      <a href="#profile">← Мои курсы</a>
      {!editing && warning}
      {lesson && (
        <>
          <h1>{lesson.name}</h1>
          {/^https:\/\/([\w-]+\.)?youtube\.com\/embed\//.test(lesson.video) && (
            <iframe title={lesson.name} src={lesson.video} allowFullScreen />
          )}
          <section className="box">
            <h2>Упражнения</h2>
            <div className="grid">
              {lesson.exercises.map((x, i) => (
                <div key={i}>
                  {x.name} · {percent(values[i], x.quantity)}%
                  <progress max={x.quantity || 1} value={values[i]} />
                </div>
              ))}
            </div>
            <button onClick={() => edit(true)}>Заполнить свой прогресс</button>
          </section>
          {editing && (
            <div className="shade">
              <form
                role="dialog"
                className="dialog"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fields = new FormData(e.currentTarget);
                  const progressData = lesson.exercises.map((_, i) =>
                    Number(fields.get(String(i))),
                  );
                  if (
                    progressData.some(
                      (n, i) =>
                        !Number.isInteger(n) ||
                        n < 0 ||
                        n > lesson.exercises[i].quantity,
                    )
                  )
                    return fail("Укажите целое число в пределах задания");
                  wait(true);
                  fail("");
                  try {
                    await api("courses/" + id + "/workouts/" + wid, "PATCH", {
                      progressData,
                    });
                    write(progressData);
                    await saved();
                    edit(false);
                  } catch (err) {
                    fail((err as Error).message);
                  } finally {
                    wait(false);
                  }
                }}
              >
                <h2>Мой прогресс</h2>
                {lesson.exercises.map((x, i) => (
                  <label key={i}>
                    {x.name}
                    <input
                      name={String(i)}
                      type="number"
                      min="0"
                      max={x.quantity}
                      required
                      defaultValue={values[i]}
                    />
                  </label>
                ))}
                {warning}
                <button disabled={busy}>Сохранить</button>
                <button
                  disabled={busy}
                  type="button"
                  className="outline"
                  onClick={() => {
                    fail("");
                    edit(false);
                  }}
                >
                  Отмена
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </>
  );
}
