/**
 * A secret agreed in public against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the sums the port's (held to the engine
 * by `simulate.test.ts`): the room, the clock, the paint and the jumps, every
 * equation explained; the listener's tries, wrong and right; the reader as the
 * listener, the secrets hidden until found; somebody who swaps the numbers, both
 * keys alike by chance too; a base that reaches half the numbers and a weak one; the larger primes, real and estimated; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KeysPage, KeysPreview } from "./keys-page";
import { useTried } from "./tried";

const K = E.keys;
const P = K.play;
const D = K.duel;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The lines under the two cards' controls: the room's, then the larger primes'. */
const status = (card: 0 | 1) =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[card];
const press = (name: string, which = 0) => act(() => fireEvent.click(screen.getAllByRole("button", { name })[which]));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("img", { name: K.view_room.listens });
/** A figure tile's text, found by its label. */
const tile = (label: string, which = 0) =>
  screen.getAllByText(label)[which].closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("a secret agreed in public", () => {
  it("draws the room, the clock, the paint and the jumps, every equation explained, both keys the same", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    for (const name of [fill(K.view_clock, { p: 23 }), K.view_paint, K.view_jumps])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getAllByText("K = 2")).toHaveLength(2);
    expect(tile(K.figures.call_a)).toContain("8");
    expect(tile(K.figures.call_b)).toContain("19");
    expect(tile(K.figures.order)).toContain(fill(K.figures.order_full, { roots: 10 }));
    expect(status(0)).toBe(fill(P.status.not, { key: 2, tried: 1, power: "5¹ mod 23", value: 5, call: 8 }));
  });

  it("gives the listener the key once her exponent gives A", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    setSlider(P.tried, 5);
    await waitFor(() =>
      expect(status(0)).toBe(fill(P.status.not, { key: 2, tried: 5, power: "5⁵ mod 23", value: 20, call: 8 })),
    );
    press(P.step);
    await waitFor(() =>
      expect(status(0)).toBe(
        fill(P.status.found, { tried: 6, power: "5⁶ mod 23", call: 8, sum: "19⁶ mod 23", key: 2 }),
      ),
    );
    expect(screen.getAllByText("K = 2")).toHaveLength(3);
  });

  it("hides the secrets from a reader who listens, until the exponent is found", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    choose(P.middles.you);
    await screen.findByRole("img", { name: K.view_room.you });
    expect(screen.getByText("a = ?")).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.a })).toBeNull();
    expect(tile(K.figures.key)).not.toMatch(/\d/);
    // Trying is all there is: some exponent gives A.
    for (let x = 1; x < 23 && screen.queryByText("a = ?"); x++) setSlider(P.your_try, x);
    await waitFor(() => expect(screen.queryByText("a = ?")).toBeNull());
    expect(status(0)).toMatch(/^Found: 5/);
    expect(tile(K.figures.key)).toMatch(/\d/);
  });

  it("gives Anna and Ben different keys where somebody swaps the numbers", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    choose(P.middles.forges);
    await screen.findByRole("img", { name: K.view_room.forges });
    expect(status(0)).toBe(fill(P.status.forged, { a: 9, b: 10 }));
    expect(screen.getAllByText("M = 11")).toHaveLength(2);
    // The clock shows her own way, m = 9 jumps to M.
    expect(screen.getByText("5⁹ → 11")).toBeInTheDocument();
    expect(tile(K.figures.key)).toContain(K.figures.no_key);
    setSlider(P.m, 1);
    await waitFor(() => expect(screen.getAllByText("M = 5")).toHaveLength(2));
  });

  it("does not deny a common number where the forger's two keys happen to be the same", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    choose(P.middles.forges);
    await screen.findByRole("img", { name: K.view_room.forges });
    // m = 22, the slider's end: M = 1, and every power of 1 is 1.
    setSlider(P.m, 22);
    await waitFor(() => expect(status(0)).toBe(fill(P.status.forged_same, { a: 1 })));
    expect(tile(K.figures.key)).toContain(K.figures.same_key);
    expect(tile(K.figures.key)).toMatch(/\d/);
    expect(tile(K.figures.key)).not.toContain(K.figures.no_key);
    setSlider(P.m, 9);
    await waitFor(() => expect(status(0)).toBe(fill(P.status.forged, { a: 9, b: 10 })));
  });

  it("calls a base weak that reaches a quarter of the numbers or fewer, not one that reaches half", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    setSlider(P.g, 2);
    await waitFor(() => expect(tile(K.figures.order)).toContain(fill(K.figures.order_some, { most: 22 })));
    expect(tile(K.figures.order)).toContain("11");
    setSlider(P.g, 22);
    await waitFor(() => expect(tile(K.figures.order)).toContain(fill(K.figures.order_weak, { most: 22 })));
  });

  it("moves from prime to prime, and names a base that reaches few numbers", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    setSlider(P.p, 24);
    await waitFor(() => expect(sliderText(P.p)).toMatch(/^29\b/));
    setSlider(P.p, 28);
    await waitFor(() => expect(sliderText(P.p)).toMatch(/^23\b/));
    setSlider(P.p, 31);
    await waitFor(() => expect(tile(K.figures.order)).toContain(fill(K.figures.order_weak, { most: 30 })));
    setSlider(P.p, 5);
    await waitFor(() => expect(sliderText(P.g)).toMatch(/^4\b/));
  });

  it("breaks a prime of 16 digits for real and estimates one of 200", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    const real = { p: "65,267", g: 2, a: "19,837", b: "6,549", key: "43,629", secret: "33,846" };
    expect(status(1)).toBe(fill(D.status_real, real));
    // Anna's multiplications stand in both cards.
    expect(tile(D.steps, 1)).toContain("20");
    expect(tile(D.leaps)).toContain("388");
    press(D.again, 1);
    await waitFor(() => expect(status(1)).not.toBe(fill(D.status_real, real)));
    setSlider(D.bits, 200);
    await waitFor(() => expect(tile(D.most_steps)).toContain("400"));
    expect(tile(D.most_leaps)).toContain("10³⁰");
    expect(status(1)).toBe(fill(D.status_years, { years: "4.0 · 10¹³" }));
    setSlider(D.bits, 60);
    await waitFor(() => expect(status(1)).toBe(D.status_short));
  });

  it("sets up the cases: the textbook's key 18, then 200 digits", async () => {
    renderWithProviders(<KeysPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(tile(K.figures.key)).toContain("18"));
    expect(tile(K.figures.call_a)).toContain("4");
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(D.most_steps)).toContain("400"));
  });

  it("previews the exchange, without the controls", async () => {
    renderWithProviders(<KeysPreview paused />);
    await ready();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByText("K = 2")).toBeNull();
  });
});
