/**
 * The page of the car on its springs against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start without a damper; a worn, a good
 * and a very hard one; too little damping to calm down in time; a slow drive that keeps the wheel on the road; a
 * check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShockabsorberPage, ShockabsorberPreview } from "./shockabsorber-page";
import { useTried } from "./tried";

const X = E.shockabsorber;
const P = X.play;
const S = P.status;
const fill = (line: string, s: string) => line.replace("{{s}}", s);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const fit = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("springs alone will not do", () => {
  it("starts without a damper, the body bouncing on, every equation explained", async () => {
    renderWithProviders(<ShockabsorberPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_body, X.view_load, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.none, fill(S.air, "4.27"));
    expect(screen.getByRole("radio", { name: P.dampers.none })).toBeChecked();
    expect(screen.getByText(P.calm_none)).toBeInTheDocument();
    expect(screen.getAllByText(P.endless)).toHaveLength(2);
  });

  it("calms the body with a good damper, later with a worn one, and sets the slider", async () => {
    renderWithProviders(<ShockabsorberPage />);
    await scene();
    fit(P.dampers.good);
    await says(fill(S.calm, "0.7"), fill(S.air, "0.02"));
    expect(sliderText(P.damper)).toMatch(/^1,?500/);
    expect(screen.queryByText(P.endless)).not.toBeInTheDocument();
    fit(P.dampers.worn);
    await says(fill(S.calm, "3.1"), fill(S.air, "0.03"));
  });

  it("says so where the damping is too weak to calm the body in time", async () => {
    renderWithProviders(<ShockabsorberPage />);
    await scene();
    setSlider(P.damper, "100");
    await says(S.weak, fill(S.air, "0.12"));
    for (const name of Object.values<string>(P.dampers)) expect(screen.getByRole("radio", { name })).not.toBeChecked();
  });

  it("keeps the wheel on the road at a slow drive", async () => {
    renderWithProviders(<ShockabsorberPage />);
    await scene();
    setSlider(P.speed, "10");
    await says(S.none, S.ground);
  });

  it("sets up a check case, its damper and its speed", async () => {
    renderWithProviders(<ShockabsorberPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.speed)).toMatch(/^10/));
    expect(screen.getByRole("radio", { name: P.dampers.good })).toBeChecked();
    await says(fill(S.calm, "1.3"), S.ground);
  });

  it("previews the car without a damper, no controls", async () => {
    renderWithProviders(<ShockabsorberPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(X.scene.ground)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
