import { Course, photo } from "../api";
import "./style.css";
type Props = {
  course: Course;
  open: () => void;
  toggle: () => void;
  owned: boolean;
  progress?: number;
  reset: () => void;
};
export default function Card({
  course: c,
  open,
  toggle,
  owned,
  progress,
  reset,
}: Props) {
  const { from, to } = c.dailyDurationInMinutes;
  return (
    <article>
      <button className="cover" onClick={open}>
        <img src={photo(c)} alt="" />
        <strong>{c.nameRU}</strong>
      </button>
      <button
        className="plus"
        aria-label={owned ? "Удалить курс" : "Добавить курс"}
        onClick={toggle}
      >
        {owned ? "−" : "+"}
      </button>
      <div className="tags">
        <span>▣ {c.durationInDays} дней</span>
        <span>
          ◷ {from}–{to} мин/день
        </span>
        <span>▂▄▆ {c.difficulty}</span>
      </div>
      {progress !== undefined && (
        <section>
          Прогресс {progress}%<progress value={progress} max="100" />
          <button onClick={open}>
            {progress === 100
              ? "Повторить"
              : progress
                ? "Продолжить"
                : "Начать тренировки"}
          </button>
          <button className="plain" onClick={reset}>
            Сбросить прогресс
          </button>
        </section>
      )}
    </article>
  );
}
