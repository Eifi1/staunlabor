/**
 * The page of walking in a boat against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the boat that stays away without drag, creeps back to its start under linear
 * drag and passes it like a towed hull; the slow walk that two minutes are too short for; the check cases' "Set it up";
 * and the preview.
 *
 * Read for a reader who asked for reduced motion, so nobody walks before being let go.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BoatwalkPage, BoatwalkPreview } from "./boatwalk-page";

const X = E.boatwalk;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const slid = (cm: string, way = "2.1") => fill(S.slid, { cm, way });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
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

describe("walking in a boat", () => {
  it("draws the boat and both charts, every equation explained, and the boat stays away", async () => {
    renderWithProviders(<BoatwalkPage />);
    await scene();
    for (const name of [X.view_place, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(`${slid("98")} ${S.none}`);
    expect(screen.getByRole("slider", { name: X.play.drag })).toBeDisabled();
  });

  it("slides less the heavier the boat", async () => {
    renderWithProviders(<BoatwalkPage />);
    await scene();
    setSlider(X.play.boat, 500);
    expect(status()).toContain(slid("26"));
  });

  it("creeps back to its start when the drag goes with the speed", async () => {
    renderWithProviders(<BoatwalkPage />);
    await scene();
    pick(X.play.waters.linear);
    expect(status()).toContain(`${slid("94")} ${fill(S.linear, { rest: "4" })}`);
    setSlider(X.play.drag, 20);
    expect(status()).toContain(S.linear_there);
  });

  it("passes its start and touches the jetty under a towed hull's drag, unless the walk is slow", async () => {
    renderWithProviders(<BoatwalkPage />);
    await scene();
    pick(X.play.waters.towed);
    expect(status()).toContain(`${slid("94")} ${fill(S.touched, { back: "40", seconds: "63" })}`);
    setSlider(X.play.pace, 0.2);
    expect(status()).toContain(fill(S.coming, { rest: "3" }));
  });

  it("sets up the check of the canoe", async () => {
    renderWithProviders(<BoatwalkPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[0]));
    expect(status()).toContain(slid("115", "2.5"));
  });

  it("shows only the boat in the preview", async () => {
    renderWithProviders(<BoatwalkPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
