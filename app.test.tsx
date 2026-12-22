import { render, screen, fireEvent } from "@testing-library/react";
import Auth from "./Auth";
import { validate, percent } from "./api";
test("registration", () => {
  expect(validate("a@b.ru", "Abcd!!", "Abcd!!")).toBeUndefined();
  expect(validate("bad", "test")).toBeTruthy();
  expect(validate("a@b.ru", "abcdef", "abcdef")).toBeTruthy();
  expect(validate("a@b.ru", "Abcd!!", "123")).toMatch(/совпадают/);
});
test("progress", () => {
  expect(percent(1, 3)).toBe(33);
  expect(percent(0, 0)).toBe(0);
  expect(percent(10, 10)).toBe(100);
});
test("auth error and switch", async () => {
  render(<Auth done={async () => {}} />);
  fireEvent.click(screen.getByText("Войти"));
  expect(await screen.findByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByText("Зарегистрироваться"));
  expect(screen.getByPlaceholderText("Повторите пароль")).toBeTruthy();
});
test("registration requires two special characters", () => {
  expect(validate("test@example.org", "Abcde!", "Abcde!")).toBeTruthy();
});
test("empty course and excess repetitions", () => {
  expect(percent(0, 0)).toBe(0);
  expect(percent(12, 10)).toBe(100);
});
