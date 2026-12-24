/**
 * The hanging rope's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation
 * explained; the bare chain, the road on it, only the road, a rope nearly straight; the two buttons; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SuspensionPage, SuspensionPreview } from "./suspension-page";
import { useTried } from "./tried";

const F = E.suspension;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the rope a road is hung on", () => {
  it("draws the bare chain, its gap and the chart, every equation explained", async () => {
    renderWithProviders(<SuspensionPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_gap })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.chain, { half: "18.8", quarter: "25" }));
    expect(screen.queryByTestId("road")).not.toBeInTheDocument();
  });

  it("changes the curve with the road, to the parabola when only the road weighs", async () => {
    renderWithProviders(<SuspensionPage />);
    await scene();
    const bare = screen.getByTestId("rope").getAttribute("d");
    setSlider(F.play.road, "50");
    await says(fill(S.between, { half: "21.3", gap: "7.8 cm", chain: "14 cm" }));
    expect(screen.getByTestId("road")).toBeInTheDocument();
    expect(screen.getByTestId("rope").getAttribute("d")).not.toBe(bare);
    setSlider(F.play.road, "100");
    await says(fill(S.parabola, { half: "25", chain: "14 cm" }));
  });

  it("says that a rope nearly straight hangs almost alike either way", async () => {
    renderWithProviders(<SuspensionPage />);
    await scene();
    setSlider(F.play.sag, "1");
    await says(fill(S.flat, { chain: S.tiny }));
  });

  it("goes to the Golden Gate Bridge and back to the chain", async () => {
    renderWithProviders(<SuspensionPage />);
    await scene();
    fireEvent.click(screen.getByRole("button", { name: F.play.gate }));
    await says(fill(S.between, { half: "24.9", gap: "13 cm", chain: "58 cm" }));
    fireEvent.click(screen.getByRole("button", { name: F.play.chain }));
    await says(fill(S.chain, { half: "18.8", quarter: "25" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SuspensionPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(F.play.road)).toMatch(/^77/));
    await says(fill(S.between, { half: "24.9", gap: "13 cm", chain: "58 cm" }));
  });

  it("previews the rope with its road, no controls", async () => {
    renderWithProviders(<SuspensionPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("road")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
