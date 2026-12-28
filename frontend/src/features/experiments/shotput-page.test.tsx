/**
 * The page of the shot put against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the put at 45 degrees, at the best angle, near it and flatter; the four reckonings;
 * another man and a stronger one; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the shot hangs in its flight.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShotputPage, ShotputPreview } from "./shotput-page";

const X = E.shotput;
const S = X.play.status;
/** A line of the catalogue with its values, its hard spaces plain, as `plain` makes the page's. */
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
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice of a toggle group, whichever role the kit gives it. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the shot put's best angle", () => {
  it("draws the put at 45 degrees, the chart and the five men, every equation explained", async () => {
    renderWithProviders(<ShotputPage />);
    const drawn = plain((await scene()).textContent ?? "");
    for (const name of [X.view_chart, X.view_men]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.steep, { m: "14.79", less: "1.7", deg: "31.2" }));
    expect(status()).toContain(plain(S.body));
    expect(drawn).toContain(fill(X.scene.own, { deg: "45.0", m: "14.79" }));
    expect(drawn).toContain(fill(X.scene.best, { deg: "31.2", m: "16.54" }));
  });

  it("gets no farther than at the best angle, less far when flatter, and says when it is near", async () => {
    renderWithProviders(<ShotputPage />);
    await scene();
    press(X.play.take_best);
    expect(status()).toContain(fill(S.best, { m: "16.54" }));
    press(X.play.take_own);
    expect(status()).toContain(fill(S.near, { m: "16.46", deg: "31.2" }));
    setSlider(X.play.angle, 15);
    expect(status()).toContain(fill(S.flat, { m: "13.96", less: "2.6", deg: "31.2" }));
    press(X.play.take_school);
    expect(status()).toContain("14.79");
  });

  it("moves the best angle down with each thing reckoned in", async () => {
    renderWithProviders(<ShotputPage />);
    await scene();
    choose(X.play.counts.ground);
    expect(status()).toContain(fill(S.best, { m: "14.91" }));
    expect(status()).toContain(plain(S.ground));
    // Where the speed is given no force is shown.
    expect(screen.queryByText(X.play.net)).toBeNull();
    choose(X.play.counts.shoulder);
    press(X.play.take_best);
    expect(status()).toContain(fill(S.best, { m: "16.88" }));
    choose(X.play.counts.weight);
    press(X.play.take_best);
    expect(status()).toContain(fill(S.best, { m: "16.70" }));
    expect(screen.getByText(X.play.net)).toBeInTheDocument();
  });

  it("gains more from force than from the angle", async () => {
    renderWithProviders(<ShotputPage />);
    await scene();
    setSlider(X.play.force, 101);
    press(X.play.take_best);
    expect(status()).toContain(fill(S.best, { m: "16.70" }));
  });

  it("sets up the checks of the second and the fifth man", async () => {
    renderWithProviders(<ShotputPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(status()).toContain(fill(S.best, { m: "14.52" }));
    act(() => fireEvent.click(cases[2]));
    expect(status()).toContain(fill(S.best, { m: "13.56" }));
  });

  it("shows only the best put in the preview", async () => {
    renderWithProviders(<ShotputPreview paused />);
    const drawn = plain((await scene()).textContent ?? "");
    expect(drawn).toContain(fill(X.scene.own, { deg: "31.2", m: "16.54" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
