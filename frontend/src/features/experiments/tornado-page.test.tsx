/**
 * The fire whirl's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the page's slats and fire with the
 * whirl's height held, the answer once the slats turn, radial slats too weak
 * for a whirl, a weaker fire under the same whirl, and the check cases'
 * "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TornadoPage, TornadoPreview } from "./tornado-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const T = E.tornado;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const side = (angle: string, plain: string) =>
  screen.findByRole("img", { name: fill(T.play.side_view, { angle, plain }) });
const answer = (flame: string, plain: string, ratio: string) => fill(T.play.answer, { flame, plain, ratio });

describe("the fire whirl", () => {
  it("stands a flame of 24 cm in slats at 55°, the whirl's height held, every equation explained", async () => {
    renderWithProviders(<TornadoPage />);
    expect(await side("55", "24 cm")).toBeInTheDocument();
    expect(screen.getByText(fill(T.play.whirling, { circulation: "0.34" }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: fill(T.play.top_view, { angle: "55" }) })).toBeInTheDocument();
    // The whirl's height is the page's question: held until the slats turn or the reader asks.
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    expect(screen.queryByText(T.figures.flame)).not.toBeInTheDocument();
    expect(screen.getByText(T.figures.plain)).toBeInTheDocument();
    // Inside the measurements at 55°: no warning.
    expect(screen.queryByText(T.play.outside)).not.toBeInTheDocument();
    // Seven in the model, five check cases.
    expect(legends()).toHaveLength(12);
  });

  it("says 50 cm, 2.1 times the plain flame, when asked; the trick's pull is 37 times gravity", async () => {
    renderWithProviders(<TornadoPage />);
    await side("55", "24 cm");
    showAnswer();
    expect(await screen.findByText(answer("50 cm", "24 cm", "2.1"))).toBeInTheDocument();
    expect(screen.getByText(T.figures.flame)).toBeInTheDocument();
    expect(screen.getByText(fill(T.sweet.layered, { swirl: "2.7", pull: "37" }))).toBeInTheDocument();
  });

  it("lets the answer out once the slats turn to 65°: 61 cm, 2.6 times", async () => {
    renderWithProviders(<TornadoPage />);
    await side("55", "24 cm");
    setSlider(T.play.angle, 65);
    expect(await side("65", "24 cm")).toBeInTheDocument();
    expect(screen.getByText(answer("61 cm", "24 cm", "2.6"))).toBeInTheDocument();
    expect(screen.getByText(fill(T.play.whirling, { circulation: "0.51" }))).toBeInTheDocument();
  });

  it("makes no whirl with the slats at 10°: the flame stays 24 cm, outside the measurements", async () => {
    renderWithProviders(<TornadoPage />);
    await side("55", "24 cm");
    setSlider(T.play.angle, 10);
    expect(await screen.findByText(fill(T.play.weak, { plain: "24 cm" }))).toBeInTheDocument();
    expect(screen.getByText(T.play.outside)).toBeInTheDocument();
    expect(screen.getByText(answer("24 cm", "24 cm", "1.0"))).toBeInTheDocument();
  });

  it("keeps the whirl at 50 cm under a weaker fire of 0.4 kW, the plain flame shrinking to 12 cm", async () => {
    renderWithProviders(<TornadoPage />);
    await side("55", "24 cm");
    showAnswer();
    setSlider(T.play.power, 0.4);
    expect(await side("55", "12 cm")).toBeInTheDocument();
    expect(screen.getByText(answer("50 cm", "12 cm", "4.1"))).toBeInTheDocument();
  });

  it("sets a check case up: the slats back at 55° and the fire at 1.5 kW", async () => {
    renderWithProviders(<TornadoPage />);
    await side("55", "24 cm");
    setSlider(T.play.angle, 20);
    setSlider(T.play.power, 0.8);
    // Four cases set the page up; NRC's 250 kW lies beyond it and has no button.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    fireEvent.click(buttons[1]);
    expect(await side("55", "24 cm")).toBeInTheDocument();
    expect(sliderText(T.play.angle)).toMatch(/^55/);
    expect(sliderText(T.play.power)).toMatch(/^1\.5/);
  });

  it("draws the tower in its preview", async () => {
    renderWithProviders(<TornadoPreview paused />);
    expect(await screen.findByRole("img", { name: /24 cm/ })).toBeInTheDocument();
  });
});
