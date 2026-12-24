/**
 * The page of the boomerang that comes back, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the three drawings and every equation explained; the start's
 * throw caught, and the three that lack something not; a slider's new throw; the check cases' "Set it
 * up"; a throw flown in real time; and the preview.
 *
 * All but the flown throw is read for a reader who asked for reduced motion, for whom the flight
 * stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BoomerangPage, BoomerangPreview } from "./boomerang-page";
import { useTried } from "./tried";

const B = E.boomerang;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text);
/** The play's line under the sliders: how the throw ends. */
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const flight = () => screen.findByRole("img", { name: B.view_flight });
const calm = (query: string) => ({
  matches: query === "(prefers-reduced-motion: reduce)",
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", calm);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the boomerang that comes back", () => {
  it("draws its three views, every equation explained, the start's throw caught", async () => {
    renderWithProviders(<BoomerangPage />);
    await flight();
    for (const name of [B.view_lean, B.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(B.play.status.caught, { t: "5.8", lean: "50", far: "9.2" }));
    expect(screen.getByText(fill(B.play.lift_note, { weight: "0.7" }))).toBeInTheDocument();
    expect(screen.getByText("92 %")).toBeInTheDocument();
    expect(screen.getByText("R = 5.4 m")).toBeInTheDocument();
  });

  it("does not come back flat, hardly spinning or without a wing's shape, and does again thrown well", async () => {
    renderWithProviders(<BoomerangPage />);
    await flight();
    press(B.play.flat);
    expect(sliderText(B.play.lean)).toMatch(/^90/);
    expect(status()).toContain(fill(B.play.status.landed, { t: "2.8", miss: "9.1" }));
    press(B.play.slack);
    expect(sliderText(B.play.spin)).toMatch(/^10/);
    expect(status()).toContain(fill(B.play.status.landed, { t: "1.4", miss: "7.4" }));
    press(B.play.stick);
    expect(status()).toContain(fill(B.play.status.landed, { t: "0.9", miss: "16.2" }));
    expect(screen.getByText(B.play.no_circle)).toBeInTheDocument();
    press(B.play.good);
    expect(screen.queryByText(B.play.no_circle)).not.toBeInTheDocument();
    expect(status()).toContain(fill(B.play.status.caught, { t: "5.8", lean: "50", far: "9.2" }));
  });

  it("flies a new throw with every slider", async () => {
    renderWithProviders(<BoomerangPage />);
    await flight();
    setSlider(B.play.mass, "120");
    expect(sliderText(B.play.mass)).toMatch(/^120/);
    expect(status()).toContain(fill(B.play.status.landed, { t: "2.0", miss: "12.9" }));
  });

  it("sets up a check case's throw", async () => {
    renderWithProviders(<BoomerangPage />);
    await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(B.play.mass)).toMatch(/^120/));
  });

  it("flies on its own where motion is welcome", { timeout: 180_000 }, async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<BoomerangPage />);
    const scene = await flight();
    await waitFor(() => expect(scene.textContent).toMatch(/0\.[3-9] s/), { timeout: 60_000 });
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<BoomerangPreview paused />);
    expect(await flight()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
