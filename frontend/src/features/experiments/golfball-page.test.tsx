/**
 * The page of the golf ball with dents, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): both drawings and every equation explained; the start's two carries, the
 * smooth ball given the other's lift, the women's drive and no spin; a slider's new stroke; the check
 * cases' "Set it up"; a stroke flown in real time; and the preview.
 *
 * All but the flown stroke is read for a reader who asked for reduced motion, for whom both flights
 * stand complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GolfballPage, GolfballPreview } from "./golfball-page";
import { useTried } from "./tried";

const B = E.golfball;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text);
/** The play's line under the sliders: how far the two balls fly. */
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

describe("the golf ball with dents", () => {
  it("draws both views, every equation explained, the start's two carries", async () => {
    renderWithProviders(<GolfballPage />);
    const scene = await flight();
    expect(screen.getByRole("img", { name: B.view_drag })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(B.play.status.none, { dimpled: "227", smooth: "100", share: "44" }));
    expect(scene.textContent).toContain("227 m");
    expect(scene.textContent).toContain(B.scene.no_lift);
  });

  it("gives the smooth ball the other's lift, and takes the spin from both", async () => {
    renderWithProviders(<GolfballPage />);
    const scene = await flight();
    act(() => fireEvent.click(screen.getByText(B.play.lift_same)));
    expect(status()).toContain(fill(B.play.status.same, { dimpled: "227", smooth: "155", share: "68" }));
    expect(scene.textContent).not.toContain(B.scene.no_lift);
    press(B.play.no_spin);
    expect(sliderText(B.play.spin)).toMatch(/^0/);
    expect(status()).toContain(fill(B.play.status.still, { dimpled: "124", smooth: "100", share: "80" }));
    press(B.play.men);
    expect(sliderText(B.play.speed)).toMatch(/^269/);
    expect(status()).toContain(fill(B.play.status.same, { dimpled: "227", smooth: "155", share: "68" }));
  });

  it("flies the women's drive, and a new stroke with a slider", async () => {
    renderWithProviders(<GolfballPage />);
    await flight();
    press(B.play.women);
    expect(sliderText(B.play.speed)).toMatch(/^225/);
    expect(status()).toContain(fill(B.play.status.none, { dimpled: "193", smooth: "91", share: "47" }));
    setSlider(B.play.launch, "20");
    expect(sliderText(B.play.launch)).toMatch(/^20/);
    expect(status()).not.toContain(fill(B.play.status.none, { dimpled: "193", smooth: "91", share: "47" }));
  });

  it("sets up a check case's stroke", async () => {
    renderWithProviders(<GolfballPage />);
    await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(B.play.speed)).toMatch(/^225/));
  });

  it("flies on its own where motion is welcome", { timeout: 180_000 }, async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<GolfballPage />);
    const scene = await flight();
    await waitFor(() => expect(scene.textContent).toMatch(/0\.[3-9] s/), { timeout: 60_000 });
  });

  it("previews the stroke, no controls", async () => {
    renderWithProviders(<GolfballPreview paused />);
    expect(await flight()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
