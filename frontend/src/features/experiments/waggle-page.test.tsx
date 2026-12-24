/**
 * The page of the dance that shows the way against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the drawings and every equation explained; the
 * line that says what the dance says, on every side of the sun and at night; the hour that
 * turns it; a dance to read, its flowers hidden until the flag is checked, near and far; the
 * map turned and the patch; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion; the dance then waits for Start, so no
 * frame has to be waited for, and the time of the run stands on the comb all the same.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { figures, miss, type Flowers } from "./simulate/waggle";
import { WagglePage, WagglePreview } from "./waggle-page";

const X = E.waggle;
const START: Flowers = { distance_m: 1000, bearing_deg: 165, day: 172, clock_h: 11 };
const fill = (line: string, words: Record<string, string>) =>
  Object.entries(words).reduce((s, [k, v]) => s.replaceAll(`{{${k}}}`, v), line);
/** The line the page has for these flowers. */
const said = (key: "up" | "down" | "right" | "left", change: Partial<Flowers> = {}) => {
  const f = figures({ ...START, ...change });
  return fill(X.play.status[key], {
    angle: Math.abs(f.dance_deg).toFixed(0),
    distance: formatNumber({ ...START, ...change }.distance_m, 0, "en"),
    run: f.run_s.toFixed(1),
  });
};
const status = () => screen.getAllByRole("status").map((e) => e.textContent);
const told = (line: string) => waitFor(() => expect(status()).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const toggle = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(name) })));
const drawing = () => screen.findByRole("img", { name: X.view_dance });
const read = () => act(() => fireEvent.click(screen.getByText(X.play.mode_read)));

beforeEach(() => {
  mockExperiments();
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
  vi.restoreAllMocks();
});

describe("the dance that shows the way", () => {
  it("opens with flowers to the right of the sun, and explains every equation", async () => {
    renderWithProviders(<WagglePage />);
    const scene = await drawing();
    for (const name of [X.view_run, X.view_turn]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    // A key no catalogue has would stand on the page as its own name.
    expect(document.body.textContent).not.toMatch(/experiments\.|\bwaggle\.\w/);
    expect(scene.textContent).toContain(X.scene.comb);
    expect(scene.querySelector("[data-run]")?.textContent).toBe("1.72 s");
    await told(said("right"));
  });

  it("says straight up, straight down, left, and that no bee dances by night", async () => {
    renderWithProviders(<WagglePage />);
    const scene = await drawing();
    setSlider(X.play.bearing_set, 117);
    await told(said("up", { bearing_deg: 117 }));
    setSlider(X.play.bearing_set, 296);
    await told(said("down", { bearing_deg: 296 }));
    setSlider(X.play.bearing_set, 60);
    await told(said("left", { bearing_deg: 60 }));
    setSlider(X.play.clock, 22);
    await told(X.play.status.night.replace("{{clock}}", "22:00"));
    expect(scene.textContent).toContain(X.scene.no_dance);
    expect(scene.querySelector("[data-bee]")).toBeNull();
    expect(screen.getByRole("button", { name: X.play.hour })).toBeDisabled();
  });

  it("turns the dance to the left as the hours pass, for the same flowers", async () => {
    renderWithProviders(<WagglePage />);
    await drawing();
    press(X.play.hour);
    await told(said("right", { clock_h: 12 }));
    press(X.play.hour);
    press(X.play.hour);
    await told(said("left", { clock_h: 14 }));
  });

  it("hides the flowers of a dance to read until the flag is checked", async () => {
    // 400 + 3600 · 0.5 = 2200 m, at 360 · 0.5 = 180°.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<WagglePage />);
    const scene = await drawing();
    toggle(X.play.patch);
    expect(scene.querySelector("[data-patch]")).not.toBeNull();
    read();
    await told(X.play.status.reading);
    expect(scene.querySelector("[data-flowers]")).toBeNull();
    expect(scene.querySelector("[data-patch]")).toBeNull();
    expect(scene.querySelector("[data-flag]")).not.toBeNull();
    press(X.play.check);
    const flowers = { ...START, distance_m: 2200, bearing_deg: 180 };
    const off = miss(flowers, 2000, 0);
    await told(
      fill(X.play.status.outside, {
        apart: formatNumber(off.apart_m, 0, "en"),
        aside: "180",
        beyond: "200",
      }),
    );
    expect(scene.querySelector("[data-flowers]")).not.toBeNull();
    expect(scene.querySelector("[data-patch]")).not.toBeNull();
    // A new dance hides them again, and a flag near enough counts as well read.
    press(X.play.another);
    await told(X.play.status.reading);
    setSlider(X.play.bearing_read, 175);
    setSlider(X.play.distance_read, 2100);
    press(X.play.check);
    const near = miss(flowers, 2100, 175);
    expect(near.inside).toBe(true);
    await told(X.play.status.inside.replace("{{apart}}", near.apart_m.toFixed(0)));
    act(() => fireEvent.click(screen.getByText(X.play.mode_set)));
    await told(said("right", flowers));
  });

  it("asks for a dance by daylight even when it is night", async () => {
    renderWithProviders(<WagglePage />);
    await drawing();
    setSlider(X.play.clock, 5);
    await told(X.play.status.night.replace("{{clock}}", "5:00"));
    read();
    await told(X.play.status.reading);
  });

  it("turns the map until the sun is up, and the flowers with it", async () => {
    renderWithProviders(<WagglePage />);
    const scene = await drawing();
    const place = () => scene.querySelector("[data-flowers]")?.getAttribute("transform");
    const before = place();
    toggle(X.play.sun_up);
    await waitFor(() => expect(place()).not.toBe(before));
    // At the dance's own angle from straight up, a kilometre being 24 units.
    const angle = (figures(START).dance_deg * Math.PI) / 180;
    expect(place()).toBe(
      `translate(${(420 + 24 * Math.sin(angle)).toFixed(1)} ${(165 - 24 * Math.cos(angle)).toFixed(1)})`,
    );
  });

  it("sets up the food in the west at noon and the flowers 4.5 km away", async () => {
    renderWithProviders(<WagglePage />);
    await drawing();
    read();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await told(said("right", { bearing_deg: 270, clock_h: 13.45 }));
    act(() => fireEvent.click(buttons[3]));
    await told(said("right", { distance_m: 4500 }));
  });

  it("previews the comb and the map alone, no controls", async () => {
    renderWithProviders(<WagglePreview paused />);
    expect(await screen.findByLabelText(X.view_dance)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
