/**
 * The flame's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the two views, every equation explained; Davy's net that holds and a wide one that does not; mixtures
 * that do not burn; the assumed speeds near the limits; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FireflamePage, FireflamePreview } from "./fireflame-page";
import { useTried } from "./tried";

const F = E.fireflame;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("the flame behind the net", () => {
  it("draws the lamp and the chart, every equation explained, at its end for whoever wants no motion", async () => {
    renderWithProviders(<FireflamePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(fill(S.holds, { quench: "3.23", hole: "0.65" }));
    expect(screen.getByText(F.scene.holds)).toBeInTheDocument();
    expect(screen.getByTestId("burnt")).toBeInTheDocument();
  });

  it("lets the flame through a wide net", async () => {
    renderWithProviders(<FireflamePage />);
    await scene();
    const narrow = screen.getByTestId("net").childElementCount;
    setSlider(F.play.hole, "5");
    await waitFor(() => expect(screen.getByText(F.scene.passes)).toBeInTheDocument());
    expect(screen.getByTestId("net").childElementCount).toBeLessThan(narrow);
  });

  it("burns neither with too little methane nor with too much", async () => {
    renderWithProviders(<FireflamePage />);
    await scene();
    setSlider(F.play.methane, "4");
    await says(S.lean);
    expect(screen.getByText(F.scene.none)).toBeInTheDocument();
    expect(screen.queryByTestId("burnt")).not.toBeInTheDocument();
    expect(screen.getAllByText(F.play.none)).toHaveLength(3);
    setSlider(F.play.methane, "16");
    await says(S.rich);
  });

  it("says where the speed is assumed", async () => {
    renderWithProviders(<FireflamePage />);
    await scene();
    expect(screen.queryByText(F.play.assumed)).not.toBeInTheDocument();
    setSlider(F.play.methane, "5.5");
    expect(await screen.findByText(F.play.assumed)).toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<FireflamePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(F.play.methane)).toMatch(/^7\.2/));
    await says(fill(S.holds, { quench: "5.70", hole: "4.60" }));
  });

  it("previews the flame, no controls", async () => {
    renderWithProviders(<FireflamePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
