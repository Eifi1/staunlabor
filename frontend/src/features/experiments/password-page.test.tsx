/**
 * The page of how long a password holds against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; a word more and one less, the slow method, two recipes of equal worth; the sliders' ends; a check case's "Set it
 * up"; the preview. No field of the page takes a password, and a test holds it to that.
 *
 * The page stands still, so no frame is waited for; the preview's words are the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PasswordPage, PasswordPreview } from "./password-page";

const X = E.password;
const P = X.play;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const drawn = () => screen.findByRole("img", { name: X.view });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const choose = (kind: keyof typeof X.kinds) =>
  fireEvent.change(screen.getByRole("combobox", { name: P.kind }), { target: { value: kind } });
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(line));
const line = (words: string, characters: string, which: "words" | "characters" | "even", ratio = "") =>
  `${fill(X.status.times, { words, characters })} ${fill(X.status[which], { ratio })}`;

beforeEach(() => {
  mockExperiments();
});

describe("how long a password holds", () => {
  it("lets five words beat eight characters from the start, every equation explained", async () => {
    renderWithProviders(<PasswordPage />);
    expect(await drawn()).toBeInTheDocument();
    await says(line("20 years", "1.6 days", "words", "4,664"));
    expect(screen.getByRole("img", { name: X.pieces.view })).toBeInTheDocument();
    // Five words, eight characters, and the habit's word, capital, digit and sign.
    expect(screen.getAllByTestId("piece")).toHaveLength(5 + 8 + 4);
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("asks for no password: its fields are the settings' alone", async () => {
    const { container } = renderWithProviders(<PasswordPage />);
    await drawn();
    expect(container.querySelector('input[type="password"]')).toBeNull();
    expect(screen.getAllByRole("textbox")).toHaveLength(4);
  });

  it("gives a word more up to eight", async () => {
    renderWithProviders(<PasswordPage />);
    await drawn();
    for (let words = 5; words < 8; words++) press(P.more);
    expect(screen.getAllByTestId("piece")).toHaveLength(8 + 8 + 4);
    expect(screen.getByRole("button", { name: P.more })).toBeDisabled();
  });

  it("puts four words behind eight characters", async () => {
    renderWithProviders(<PasswordPage />);
    await drawn();
    type(P.words, "4");
    await says(line("23 hours", "1.6 days", "characters", "1.7"));
  });

  it("holds for centuries against a method slow on purpose", async () => {
    renderWithProviders(<PasswordPage />);
    await drawn();
    press(X.methods.bcrypt);
    await says(line("2.4 million years", "525 years", "words", "4,664"));
    expect(screen.getByRole("button", { name: X.methods.bcrypt })).toBeDisabled();
  });

  it("calls two words and five small letters or digits even", async () => {
    renderWithProviders(<PasswordPage />);
    await drawn();
    choose("lower_digits");
    type(P.length, "5");
    type(P.words, "2");
    await says(line("less than 1 second", "less than 1 second", "even"));
  });

  it("writes the longest password's time with a power of ten and keeps typed numbers within the sliders", async () => {
    renderWithProviders(<PasswordPage />);
    await drawn();
    type(P.length, "40");
    type(P.words, "0");
    type(`${P.rate} (1/s)`, "1");
    await says(line("3.9 seconds", "5.9·10²⁰ years", "characters", "4.8·10²⁷"));
  });

  it("sets up a check case", async () => {
    renderWithProviders(<PasswordPage />);
    await drawn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(screen.getByRole<HTMLSelectElement>("combobox", { name: P.kind }).value).toBe("letters_digits"),
    );
    expect(
      screen
        .getAllByRole("status")
        .map((element) => plain(element.textContent))
        .join(" "),
    ).toContain("126 days");
  });

  it("previews the three passwords, no controls", async () => {
    renderWithProviders(<PasswordPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.getAllByTestId("piece")).toHaveLength(5 + 8 + 4);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
