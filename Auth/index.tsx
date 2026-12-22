import { useState } from "react";
import { api, validate } from "../api";
import "./style.css";
export default function Auth({ done }: { done: () => Promise<void> }) {
  const [register, set] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      noValidate
      className="auth"
      onSubmit={async (e) => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget),
          email = String(fields.get("email")).trim(),
          password = String(fields.get("password"));
        const issue = validate(
          email,
          password,
          register ? String(fields.get("repeat")) : undefined,
        );
        if (issue) return fail(issue);
        wait(true);
        fail("");
        try {
          if (register) {
            await api("auth/register", "POST", { email, password });
            set(false);
          }
          const { token } = await api<{ token: string }>("auth/login", "POST", {
            email,
            password,
          });
          localStorage.setItem("fitness-token", token);
          await done();
        } catch (err) {
          fail((err as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      <h2>SkyFitnessPro</h2>
      <input
        name="email"
        placeholder="Эл. почта"
        type="email"
        autoComplete="email"
      />
      <input
        name="password"
        placeholder="Пароль"
        type="password"
        autoComplete={register ? "new-password" : "current-password"}
      />
      {register && (
        <input
          name="repeat"
          placeholder="Повторите пароль"
          type="password"
          autoComplete="new-password"
        />
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>
        {register ? "Зарегистрироваться" : "Войти"}
      </button>
      <button
        disabled={busy}
        type="button"
        className="outline"
        onClick={() => {
          set(!register);
          fail("");
        }}
      >
        {register ? "Войти" : "Зарегистрироваться"}
      </button>
    </form>
  );
}
