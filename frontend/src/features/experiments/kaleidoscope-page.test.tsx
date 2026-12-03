/**
 * The mirror angle's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): five images at 60°, held back until
 * the mirrors are tried; three, seven and eleven at 90°, 45° and 30°; at 72°
 * five, and four with the block on the middle line; at 100° three or four;
 * the eye on the middle line missing one at 72° and seeing it from near the
 * left mirror; the light's ways drawn only when asked; and a check case's
 * "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KaleidoscopePage } from "./kaleidoscope-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const K = E.kaleidoscope;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, String(value)), text);
const even = (count: number, parts: number) => fill(K.play.even_other, { count, parts });

async function view() {
  return screen.findByRole("img", { name: K.view });
}

describe("the mirror angle", () => {
  it("draws the mirrors from above with the block and its five images at 60°, every equation explained", async () => {
    renderWithProviders(<KaleidoscopePage />);
    const drawing = await view();
    // Each block is two halves: the block itself and its five images.
    expect(drawing.querySelectorAll("rect")).toHaveLength(12);
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds the count back until the mirrors are tried, then says five images at 60°, all seen", async () => {
    renderWithProviders(<KaleidoscopePage />);
    await view();
    expect(screen.queryByText(even(5, 6))).not.toBeInTheDocument();
    setSlider(K.play.block, "25");
    expect(await screen.findByText(even(5, 6))).toBeInTheDocument();
    expect(screen.getByText(K.play.seen_all)).toBeInTheDocument();
  });

  it("counts three images at 90°, seven at 45° and eleven at 30°", async () => {
    renderWithProviders(<KaleidoscopePage />);
    await view();
    showAnswer();
    setSlider(K.play.angle, "90");
    expect(sliderText(K.play.angle)).toContain("90");
    expect(screen.getByText(even(3, 4))).toBeInTheDocument();
    setSlider(K.play.angle, "45");
    expect(screen.getByText(even(7, 8))).toBeInTheDocument();
    setSlider(K.play.angle, "30");
    expect(screen.getByText(even(11, 12))).toBeInTheDocument();
  });

  it("at 72° counts five images, and four with the block on the middle line", async () => {
    renderWithProviders(<KaleidoscopePage />);
    await view();
    showAnswer();
    setSlider(K.play.angle, "72");
    expect(screen.getByText(fill(K.play.odd, { images: 5, parts: 5 }))).toBeInTheDocument();
    setSlider(K.play.block, "36");
    expect(screen.getByText(fill(K.play.odd_middle, { images: 4, parts: 5 }))).toBeInTheDocument();
  });

  it("at 100° says the count depends on where the block stands, three or four", async () => {
    renderWithProviders(<KaleidoscopePage />);
    await view();
    showAnswer();
    setSlider(K.play.angle, "100");
    const between = { parts: "3.60", fewest: 3, most: 4 };
    expect(screen.getByText(fill(K.play.between, { images: 4, ...between }))).toBeInTheDocument();
    setSlider(K.play.block, "10");
    expect(screen.getByText(fill(K.play.between, { images: 3, ...between }))).toBeInTheDocument();
  });

  it("at 72° the eye on the middle line sees four of the five, and all five from near the left mirror", async () => {
    renderWithProviders(<KaleidoscopePage />);
    await view();
    showAnswer();
    setSlider(K.play.angle, "72");
    expect(screen.getByText(fill(K.play.seen_some, { seen: 4 }))).toBeInTheDocument();
    setSlider(K.play.eye, "10");
    expect(screen.getByText(K.play.seen_all)).toBeInTheDocument();
  });

  it("draws the light's way to every image the eye sees, and only while asked", async () => {
    renderWithProviders(<KaleidoscopePage />);
    const drawing = await view();
    expect(drawing.querySelectorAll("polyline")).toHaveLength(5);
    fireEvent.click(screen.getByRole("switch", { name: K.play.paths }));
    expect(drawing.querySelectorAll("polyline")).toHaveLength(0);
  });

  it("sets up the odd case at 72°, the block off the middle line", async () => {
    renderWithProviders(<KaleidoscopePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[4]);
    expect(await screen.findByText(fill(K.play.odd, { images: 5, parts: 5 }))).toBeInTheDocument();
    expect(sliderText(K.play.angle)).toContain("72");
    expect(screen.getByText(fill(K.play.seen_some, { seen: 4 }))).toBeInTheDocument();
  });
});
