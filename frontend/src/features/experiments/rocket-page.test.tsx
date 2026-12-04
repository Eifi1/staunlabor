/**
 * The water rocket's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the bottle half full on its launcher,
 * every equation explained, a launch, the chart held back until asked for, a
 * bottle too full to empty, and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RocketPage, RocketPreview } from "./rocket-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const R = E.rocket;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const onPad = () => screen.findByRole("img", { name: fill(R.view, { water: "750", height: "0.0" }) });

describe("the water rocket", () => {
  it("stands half full on its launcher at 4 bar, every equation explained", async () => {
    renderWithProviders(<RocketPage />);
    expect(await onPad()).toBeInTheDocument();
    expect(screen.getByText(fill(R.play.ready, { ml: "750", bar: "4.0" }))).toBeInTheDocument();
    expect(sliderText(R.play.fill)).toMatch(/^50\b/);
    expect(sliderText(R.play.pressure)).toMatch(/^4\.0\b/);
    // Four in the model, three in the computation, one in the trick, six check cases.
    expect(legends()).toHaveLength(14);
  });

  it("launches at a press, and holds the chart of every fill back until it is asked for", async () => {
    renderWithProviders(<RocketPage />);
    await onPad();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: R.play.launch }));
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    expect(screen.queryByText(fill(R.play.ready, { ml: "750", bar: "4.0" }))).not.toBeInTheDocument();
    showAnswer();
    const caption = fill(R.chart.caption, { best: "28", height: "43.8", bare: "38", bare_height: "36.4" });
    expect(await screen.findByText(caption)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: R.play.again }));
    expect(await onPad()).toBeInTheDocument();
  });

  it("says when the bottle is too full for the air to empty it, and how much water flies along", async () => {
    renderWithProviders(<RocketPage />);
    await onPad();
    expect(screen.queryByText(fill(R.change.spent, { left: "560" }))).not.toBeInTheDocument();
    setSlider(R.play.fill, "80");
    expect(await screen.findByText(fill(R.change.spent, { left: "560" }))).toBeInTheDocument();
    expect(screen.getByText(fill(R.play.ready, { ml: "1,200", bar: "4.0" }))).toBeInTheDocument();
  });

  it("shows the page's bottle on its launcher as a preview, with neither controls nor chart", async () => {
    renderWithProviders(<RocketPreview paused />);
    expect(await onPad()).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: R.play.launch })).not.toBeInTheDocument();
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
  });

  it("sets up Fischer and colleagues' rocket from its check case and launches it", async () => {
    renderWithProviders(<RocketPage />);
    await onPad();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(sliderText(R.play.fill)).toMatch(/^35\b/));
    expect(sliderText(R.play.pressure)).toMatch(/^2\.0\b/);
    expect(sliderText(R.change.nozzle)).toMatch(/^9\.0\b/);
    expect(sliderText(R.change.exponent)).toMatch(/^1\.35\b/);
    expect(await screen.findByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });
});
