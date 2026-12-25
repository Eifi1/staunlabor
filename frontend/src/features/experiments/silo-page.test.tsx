/**
 * The silo's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the wheat the floor
 * carries at the start; higher, wider, smoother and empty; Janssen's box; the filling and
 * its way out; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SiloPage, SiloPreview } from "./silo-page";

const S = E.silo;
const P = S.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_scene });
const START = fill(P.status.holds, { grain: "251", floor: "49.7", share: "20", times: "9.4" });

beforeEach(() => mockExperiments());

describe("more grain, but no more pressure below", () => {
  it("draws the silos, the charts and the layers, every equation explained, full at first", async () => {
    renderWithProviders(<SiloPage />);
    await scene();
    // By their labels: a drawing in a part still folded has no role to be found by.
    for (const name of [S.view_chart, S.view_layers, S.view_box])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("spares the floor when the wheat stands higher, and less so in a wider silo", async () => {
    renderWithProviders(<SiloPage />);
    await scene();
    setSlider(P.height, 40);
    expect(
      await screen.findByText(fill(P.status.holds, { grain: "402", floor: "50", share: "12", times: "15.0" })),
    ).toBeInTheDocument();
    press(P.large);
    expect(sliderText(P.height)).toMatch(/^25\.0\b/);
    setSlider(P.diameter, 8);
    expect(
      await screen.findByText(fill(P.status.holds, { grain: "1,010", floor: "368", share: "37", times: "5.1" })),
    ).toBeInTheDocument();
  });

  it("rests all the wheat on the floor without friction, and says when it is empty", async () => {
    renderWithProviders(<SiloPage />);
    await scene();
    press(P.smooth);
    expect(await screen.findByText(fill(P.status.smooth, { grain: "251" }))).toBeInTheDocument();
    expect(screen.getByText(P.never)).toBeInTheDocument();
    setSlider(P.height, 0);
    expect(await screen.findByText(P.status.empty)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.fill })).toBeDisabled();
  });

  it("shows a silo as small as Janssen's box", async () => {
    renderWithProviders(<SiloPage />);
    await scene();
    press(P.cell);
    expect(sliderText(P.diameter)).toMatch(/^0\.4\b/);
    expect(
      await screen.findByText(fill(P.status.holds, { grain: "0.302", floor: "0.0499", share: "17", times: "11.3" })),
    ).toBeInTheDocument();
  });

  it("fills both silos, and goes to the end when asked or when the silo is changed", async () => {
    renderWithProviders(<SiloPage />);
    await scene();
    press(P.fill);
    expect(await screen.findByText(P.status.filling)).toBeInTheDocument();
    press(P.skip);
    expect(await screen.findByText(START)).toBeInTheDocument();
    press(P.fill);
    setSlider(P.side, 0.5);
    expect(await screen.findByRole("button", { name: P.fill })).toBeInTheDocument();
  });

  it("sets a check case up, its whole silo", async () => {
    renderWithProviders(<SiloPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.diameter)).toMatch(/^3\.0\b/);
    expect(sliderText(P.height)).toMatch(/^12\.0\b/);
    expect(sliderText(P.side)).toMatch(/^0\.75\b/);
  });

  it("previews the two silos, without a control", async () => {
    renderWithProviders(<SiloPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
