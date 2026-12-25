/**
 * The curls' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): both drawings, every
 * equation explained; the curls right after the cut, in damp air, after the water and new ones after that; the check cases'
 * "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so the clock stands until a slider sets it and the water works at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HaircurlPage, HaircurlPreview } from "./haircurl-page";

const X = E.haircurl;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders among the page's status regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const dry = () => screen.findByRole("img", { name: X.view_scene.dry });
const wet = () => screen.findByRole("img", { name: X.view_scene.wet });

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

describe("the two curls cut from the rod", () => {
  it("draws the hairs and the chart, every equation explained, right after the cut", async () => {
    renderWithProviders(<HaircurlPage />);
    await dry();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.dry, { time: "10 seconds", air: "65", wave: "80", perm: "92" });
    for (const line of [X.model.creep_numbers, X.model.soft_numbers, X.sweet.trick, X.sweet.hygrometer]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("opens the curl set with water further in damp air", async () => {
    renderWithProviders(<HaircurlPage />);
    await dry();
    setSlider(X.play.air, "82");
    await says(S.dry, { time: "10 seconds", air: "82", wave: "66", perm: "88" });
    expect(screen.getByText(X.play.half_tile)).toBeInTheDocument();
  });

  it("does not halve the curl within three years in dry air", async () => {
    renderWithProviders(<HaircurlPage />);
    await dry();
    expect(screen.queryByText(X.play.later)).not.toBeInTheDocument();
    setSlider(X.play.air, "45");
    await waitFor(() => expect(screen.getByText(X.play.later)).toBeInTheDocument());
  });

  it("loses the one curl in water, keeps the perm, and winds new hairs for the next setting", async () => {
    renderWithProviders(<HaircurlPage />);
    await dry();
    press(X.play.soak);
    await wet();
    await says(S.wet, { perm: "63" });
    expect(screen.getByText(X.play.straight)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.soak })).toBeDisabled();
    setSlider(X.play.air, "82");
    await dry();
    await says(S.dry, { time: "10 seconds", air: "82", wave: "66", perm: "88" });
  });

  it("sets up the perm's check, a day after the cut", async () => {
    renderWithProviders(<HaircurlPage />);
    await dry();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[4]));
    await says(S.dry, { time: "1 day", air: "65", wave: "55", perm: "83" });
  });

  it("shows only the two hairs in the preview", async () => {
    renderWithProviders(<HaircurlPreview paused />);
    await dry();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
