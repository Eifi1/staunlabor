/**
 * The vortex street against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the 2 cm rod in water shedding at the start, its
 * rate held back and every equation explained; in oil two eddies standing,
 * then the onset; a thin rod in a slow stream, closed behind it; the answer
 * asked for; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { VortexPage, VortexPreview } from "./vortex-page";

const V = E.vortex;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{{${key}}}`).join(value), text);
const tank = () => screen.findByRole("img", { name: /^The tank from above/ });
const pickOil = () => {
  const liquids = screen.getByRole("radiogroup", { name: V.play.liquid });
  fireEvent.click(within(liquids).getByRole("radio", { name: V.play.liquids.oil }));
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the vortex street", () => {
  it("starts with the 2 cm rod in water at 5 cm/s shedding, its rate held back, every equation explained", async () => {
    renderWithProviders(<VortexPage />);
    expect(await tank()).toHaveAttribute("aria-label", fill(V.view.label_irregular, { re: "997" }));
    expect(screen.getByText(fill(V.play.status.irregular, { re: "997" }))).toBeInTheDocument();
    expect(sliderText(V.play.speed)).toMatch(/^5\.00\b/);
    expect(sliderText(V.play.diameter)).toMatch(/^2\.00\b/);
    expect(screen.getByRole("radio", { name: V.play.liquids.water })).toBeChecked();
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    expect(screen.queryByText(V.figures.f)).not.toBeInTheDocument();
    // The street passes at 4.05 cm/s, which gives nothing away.
    expect(screen.getAllByText("4.05").length).toBeGreaterThan(0);
    // Six in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(V.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(V.sweet.trick)).toBeInTheDocument();
  });

  it("in oil two eddies 0.84 rod widths long stand behind it, and to the onset at 12.57 cm/s it sheds", async () => {
    renderWithProviders(<VortexPage />);
    await tank();
    pickOil();
    const values = { re: "18.7", length: "0.84", onset: "12.57", liquid: V.play.liquid_in.oil };
    expect(await screen.findByText(fill(V.play.status.eddies, values))).toBeInTheDocument();
    expect(await tank()).toHaveAttribute("aria-label", fill(V.view.label_eddies, { re: "18.7", length: "1.68" }));
    fireEvent.click(screen.getByRole("button", { name: V.play.to_onset }));
    expect(await screen.findByText(fill(V.play.status.stable, { re: "47.0" }))).toBeInTheDocument();
    expect(sliderText(V.play.speed)).toMatch(/^12\.57\b/);
  });

  it("a 2 mm rod in a stream of 2 mm/s closes the water behind it", async () => {
    renderWithProviders(<VortexPage />);
    await tank();
    // Both logarithmic sliders to their left ends (a track's position, 0 to 1).
    setSlider(V.play.speed, "0");
    setSlider(V.play.diameter, "0");
    const text = fill(V.play.status.attached, { re: "4.0", separation: "6.29" });
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("asked, it answers 0.523 Hz, every 1.91 s on each side, one every 0.96 s", async () => {
    renderWithProviders(<VortexPage />);
    await tank();
    showAnswer();
    const answer = fill(V.answer.sheds, { f: "0.523", period: "1.91", half: "0.96", st: "0.209" });
    expect(screen.getByText(answer)).toBeInTheDocument();
    for (const figure of ["0.523", "1.91", "0.209", "7.74", "2.17", "20.8"]) {
      expect(screen.getAllByText(figure).length, figure).toBeGreaterThan(0);
    }
  });

  it("sets up Roshko's stable range in oil, 20 cm/s, where it sheds 1.519 times a second", async () => {
    renderWithProviders(<VortexPage />);
    await tank();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(screen.getByText(fill(V.play.status.stable, { re: "74.8" }))).toBeInTheDocument());
    showAnswer();
    expect(screen.getAllByText("1.519").length).toBeGreaterThan(0);
  });

  it("draws the preview's tank", async () => {
    renderWithProviders(<VortexPreview paused />);
    expect(await tank()).toBeInTheDocument();
  });
});
