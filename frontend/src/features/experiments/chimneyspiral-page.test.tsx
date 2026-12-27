/**
 * The page of the chimney with the spiral against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; what the status says in, beside and far from the chimney's beat, at the edge and
 * after a wide swing; the minute that is skipped; the range that a long spiral ends; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChimneyspiralPage, ChimneyspiralPreview } from "./chimneyspiral-page";

const X = E.chimneyspiral;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the chimney with the spiral", () => {
  it("draws the chimney, its two charts and the shares, every equation explained, the vortices in its beat", async () => {
    renderWithProviders(<ChimneyspiralPage />);
    await scene();
    for (const name of [X.view_wind, X.view_trace, X.view_shares]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.locked, { own: "1.35", sway: "44" }));
  });

  it("sways by 37 mm after a minute from rest", async () => {
    renderWithProviders(<ChimneyspiralPage />);
    const view = await scene();
    expect(view.textContent).toContain(fill(X.scene.sways, { mm: "0" }));
    press(X.play.minute);
    expect(view.textContent).toContain(fill(X.scene.sways, { mm: "37" }));
  });

  it("tells a wind too weak, too strong, almost right and at the edge", async () => {
    renderWithProviders(<ChimneyspiralPage />);
    await scene();
    setSlider(X.play.wind_m_s, 2.5);
    expect(status()).toContain(fill(S.slow, { own: "1.35", vortex: "1.00", sway: "0.4" }));
    setSlider(X.play.wind_m_s, 4);
    expect(status()).toContain("1.60");
    setSlider(X.play.wind_m_s, 3.6);
    expect(status()).toContain(fill(S.either, { sway: "37" }));
    press(X.play.to_critical);
    expect(status()).toContain(fill(S.locked, { own: "1.35", sway: "44" }));
    setSlider(X.play.spiral_pct, 50);
    expect(status()).toContain(fill(S.near, { sway: "4.1" }));
    expect(screen.getByText(X.play.band_none)).toBeInTheDocument();
  });

  it("knows a swing that is left over from before", async () => {
    renderWithProviders(<ChimneyspiralPage />);
    await scene();
    press(X.play.minute);
    setSlider(X.play.wind_m_s, 2.5);
    expect(status()).toContain(S.left_over);
  });

  it("draws the spiral, and the bare chimney's curve dashed beside its own", async () => {
    renderWithProviders(<ChimneyspiralPage />);
    const view = await scene();
    const chart = screen.getByRole("img", { name: X.view_wind });
    expect(view.querySelectorAll("polyline")).toHaveLength(0);
    expect(chart.querySelectorAll("polyline")).toHaveLength(1);
    setSlider(X.play.spiral_pct, 30);
    expect(view.querySelectorAll("polyline").length).toBeGreaterThan(3);
    expect(chart.querySelectorAll("polyline")).toHaveLength(2);
  });

  it("sets the check cases up, the swing settled", async () => {
    renderWithProviders(<ChimneyspiralPage />);
    const view = await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.spiral_pct)).toMatch(/^30/);
    expect(view.textContent).toContain(fill(X.scene.sways, { mm: "12" }));
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.spiral_pct)).toMatch(/^0/);
    expect(view.textContent).toContain(fill(X.scene.sways, { mm: "43" }));
  });

  it("previews the chimney in its swing, no controls", async () => {
    renderWithProviders(<ChimneyspiralPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
