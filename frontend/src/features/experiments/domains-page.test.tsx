/**
 * The page of iron's hidden magnets against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the nail magnetised, left, struck and heated; steel that holds; a weak field
 * and six blows in it; clean iron in one jump; the field running on faked frames; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the coil is switched at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DomainsPage, DomainsPreview } from "./domains-page";

const D = E.domains;
const S = D.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: D.view_nail });
const NEW = fill(S.new, { right: "829", all: "1,728", m: "−4" });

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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("iron's hidden magnets", () => {
  it("draws the nail, its loop, its jumps and the trick, every equation explained", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    for (const name of [D.view_loop, D.view_jumps, D.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(NEW);
    expect(screen.getByText(D.chart.none)).toBeInTheDocument();
  });

  it("magnetises the nail, which keeps 91 % until four blows shake it out", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    press(D.play.on);
    expect(status()).toContain(fill(S.field, { m: "100", jumps: "223", largest: "39" }));
    press(D.play.off);
    expect(status()).toContain(fill(S.off, { m: "91" }));
    for (let i = 0; i < 4; i += 1) press(D.play.blow);
    expect(status()).toContain(fill(S.blow, { m: "0" }));
    press(D.play.heat);
    expect(status()).toContain(fill(S.heat, { m: "9" }));
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    expect(status()).toContain(NEW);
  });

  it("keeps 99 % in steel, and 75 % after four blows", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    pick(D.play.steel);
    expect(status()).toContain(fill(S.new, { right: "825", all: "1,728", m: "−5" }));
    press(D.play.on);
    press(D.play.off);
    expect(status()).toContain(fill(S.off, { m: "99" }));
    for (let i = 0; i < 4; i += 1) press(D.play.blow);
    expect(status()).toContain(fill(S.blow, { m: "75" }));
  });

  it("magnetises with six blows in a field too weak by itself", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    setSlider(D.play.field, 0.3);
    expect(status()).toContain(fill(S.field, { m: "5", jumps: "40", largest: "7" }));
    for (let i = 0; i < 6; i += 1) press(D.play.blow);
    expect(status()).toContain(fill(S.blow, { m: "43" }));
  });

  it("begins a new nail when the iron is another", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    press(D.play.on);
    setSlider(D.play.spread, 0.3);
    expect(status()).toMatch(/^A new nail: /);
    expect(sliderText(D.play.field)).toMatch(/^0\.00\b/);
  });

  it("runs the field to and fro until it is paused", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    expect(status()).toContain(S.moving);
    // One frame an `act`, so that each sees the last one's field: a second, some 1.5 of field.
    for (let i = 0; i < 63; i += 1) act(() => void vi.advanceTimersByTime(16));
    press(DEFAULT_PLAY_CONTROLS_LABELS.pause);
    expect(sliderText(D.play.field)).toMatch(/^1\.[3-6]/);
    expect(status()).toMatch(/magnetisation in the field\. Jumps/);
  }, 60_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<DomainsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.field, { m: "47", jumps: "16", largest: "9" }));
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(fill(S.field, { m: "100", jumps: "1", largest: "1,728" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.field, { m: "100", jumps: "313", largest: "94" }));
  });

  it("previews the nail in its coil, no controls", async () => {
    renderWithProviders(<DomainsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
