/**
 * The welded rail's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained;
 * a push that a settled track shrugs off and a freshly tamped one does not; a push too small, a cold rail and one as warm as when
 * it was laid; the check cases' "Set it up"; and the preview.
 *
 * The pushes are read for a reader who asked for reduced motion, for whom the track goes straight to where it comes to rest, so
 * no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LongrailPage, LongrailPreview } from "./longrail-page";
import { useTried } from "./tried";

const X = E.longrail;
const S = X.play.status;
/** A status line with its values, their units after a hard space as the page writes them. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((s, [key, value]) => s.replace(`{{${key}}}`, value.replace(" ", "\u00a0")), text);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text);
const scene = () => screen.findByRole("img", { name: X.view_track });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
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

describe("the rail without a gap", () => {
  it("draws the straight track, the scale and the chart, every equation explained", async () => {
    renderWithProviders(<LongrailPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_scale, X.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(line(S.safe, { force: "65 t", limit: "75.1 °C" }));
    expect(screen.getByTestId("track-straight")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.settled })).toBeDisabled();
  });

  it("lets a settled track spring back and a freshly tamped one buckle under the same push", async () => {
    renderWithProviders(<LongrailPage />);
    await scene();
    press(X.play.push);
    expect(screen.getByTestId("track-straight")).toBeInTheDocument();
    press(X.play.tamped);
    says(line(S.ready, { force: "65 t", push: "15 cm", need: "12.8 cm" }));
    press(X.play.push);
    says(line(S.bent, { out: "20 cm", left: "37 t" }));
    expect(screen.getByTestId("track-bent")).toBeInTheDocument();
    press(X.play.straighten);
    expect(screen.getByTestId("track-straight")).toBeInTheDocument();
  });

  it("springs back from a push too small, and straightens when a slider moves", async () => {
    renderWithProviders(<LongrailPage />);
    await scene();
    press(X.play.tamped);
    act(() => void setSlider(X.play.push_cm, 5));
    says(line(S.short, { force: "65 t", push: "5 cm", need: "12.8 cm" }));
    press(X.play.push);
    expect(screen.getByTestId("track-straight")).toBeInTheDocument();
    act(() => void setSlider(X.play.push_cm, 15));
    press(X.play.push);
    expect(screen.getByTestId("track-bent")).toBeInTheDocument();
    act(() => void setSlider(X.play.rail_c, 40));
    expect(screen.getByTestId("track-straight")).toBeInTheDocument();
  });

  it("pulls in the cold and does nothing at the temperature it was laid at", async () => {
    renderWithProviders(<LongrailPage />);
    await scene();
    act(() => void setSlider(X.play.rail_c, -20));
    says(line(S.cold, { force: "84 t" }));
    act(() => void setSlider(X.play.rail_c, 25));
    says(S.calm);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<LongrailPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    press(X.play.push);
    says(line(S.bent, { out: "32 cm", left: "39 t" }));
  });

  it("previews the straight track, no controls", async () => {
    renderWithProviders(<LongrailPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("track-straight")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
