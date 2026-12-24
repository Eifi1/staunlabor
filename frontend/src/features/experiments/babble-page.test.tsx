/**
 * The text nobody wrote, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the letters and their odds the port's
 * (held to the engine by `simulate.test.ts`): the drawings and every equation
 * explained; a letter at a time; the memory from none to eight; the alphabet
 * alone; the texts; a new throw and an empty sheet; the die writing on; the
 * check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BabblePage, BabblePreview } from "./babble-page";
import { babble, followers, type TextName } from "./simulate/babble";

const X = E.babble;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const paper = () => screen.findByRole("img", { name: X.view_paper });
/** The lines on the sheet, as a screen reader hears them. */
const sheet = () => screen.getByRole("img", { name: X.view_paper }).querySelector("desc")!.textContent;
const tile = (label: string) => screen.getByText(label, { selector: "span, p, dt, div" }).closest(".\\@container")!;
/** What the die writes at the page's seed. */
const written = (text: TextName, order: number, letters: number, seed = 1) =>
  babble(text, order, seed, followers(text, order), letters);
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
/** The page with the die at rest. */
const opened = async () => {
  renderWithProviders(<BabblePage />);
  await paper();
  const pause = screen.queryByRole("button", { name: /^Pause/ });
  if (pause) act(() => fireEvent.click(pause));
};

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("the text nobody wrote", () => {
  it("opens with a sheet of English drawn by three letters, every equation explained", async () => {
    await opened();
    expect(written("english", 4, 300).endsWith(sheet())).toBe(true);
    expect(sheet().length).toBeGreaterThan(250);
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    expect(sliderText(P.memory)).toBe("3");
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(tile(P.open).textContent).toContain("3.2");
    expect(tile(P.open).textContent).toContain(fill(P.open_note, { bits: "1.67" }));
    expect(screen.getByText(fill(P.sources.english, { signs: "35,586" }))).toBeInTheDocument();
  });

  it("writes a letter at a time and says what it was drawn from", async () => {
    await opened();
    press(P.step);
    const text = written("english", 4, 301);
    expect(text.endsWith(sheet())).toBe(true);
    const before = text.slice(-4, -1);
    const sign = text.slice(-1);
    const counts = followers("english", 4).get(before)!;
    const places = [...counts.values()].reduce((a, b) => a + b, 0);
    const shown = (signs: string) => signs.replaceAll(" ", "␣");
    expect(status()).toBe(
      fill(S.drawn, { sign: shown(sign), before: shown(before), number: counts.get(sign)!, places }),
    );
    expect(screen.getByText(fill(X.odds.after, { before: shown(before) }))).toBeInTheDocument();
  });

  it("draws by how often a letter comes, and by the alphabet alone, without memory", async () => {
    await opened();
    act(() => setSlider(P.memory, 0));
    expect(written("english", 1, 300).endsWith(sheet())).toBe(true);
    expect(screen.getByText(X.odds.alone)).toBeInTheDocument();
    expect(status()).toMatch(/of the text’s 35,586 places/);
    const even = screen.getByRole("switch", { name: new RegExp(P.even) });
    act(() => fireEvent.click(even));
    expect(status()).toMatch(/one of 27 signs/);
    expect(screen.getByText(X.odds.even)).toBeInTheDocument();
    expect(tile(P.open).textContent).toContain("27.0");
    act(() => fireEvent.click(even));
    expect(sliderText(P.memory)).toBe("0");
    // Moving the memory gives the text back to the die.
    act(() => fireEvent.click(even));
    act(() => setSlider(P.memory, 2));
    expect(even).not.toBeChecked();
  });

  it("copies at eight letters", async () => {
    await opened();
    act(() => setSlider(P.memory, 8));
    expect(tile(P.known).textContent).toContain("100");
    const share = Number(/(\d+)\s*%/.exec(tile(P.copied).textContent!)![1]);
    expect(share).toBeGreaterThan(70);
  });

  it("says when the die had no choice, on one word", async () => {
    await opened();
    choose(P.texts.abra);
    act(() => setSlider(P.memory, 5));
    expect(status()).toMatch(/only once/);
    expect(tile(P.settled).textContent).toContain("100");
    act(() => setSlider(P.memory, 1));
    const seen = new Set<string>();
    for (let k = 0; k < 12; k++) {
      press(P.step);
      seen.add(status().includes("had no choice") ? "settled" : "drawn");
    }
    expect(seen).toEqual(new Set(["settled", "drawn"]));
    choose(P.texts.german);
    expect(written("german", 2, 312).endsWith(sheet())).toBe(true);
  });

  it("starts on an empty sheet, and anew with other throws", async () => {
    await opened();
    press(P.restart);
    const begin = written("english", 4, 0);
    expect(sheet()).toBe(begin);
    expect(status()).toBe(fill(S.start, { before: begin }));
    expect(screen.getByRole("button", { name: P.restart })).toBeDisabled();
    expect(tile(P.known).textContent).toContain("—");
    act(() => setSlider(P.memory, 0));
    expect(sheet()).toBe("");
    expect(status()).toBe(S.blank);
    press(P.step);
    expect(sheet()).toHaveLength(1);
    act(() => setSlider(P.memory, 3));
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    press(P.shuffle);
    expect(sheet()).toBe(written("english", 4, 1, 2 ** 31));
  });

  it("writes on by itself while it runs", async () => {
    await opened();
    press("Run");
    expect(status()).toBe(S.running);
    const before = written("english", 4, 300);
    await waitFor(() => expect(before.endsWith(sheet())).toBe(false), { timeout: 60_000 });
  }, 180_000);

  it("sets up the cases", async () => {
    await opened();
    await setUp(0);
    await waitFor(() => expect(status()).toMatch(/one of 27 signs/));
    await setUp(4);
    await waitFor(() => expect(tile(P.open).textContent).toContain(fill(P.open_note, { bits: "0.80" })));
    await setUp(5);
    await waitFor(() => expect(sliderText(P.memory)).toBe("2"));
    expect(tile(P.open).textContent).toContain(fill(P.open_note, { bits: "0.17" }));
  });

  it("previews the sheet, without the controls", async () => {
    renderWithProviders(<BabblePreview paused />);
    await paper();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
