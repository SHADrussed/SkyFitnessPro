export type Course = {
  _id: string;
  nameRU: string;
  nameEN: string;
  description: string;
  directions: string[];
  fitting: string[];
  workouts: string[];
  durationInDays: number;
  dailyDurationInMinutes: { from: number; to: number };
  difficulty: string;
  order: number;
};
export type User = { email: string; selectedCourses: string[] };
export type Lesson = {
  _id: string;
  name: string;
  video: string;
  exercises: { name: string; quantity: number }[];
};
export type Progress = {
  workoutId: string;
  workoutCompleted?: boolean;
  progressData?: number[];
};
export type Summary = { workoutsProgress?: Progress[] };
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const token = localStorage.getItem("fitness-token");
  const response = await fetch(
    "https://wedev-api.sky.pro/api/fitness/" + path,
    {
      method,
      signal: AbortSignal.timeout(15000),
      headers: {
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(token && !path.startsWith("auth/")
          ? { Authorization: "Bearer " + token }
          : {}),
      },
      body: JSON.stringify(data),
    },
  ).catch(() => {
    throw Error(
      "Сервер недоступен. Проверьте подключение и повторите попытку.",
    );
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (
      response.status === 401 &&
      token &&
      token === localStorage.getItem("fitness-token") &&
      !path.startsWith("auth/")
    ) {
      localStorage.removeItem("fitness-token");
      window.dispatchEvent(new Event("expired"));
    }
    throw Error(result?.message || "Ошибка сервера " + response.status);
  }
  if (method === "GET" && !result) throw Error("Сервер не вернул данные");
  return result;
}
export function validate(email: string, password: string, repeat?: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Введите корректный email";
  if (!password) return "Введите пароль";
  if (repeat !== undefined) {
    if (
      password.length < 6 ||
      !/[A-Z]/.test(password) ||
      (password.match(/[^a-zA-Z0-9\s]/g)?.length ?? 0) < 2
    )
      return "Минимум 6 символов, заглавная латинская буква и два спецсимвола";
    if (password !== repeat) return "Пароли не совпадают";
  }
}
export function percent(done: number, total: number) {
  return total ? Math.min(100, Math.round((done / total) * 100)) : 0;
}
export function photo(c: Course) {
  const ids: Record<string, string> = {
    Yoga: "1544367567-0f2fcb009e0b",
    Stretching: "1518310383802-640c2de311b2",
    BodyFlex: "1571019613454-1cb2f99b2d8b",
    Fitness: "1517836357463-d25dfeac3438",
    StepAirobic: "1518611012118-696072aa579a",
  };
  return "./" + (ids[c.nameEN] ?? ids.Fitness) + ".jpg";
}
