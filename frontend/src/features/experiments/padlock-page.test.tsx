/**
 * The page of the padlock anyone can close against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; 65 shut in as 2790 and opened with the secret
 * key, not with the public one; the badly chosen primes 13 and 37; a slider that lands on primes; the long locks before
 * and after the records; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the lock shuts and opens at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PadlockPage, PadlockPreview } from "./padlock-page";

const X = E.padlock;
const S = X.play.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_lock });
/** The number written on the padlock. */
const onLock = () => screen.getByRole("img", { name: X.view_lock }).querySelector("[data-number]")?.textContent;

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the padlock anyone can close", () => {
  it("draws the lock, the burglar and the trick, every equation explained, with 65 shut in as 2790", async () => {
    renderWithProviders(<PadlockPage />);
    await scene();
    for (const name of [X.view_burglar, X.view_round]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.locked, { m: 65, c: 2790 }));
    expect(onLock()).toBe("2790");
  });

  it("opens with the secret key and not with the public one", async () => {
    renderWithProviders(<PadlockPage />);
    await scene();
    press(X.play.turn);
    expect(status()).toContain(fill(S.opened, { d: 413, c: 2790, result: 65 }));
    expect(onLock()).toBe("65");
    choose(X.play.keys.public);
    expect(onLock()).toBe("2790");
    press(X.play.turn);
    expect(status()).toContain(fill(S.wrong, { e: 17, c: 2790, result: 1452, m: 65 }));
    expect(onLock()).toBe("1452");
    press(X.play.shut);
    expect(status()).toContain(fill(S.locked, { m: 65, c: 2790 }));
  });

  it("lands on primes, and says when they are badly chosen or a number stays as it is", async () => {
    renderWithProviders(<PadlockPage />);
    await scene();
    setSlider(X.play.m, 1);
    expect(status()).toContain(fill(S.same, { m: 1 }));
    setSlider(X.play.m, 30);
    setSlider(X.play.p, 14);
    expect(sliderText(X.play.p)).toMatch(/^13\b/);
    setSlider(X.play.q, 38);
    expect(sliderText(X.play.q)).toMatch(/^37\b/);
    press(X.play.turn);
    expect(status()).toContain(fill(S.alike, { d: 17 }));
  });

  it("names the splitting of 200 and of 270 digits, and none beyond", async () => {
    renderWithProviders(<PadlockPage />);
    await scene();
    expect(status()).toContain(fill(X.long.broken, { digits: 200, year: 2005 }));
    setSlider(X.long.length, 201);
    expect(status()).toContain(fill(X.long.broken, { digits: 270, year: 2026 }));
    setSlider(X.long.length, 271);
    expect(status()).toContain(X.long.whole);
    setSlider(X.long.length, 50);
    expect(status()).toContain(fill(X.long.hours, { value: "3.9" }));
  });

  it("starts the burglar anew when his lock gets another length", async () => {
    renderWithProviders(<PadlockPage />);
    await scene();
    expect(status()).toContain(fill(X.race.ready, { digits: 12 }));
    setSlider(X.race.digits, 15);
    expect(status()).toContain(fill(X.race.ready, { digits: 15 }));
  });

  it("sets up the paper's example, the burglar's end and the 74 years", async () => {
    renderWithProviders(<PadlockPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(fill(S.opened, { d: 157, c: 948, result: 920 }));
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(
      fill(X.race.found, {
        divisions: "499,990",
        seconds: "0.5",
        p: "999,979",
        q: "999,983",
        d: "29,410,588,247",
        steps: 52,
      }),
    );
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(X.long.years, { value: 74 }));
  });

  it("shows only the padlock in the preview", async () => {
    renderWithProviders(<PadlockPreview paused />);
    await scene();
    expect(onLock()).toBe("65");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
