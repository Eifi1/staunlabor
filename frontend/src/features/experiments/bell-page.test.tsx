/**
 * The water bell's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the page's bell closed on its pipe,
 * every equation explained, too little water and too much, a poke, the
 * preview, and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BellPage, BellPreview } from "./bell-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const B = E.bell;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const view = () => screen.findByRole("img", { name: B.view });

describe("the water bell", () => {
  it("closes the page's bell on its pipe 21 cm below the disc, every equation explained", async () => {
    renderWithProviders(<BellPage />);
    expect(await view()).toBeInTheDocument();
    expect(await screen.findByText(fill(B.play.closed, { depth: "21.3", width: "23.0" }))).toBeInTheDocument();
    expect(sliderText(B.play.flow)).toMatch(/^5\.0\b/);
    expect(screen.getByRole("img", { name: B.trick_view })).toBeInTheDocument();
    // Five in the model, one in the computation, one in the trick, five check cases.
    expect(legends()).toHaveLength(12);
  });

  it("lets the water only run over the disc's edge below 1.58 l/min, and opens the bell into the basin at 7", async () => {
    renderWithProviders(<BellPage />);
    await view();
    setSlider(B.play.flow, "1.5");
    expect(await screen.findByText(fill(B.play.none, { least: "1.58" }))).toBeInTheDocument();
    setSlider(B.play.flow, "7");
    expect(await screen.findByText(fill(B.play.basin, { basin: "40", width: "44.4" }))).toBeInTheDocument();
  });

  it("is poked by its button, and the hole is carried away with the water", async () => {
    renderWithProviders(<BellPage />);
    const drawing = await view();
    const before = drawing.querySelectorAll("circle").length;
    fireEvent.click(screen.getByRole("button", { name: B.play.poke }));
    expect(drawing.querySelectorAll("circle").length).toBeGreaterThan(before);
    await waitFor(() => expect(drawing.querySelectorAll("circle").length).toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("shows the page's bell as a preview, with neither sliders nor figures", async () => {
    renderWithProviders(<BellPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByText(B.figures.speed)).not.toBeInTheDocument();
  });

  it("sets up the flat sheet without gravity from its check case: it ends at the Taylor radius", async () => {
    renderWithProviders(<BellPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[0]);
    await waitFor(() => expect(sliderText(B.change.gravity)).toMatch(/^0\.00\b/));
    expect(await screen.findByText(fill(B.play.rim, { radius: "15.1" }))).toBeInTheDocument();
  });
});
