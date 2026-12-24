/**
 * The page on the car on its way against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the views and every equation explained; at 50
 * the tyres, at 120 the air; the two speeds by their buttons; a wind from behind that
 * stands still with the car and one that pushes; nothing running besides; the check
 * cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CruisingPage, CruisingPreview } from "./cruising-page";
import { useTried } from "./tried";

const P = E.cruising;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the car on its way", () => {
  it("draws the views, every equation explained, the tyres ahead at 50 km/h", async () => {
    renderWithProviders(<CruisingPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.tyres, { speed: "50", tyres: "70", air: "30" }));
  });

  it("has the air ahead at 120 km/h, and both alike by the button", async () => {
    renderWithProviders(<CruisingPage />);
    await scene();
    setSlider(P.play.speed, 120);
    await waitFor(() => expect(status()).toContain(fill(S.air, { speed: "120", tyres: "29", air: "71" })));
    const equal = screen.getByRole("button", { name: P.play.equal });
    act(() => fireEvent.click(equal));
    await waitFor(() => expect(status()).toContain(fill(S.equal, { speed: "76" })));
    expect(equal).toBeDisabled();
  });

  it("finds the least current only where something runs besides", async () => {
    renderWithProviders(<CruisingPage />);
    await scene();
    const best = screen.getByRole("button", { name: P.play.best });
    act(() => fireEvent.click(best));
    await waitFor(() => expect(sliderText(P.play.speed)).toMatch(/^29\b/));
    setSlider(P.play.aux, 0);
    await waitFor(() => expect(screen.getByText(P.play.best_none)).toBeInTheDocument());
    expect(best).toBeDisabled();
  });

  it("says when the wind keeps pace with the car, and when it pushes", async () => {
    renderWithProviders(<CruisingPage />);
    await scene();
    setSlider(P.play.wind, -30);
    setSlider(P.play.speed, 30);
    await waitFor(() => expect(status()).toContain(fill(S.still, { speed: "30" })));
    setSlider(P.play.speed, 20);
    await waitFor(() => expect(status()).toContain(S.pushes));
  });

  it("sets up the headwind of the check cases", async () => {
    renderWithProviders(<CruisingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.play.wind)).toMatch(/^30\b/));
    expect(sliderText(P.play.speed)).toMatch(/^100\b/);
  });

  it("previews the car on its way, no controls", async () => {
    renderWithProviders(<CruisingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
