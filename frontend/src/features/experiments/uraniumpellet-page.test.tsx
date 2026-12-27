/**
 * The page about a fuel pellet and its heap of coal against the engine's defaults (`src/test/experiments.ts`): the drawings, every
 * equation explained; the years in the reactor on faked frames; the two buttons and a number typed; a check case's "Set it up"; the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { UraniumpelletPage, UraniumpelletPreview } from "./uraniumpellet-page";

const X = E.uraniumpellet;
const S = X.play.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
/** A button by its words, whatever kind of space they hold. */
const press = (name: string) => {
  const button = screen.getAllByRole("button").find((one) => {
    const words = one.getAttribute("aria-label") ?? one.textContent;
    return plain(words) === plain(name);
  });
  if (!button) throw new Error(`no button "${name}"`);
  act(() => fireEvent.click(button));
};
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const typeIn = (name: string, value: string) => {
  act(() => fireEvent.change(field(name), { target: { value } }));
  act(() => fireEvent.blur(field(name)));
};
const view = () => screen.findByRole("img", { name: X.view_heap });
const split = () => document.querySelectorAll("circle[data-split]").length;

/** Frames taken by hand: each lets 50 ms pass, a hundred-and-sixtieth of the pellet's years. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return (frames: number) => {
    for (let k = 0; k < frames; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a pellet against a heap of coal", () => {
  it("draws the heap, the atoms and the comparison, every equation explained", async () => {
    renderWithProviders(<UraniumpelletPage />);
    expect(await view()).toBeInTheDocument();
    for (const name of [X.view_atoms, X.view_times]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(page()).toContain(filled(S.done, { heat: "19.8", coal: "676" }));
    expect(page()).toContain(filled(X.play.tonne.missing, { coal: "324" }));
    expect(page()).toContain(filled(X.play.atoms_caption, { split: "47" }));
    expect(split()).toBe(47);
  });

  it("sends a fresh pellet through its years, the heap growing beside it", async () => {
    const pass = fakeFrames();
    renderWithProviders(<UraniumpelletPage />);
    await view();
    press("Start");
    pass(40);
    expect(split()).toBeGreaterThan(5);
    expect(split()).toBeLessThan(20);
    expect(page()).not.toContain(filled(S.done, { heat: "19.8", coal: "676" }));
    pass(140);
    expect(page()).toContain(filled(S.done, { heat: "19.8", coal: "676" }));
    expect(split()).toBe(47);
  }, 60_000);

  it("reaches a tonne with a larger pellet, and with lignite", async () => {
    renderWithProviders(<UraniumpelletPage />);
    await view();
    press(X.play.ten_grams);
    expect(page()).toContain(filled(S.done, { heat: "34.2", coal: "1,168" }));
    expect(page()).toContain(plain(X.play.tonne.reached));
    press(X.play.lignite);
    expect(Number(field(`${X.play.coal_mj_kg} (MJ/kg)`).value)).toBe(15);
    expect(page()).toContain(plain(X.play.tonne.reached));
  });

  it("follows a burn-up typed in", async () => {
    renderWithProviders(<UraniumpelletPage />);
    await view();
    typeIn(`${X.play.burnup_gwd_t} (GWd/t)`, "60");
    expect(page()).toContain(filled(S.done, { heat: "26.4", coal: "901" }));
    expect(split()).toBe(63);
  });

  it("sets up the whole tonne from its check case", async () => {
    renderWithProviders(<UraniumpelletPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(page()).toContain(filled(S.done, { heat: "29.3", coal: "1,000" }));
    expect(page()).toContain(plain(X.play.tonne.reached));
  });

  it("previews the heap, no controls", async () => {
    renderWithProviders(<UraniumpelletPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
