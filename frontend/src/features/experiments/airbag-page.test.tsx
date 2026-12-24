/**
 * The crash page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the crash
 * played to rest; a loose belt; no belt; the check cases' "Set it up"; and the
 * preview.
 *
 * But for the run itself the page is read for a reader who asked for reduced
 * motion, for whom the car waits at the wall.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AirbagPage, AirbagPreview } from "./airbag-page";
import { useTried } from "./tried";

const P = E.airbag;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const setUp = async (which: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[which]));
};

function reduceMotion(reduced: boolean) {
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

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("stopping in a tenth of a second", () => {
  it("draws the car, both charts and the trick, every equation explained, the car waiting", async () => {
    renderWithProviders(<AirbagPage />);
    await scene();
    for (const name of [P.view_speed, P.view_g, P.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(P.play.status.start);
  });

  it("plays the crash to rest: 16 g, as in a stop within 60 cm", { timeout: 180_000 }, async () => {
    reduceMotion(false);
    renderWithProviders(<AirbagPage />);
    await scene();
    const held = fill(P.play.status.held, { g: "16", way: "60.0" });
    await waitFor(() => expect(status()).toContain(held), { timeout: 60_000 });
    // Any change sends it back to the start.
    setSlider(P.play.crumple, 60);
    await waitFor(() => expect(status()).toContain(P.play.status.start));
  });

  it("sets up a belt five centimetres loose, which costs 25 of 60", async () => {
    renderWithProviders(<AirbagPage />);
    await scene();
    await setUp(4);
    await waitFor(() => expect(sliderText(P.play.slack)).toMatch(/^5\b/));
    expect(status()).toContain(fill(P.play.status.held, { g: "28", way: "35.0" }));
    expect(screen.getByText(P.play.holds.belt_note)).toBeInTheDocument();
  });

  it("sets up the dummy without a belt, who strikes the wheel", async () => {
    renderWithProviders(<AirbagPage />);
    await scene();
    await setUp(5);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.none, { u: "41", g: "131", way: "7.5" })));
    expect(screen.getByText(P.play.holds.none_note)).toBeInTheDocument();
    expect(screen.queryByText(P.play.holds.belt_note)).not.toBeInTheDocument();
  });

  it("previews the crash, no controls", async () => {
    renderWithProviders(<AirbagPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
