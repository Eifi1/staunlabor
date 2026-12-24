/**
 * The Geiger counter's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start before any gap; a whole
 * minute and another one; the clicks laid out evenly; a dead time that loses particles; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the minute stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GeigerPage, GeigerPreview } from "./geiger-page";

const X = E.geiger;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_tape });
const EXPECTED = { mean: "120", scatter: "11", gap: "0.50" };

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

describe("the clicks of a Geiger counter", () => {
  it("draws the tape and both charts, every equation explained, and waits for two clicks", async () => {
    renderWithProviders(<GeigerPage />);
    await scene();
    for (const name of [X.view_gaps, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.wait, { time: "0" }));
  });

  it("counts a whole minute, and another one", async () => {
    renderWithProviders(<GeigerPage />);
    await scene();
    press(X.play.whole);
    expect(status()).toContain(fill(S.minute, { ...EXPECTED, n: "105", longest: "3.2" }));
    expect(screen.getByText(fill(X.scene.pause, { seconds: "3.2" }))).toBeInTheDocument();
    press(X.play.again);
    expect(status()).toContain(fill(S.minute, { ...EXPECTED, n: "120", longest: "2.3" }));
  });

  it("lays as many clicks out evenly, with no longest pause", async () => {
    renderWithProviders(<GeigerPage />);
    await scene();
    press(X.play.whole);
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.order_even })));
    expect(status()).toContain(fill(S.even, { time: "60", n: "120", gap: "0.50" }));
    expect(screen.queryByText(new RegExp(`^${X.scene.pause.split(":")[0]}:`))).toBeNull();
  });

  it("loses particles to a dead time, and says how many", async () => {
    renderWithProviders(<GeigerPage />);
    await scene();
    press(X.play.whole);
    expect(status()).not.toContain(S.blind.split(":")[0]);
    setSlider(X.play.dead, 200);
    expect(status()).toContain(S.blind.split(":")[0]);
  });

  it("sets up the check with a dead time, the whole minute counted", async () => {
    renderWithProviders(<GeigerPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(status()).toContain("300 ± 9");
    expect(status()).toContain("0.20 s");
  });

  it("shows only the tape in the preview", async () => {
    renderWithProviders(<GeigerPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
