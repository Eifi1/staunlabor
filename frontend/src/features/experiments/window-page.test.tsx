/**
 * The window to the sky: the page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the pool in section and the view
 * looking up; the window's size held back until the eye has moved, then
 * 4.54 m across at 2 m and half that at 1 m, always 97.2°; glass and diamond
 * narrowing it; the mirror's lines drawn beyond the rim; the rim's colours;
 * and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WindowPage } from "./window-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const W = E.window;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const status = (depth: string, diameter: string, across: string) => fill(W.play.status, { depth, diameter, across });
const pick = (option: string) =>
  fireEvent.click(
    within(screen.getByRole("radiogroup", { name: W.play.material })).getByRole("radio", { name: option }),
  );

async function section() {
  return screen.findByRole("img", { name: W.section_view });
}

describe("the window to the sky", () => {
  it("draws the pool in section, the view looking up and the rim, every equation explained", async () => {
    renderWithProviders(<WindowPage />);
    await section();
    expect(screen.getByRole("img", { name: W.up_view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.strip_view })).toBeInTheDocument();
    // Seven in the model, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("holds the window's size back until the eye moves, then gives 4.54 m across at 2 m and 2.27 m at 1 m", async () => {
    renderWithProviders(<WindowPage />);
    await section();
    expect(screen.queryByText(status("2.00", "4.54", "97.2"))).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(status("2.00", "4.54", "97.2"))).toBeInTheDocument();
    expect(screen.getByText(fill(W.play.mirror_line, { from: "6.8" }))).toBeInTheDocument();
    setSlider(W.play.depth, "1");
    expect(sliderText(W.play.depth)).toContain("1.00");
    expect(screen.getByText(status("1.00", "2.27", "97.2"))).toBeInTheDocument();
  });

  it("lets the eye's move show the answer, as the reader's try", async () => {
    renderWithProviders(<WindowPage />);
    await section();
    setSlider(W.play.depth, "3");
    expect(screen.getByText(status("3.00", "6.81", "97.2"))).toBeInTheDocument();
  });

  it("narrows the window in glass to 82.3° and in diamond to 48.9°", async () => {
    renderWithProviders(<WindowPage />);
    await section();
    showAnswer();
    pick(W.play.materials.glass);
    expect(sliderText(W.play.index)).toContain("1.520");
    expect(screen.getByText(status("2.00", "3.49", "82.3"))).toBeInTheDocument();
    pick(W.play.materials.diamond);
    expect(screen.getByText(status("2.00", "1.82", "48.9"))).toBeInTheDocument();
    pick(W.play.materials.water);
    expect(screen.getByText(status("2.00", "4.54", "97.2"))).toBeInTheDocument();
  });

  it("draws the sky's rays bent in and three of the eye's lines on each side mirrored to the bottom", async () => {
    renderWithProviders(<WindowPage />);
    const drawing = await section();
    // Six mirrored lines of sight, each to the surface and down to the bottom.
    expect(drawing.querySelectorAll("polyline")).toHaveLength(6);
    // Six of the sky's elevations on both sides, each in the air and in the water.
    expect(drawing.querySelectorAll("g[stroke] > line")).toHaveLength(24);
  });

  it("sets up the critical angle's case, the exhibit's water and the eye 2 m deep", async () => {
    renderWithProviders(<WindowPage />);
    await section();
    setSlider(W.play.depth, "0.5");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[0]);
    expect(await screen.findByText(status("2.00", "4.54", "97.2"))).toBeInTheDocument();
    expect(sliderText(W.play.index)).toContain("1.333");
  });
});
