/**
 * The page on the sprinkler in reverse against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; blowing and sucking, both bearings; the sliders; the
 * run on faked frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, but for the one test that lets the pump run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SprinklerPage, SprinklerPreview } from "./sprinkler-page";

const X = E.sprinkler;
const S = X.play.status;
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const tank = () => screen.findByRole("img", { name: X.view_tank });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the sprinkler in reverse", () => {
  it("draws the tank, the turning and the bend, every equation explained", async () => {
    renderWithProviders(<SprinklerPage />);
    expect(await tank()).toHaveTextContent(X.scene.settled);
    for (const name of [X.view_chart, X.view_bend]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.blow, { blow: "40.9" }));
  });

  it("turns backwards 50 times slower while it sucks, and stands in an ordinary bearing", async () => {
    renderWithProviders(<SprinklerPage />);
    const view = await tank();
    pick(X.play.modes.suck);
    expect(view).toHaveTextContent(X.scene.suck);
    expect(status()).toContain(fill(S.suck, { suck: "0.81", slower: "50" }));
    pick(X.play.bearings.common);
    expect(status()).toContain(S.stands_after);
    // With little water not even the start moves it.
    typeIn(`${X.play.flow} (mL/s)`, "20");
    expect(status()).toContain(S.stands);
    pick(X.play.modes.blow);
    expect(status()).toContain(S.blow.split("{{blow}}")[0].trim());
  });

  it("comes to rest where the inner jets meet head-on, whatever the arms", async () => {
    renderWithProviders(<SprinklerPage />);
    await tank();
    pick(X.play.modes.suck);
    typeIn(`${X.play.offset} (mm)`, "0");
    expect(status()).toContain(S.stands_after);
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
    typeIn(`${X.play.arm} (m)`, "0.15");
    expect(status()).toContain(S.stands_after);
  });

  it("sets up a check case, jerks, settles and jerks the other way as the pump stops", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (seconds: number) => {
      for (let k = 0; k < seconds * 20; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<SprinklerPage />);
    const view = await tank();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.flow)).toMatch(/^100\b/);
    pass(1);
    expect(view).toHaveTextContent(X.scene.suck);
    expect(status()).toContain(fill(S.jerk, { jerk: "11.9" }));
    pass(4);
    expect(status()).toContain(fill(S.suck, { suck: "0.81", slower: "50" }));
    pass(16);
    expect(view).toHaveTextContent(X.scene.off);
    expect(status()).toContain(S.suck_off);
    pass(6);
    expect(view).toHaveTextContent("25.0 s");
  }, 60_000);

  it("previews the sprinkler, no controls", async () => {
    renderWithProviders(<SprinklerPreview paused />);
    expect(await tank()).toHaveTextContent(X.scene.blow);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
