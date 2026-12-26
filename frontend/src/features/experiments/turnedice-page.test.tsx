/**
 * The page about which way up a block floats against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the narrow block that has lain down, the wider one that
 * stands, the same one in the sea; a block turned by the arrow keys that comes back and one that goes over; the block that leans;
 * the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a block let go is shown where it comes to rest and no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TurnedicePage, TurnedicePreview } from "./turnedice-page";

const X = E.turnedice;
const S = X.play.status;
/** A line of the catalogue with its hard spaces plain, as `plain` makes the page's. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** Every status region's words: the kit's tiles have empty ones of their own. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
/** By its name, whether its spaces are hard or plain. */
const named = (text: string) => ({ name: (name: string) => plain(name) === plain(text) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", named(name))));
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const scene = () => screen.findByLabelText(X.view_scene);
const tilted = (deg: string) => fill(X.scene.tilt, { deg });
/** The block under the hand: its turning by the arrow keys, five degrees each, then let go. */
const turnBy = (fives: number) => {
  const handle = screen.getByRole("slider", { name: X.play.turn });
  for (let k = 0; k < fives; k++) act(() => void fireEvent.keyDown(handle, { key: "ArrowRight", shiftKey: true }));
  return () => act(() => void fireEvent.keyUp(handle, { key: "ArrowRight" }));
};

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

describe("which way up a block floats", () => {
  it("draws the block, its hill and the map, every equation explained; the narrow block has lain down", async () => {
    renderWithProviders(<TurnedicePage />);
    expect((await scene()).textContent).toContain(tilted("90"));
    for (const name of [X.view_hill, X.view_trick]) expect(screen.getByRole("img", named(name))).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.lies, { width: "6.76" }));
  });

  it("stands 7 cm wide in fresh water, and lies down in the sea", async () => {
    renderWithProviders(<TurnedicePage />);
    await scene();
    type(X.play.width, "cm", "7");
    expect(status()).toContain(fill(S.stands, { tip: "21.5" }));
    expect((await scene()).textContent).toContain(tilted("0"));
    press(X.play.kind.sea);
    expect(status()).toContain(fill(S.lies, { width: "7.51" }));
    expect((await scene()).textContent).toContain(tilted("90"));
  });

  it("comes back from a small push and goes over after a large one", async () => {
    renderWithProviders(<TurnedicePage />);
    await scene();
    type(X.play.width, "cm", "7");
    const little = turnBy(3);
    expect((await scene()).textContent).toContain(tilted("15"));
    little();
    expect((await scene()).textContent).toContain(tilted("0"));
    turnBy(6)();
    expect((await scene()).textContent).toContain(tilted("90"));
    press(X.play.upright);
    expect((await scene()).textContent).toContain(tilted("0"));
  });

  it("leans with an edge up where it is square and half as dense as water, and always comes back where it is wide", async () => {
    renderWithProviders(<TurnedicePage />);
    await scene();
    type(X.play.width, "cm", "10");
    press(X.play.kind.half);
    expect(status()).toContain(fill(S.leans, { rest: "45.0", width: "12.25" }));
    expect((await scene()).textContent).toContain(tilted("45"));
    type(X.play.width, "cm", "13");
    expect((await scene()).textContent).toContain(tilted("0"));
    expect(status()).toContain(plain(S.wide));
  });

  it("sets up the tilted block whose lever arm is checked, held as it is", async () => {
    renderWithProviders(<TurnedicePage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect((await scene()).textContent).toContain(tilted("10"));
    expect(status()).toContain(fill(S.lies, { width: "9.20" }));
  });

  it("shows only the block half way over in the preview that does not run", async () => {
    renderWithProviders(<TurnedicePreview paused />);
    expect((await scene()).textContent).toContain(tilted("35"));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
