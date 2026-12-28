/**
 * The room felt out with light, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the room,
 * the three charts, every equation explained; a turn from one place and from two; black, glass and a mirror; the beam frame by frame; the
 * scanner moved by its keys; a check case by "Set it up"; the preview.
 *
 * Most turns are read for a reader who asked for reduced motion, for whom a turn is done at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LidarPage, LidarPreview } from "./lidar-page";

const X = E.lidar;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const room = () => screen.findByRole("group", { name: X.view_room });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The page's line among the status regions: the kit's tiles have some of their own. */
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
const says = (...line: string[]) => expect(lines()).toContain(plain(line.join(" ")));
const known = (places: string, share: string) => fill(P.status.known, { places, share });

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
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
}

/** The browser's frames, given by hand: each call lets a twentieth of a second pass. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = performance.now() + 60_000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return () =>
    act(() => {
      const callback = next;
      next = null;
      now += 50;
      callback?.(now);
    });
}

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the room felt out with light", () => {
  it("draws the room and three charts, every equation explained, and knows nothing yet", async () => {
    renderWithProviders(<LidarPage />);
    await room();
    for (const name of [X.view_times, X.view_trip]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // In the background, which is folded: found by its label, not by its role.
    expect(screen.getByLabelText(X.view_reach)).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("knows more from two places than from one, and nothing once the dots are cleared", async () => {
    renderWithProviders(<LidarPage />);
    await room();
    press(P.scan);
    says(known("1", "69"), P.status.all);
    // Again from the same spot: still one place.
    press(P.scan);
    says(known("1", "69"), P.status.all);
    setSlider(P.x_m, 6.5);
    press(P.scan);
    says(known("2", "94"), P.status.all);
    press(P.wipe);
    says(P.status.ready);
  });

  it("begins the map anew for another partition, and says what black, glass and a mirror do", async () => {
    renderWithProviders(<LidarPage />);
    await room();
    press(P.scan);
    choose(P.panes.black);
    says(P.status.ready);
    press(P.scan);
    expect(lines().some((line) => line.endsWith(plain(fill(P.status.lost, { lost: "47" }))))).toBe(true);
    choose(P.panes.glass);
    press(P.scan);
    expect(lines().some((line) => line.endsWith(plain(fill(P.status.own, { own: "2" }))))).toBe(true);
    choose(P.panes.mirror);
    press(P.scan);
    expect(lines().some((line) => line.endsWith(plain(fill(P.status.ghosts, { ghosts: "37" }))))).toBe(true);
  });

  it("turns the beam flash by flash", async () => {
    motion(false);
    const pass = frames();
    renderWithProviders(<LidarPage />);
    await room();
    press(P.scan);
    const opening = plain(fill(P.status.wall, { angle: "10.5" })).split("{{time}}")[0];
    for (let k = 0; k < 40 && !lines().some((line) => line.startsWith(opening)); k += 1) pass();
    expect(lines().some((line) => line.startsWith(opening))).toBe(true);
    // Moving the scanner ends the turn.
    setSlider(P.y_m, 2);
    says(P.status.ready);
  }, 60_000);

  it("moves the scanner by the arrow keys, not through the wall", async () => {
    renderWithProviders(<LidarPage />);
    await room();
    const scanner = screen.getByRole("slider", { name: X.scene.scanner });
    act(() => fireEvent.keyDown(scanner, { key: "ArrowRight" }));
    expect(sliderText(P.x_m)).toMatch(/^2\.1\b/);
    for (let k = 0; k < 4; k += 1) act(() => fireEvent.keyDown(scanner, { key: "ArrowUp", shiftKey: true }));
    expect(sliderText(P.y_m)).toMatch(/^0\.3\b/);
  });

  it("sets up a check case", async () => {
    renderWithProviders(<LidarPage />);
    await room();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: P.panes.black })).toBeChecked();
    expect(sliderText(P.reach_m)).toMatch(/^30\b/);
  });

  it("previews the room, no controls", async () => {
    renderWithProviders(<LidarPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_room })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
