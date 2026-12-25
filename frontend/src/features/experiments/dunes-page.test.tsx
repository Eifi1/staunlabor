/**
 * The dunes' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the low dune catching up and what is said then; equal dunes and a higher one behind; the later
 * measurements; the dune cut open; a check case's "Set it up"; and the preview. Reduced motion, so that the clock stands.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DunesPage, DunesPreview } from "./dunes-page";

const X = E.dunes;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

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
});

describe("the dune that walks", () => {
  it("draws the dunes, the speeds and the cone, every equation explained", async () => {
    renderWithProviders(<DunesPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_cone })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(fill(X.scene.rear, { speed: "17.7" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.front, { speed: "5.1" }))).toBeInTheDocument();
    expect(status()).toContain(fill(S.chasing, { gap: "60", years: "4.7" }));
  });

  it("goes to the meeting and back to the start", async () => {
    renderWithProviders(<DunesPage />);
    await scene();
    press(X.play.skip);
    expect(status()).toContain(fill(S.met, { years: "4.7" }));
    expect(status()).toContain(fill(S.merge, { share: "1.6" }));
    expect(screen.getByRole("button", { name: X.play.skip })).toBeDisabled();
    press(PLAY.restart);
    expect(status()).toContain(fill(S.chasing, { gap: "60", years: "4.7" }));
  });

  it("says what simulations have larger dunes do", async () => {
    renderWithProviders(<DunesPage />);
    await scene();
    setSlider(X.play.rear_m, 7);
    press(X.play.skip);
    expect(status()).toContain(fill(S.shed, { share: "12.6" }));
    setSlider(X.play.rear_m, 10);
    press(X.play.skip);
    expect(status()).toContain(fill(S.swap, { share: "32.6" }));
  });

  it("never lets an equal or a higher dune catch up", async () => {
    renderWithProviders(<DunesPage />);
    await scene();
    setSlider(X.play.rear_m, 15);
    expect(status()).toContain(fill(S.equal, { gap: "60" }));
    setSlider(X.play.front_m, 6);
    expect(status()).toContain(fill(S.behind, { gap: "60" }));
    expect(screen.getByRole("button", { name: X.play.skip })).toBeDisabled();
  });

  it("goes by the later measurements, and cuts the other dune open", async () => {
    renderWithProviders(<DunesPage />);
    await scene();
    pick(X.play.hastenrath);
    expect(screen.getByText(fill(X.scene.rear, { speed: "30.6" }))).toBeInTheDocument();
    expect(status()).toContain(fill(S.chasing, { gap: "60", years: "4.2" }));
    expect(screen.getByText(X.scene.cut_rear)).toBeInTheDocument();
    pick(X.play.front);
    expect(screen.getByText(X.scene.cut_front)).toBeInTheDocument();
  });

  it("sets up a check case", async () => {
    renderWithProviders(<DunesPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[1]));
    expect(screen.getByText(fill(X.scene.rear, { speed: "26.7" }))).toBeInTheDocument();
  });

  it("shows only the two dunes in the preview", async () => {
    renderWithProviders(<DunesPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
