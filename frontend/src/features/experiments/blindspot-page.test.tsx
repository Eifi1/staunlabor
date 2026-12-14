/**
 * The blind spot's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the screen not measured at first and
 * the card drawn at CSS's inch, the rectangle matched to a card setting the
 * scale the test is drawn at, the answer held until the eye in the view from
 * above reaches the spot, a dot too wide ever to vanish, the left eye, the
 * gap in a line, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlindspotPage } from "./blindspot-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const B = E.blindspot;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** A status line with its angle filled in, as the page writes it. */
const status = (key: keyof typeof B.status, angle: string) => B.status[key].replace("{{angle}}", angle);

const choose = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));

const widthOf = (name: string) => parseFloat(screen.getByRole("img", { name }).style.width);

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("the blind spot", () => {
  it("starts with the screen not yet measured, the card, the test and the eye drawn, every equation explained", async () => {
    renderWithProviders(<BlindspotPage />);
    expect(await screen.findByRole("img", { name: B.calibrate.label })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.test.label_dot })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_top })).toBeInTheDocument();
    expect(screen.getByText(B.calibrate.guess)).toBeInTheDocument();
    expect(screen.getByText(B.test.hint_right)).toBeInTheDocument();
    // The page's numbers, in the model's and the trick's words.
    expect(screen.getByText(B.model.range)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.trick)).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("draws the card at CSS's inch until measured: 323.5 by 204.0 pixels, the test card 120 mm wide", async () => {
    renderWithProviders(<BlindspotPage />);
    const card = await screen.findByRole("img", { name: B.calibrate.label });
    expect(parseFloat(card.style.width)).toBeCloseTo(323.53, 2);
    expect(parseFloat(card.style.height)).toBeCloseTo(204.02, 2);
    expect(tile(B.figures.per_px)).toMatch(/0\.265/);
    // 11 mm to the cross, 80 mm to the dot and 20 mm of line past it, its
    // radius and a 6 mm margin: 120 mm at 0.2646 mm a pixel.
    expect(widthOf(B.test.label_dot)).toBeCloseTo(120 / (25.4 / 96), 6);
  });

  it("measures the screen with the rectangle and draws the test at that scale", async () => {
    renderWithProviders(<BlindspotPage />);
    await screen.findByRole("img", { name: B.calibrate.label });
    setSlider(B.calibrate.size, "400");
    expect(await screen.findByText(B.calibrate.measured)).toBeInTheDocument();
    expect(tile(B.figures.per_mm)).toMatch(/4\.67/);
    expect(widthOf(B.test.label_dot)).toBeCloseTo(120 / (85.6 / 400), 6);
    choose(B.calibrate.orientation, B.calibrate.upright);
    const card = screen.getByRole("img", { name: B.calibrate.label });
    expect(parseFloat(card.style.height)).toBe(400);
  });

  it("holds back the distance until the eye reaches the spot: 28.8 cm, gone from 25.5 to 33.4 cm", async () => {
    renderWithProviders(<BlindspotPage />);
    await screen.findByRole("img", { name: B.view_top });
    // The eye starts twice as far, 58 cm away: the dot 7.9° aside, seen.
    expect(sliderText(B.eye.distance)).toMatch(/^58\.0\b/);
    expect(screen.getByText(status("seen", "7.9"))).toBeInTheDocument();
    expect(screen.queryByText(B.figures.vanish)).not.toBeInTheDocument();
    setSlider(B.eye.distance, "29");
    expect(await screen.findByText(status("gone", "15.4"))).toBeInTheDocument();
    expect(tile(B.figures.vanish)).toMatch(/28\.8/);
    expect(tile(B.figures.near)).toMatch(/25\.5/);
    expect(tile(B.figures.far)).toMatch(/33\.4/);
    // Nearer, the dot's outer edge leaves the spot first.
    setSlider(B.eye.distance, "25");
    expect(await screen.findByText(status("partly", "17.7"))).toBeInTheDocument();
  });

  it("says a dot wider than 2.7 cm never vanishes whole", async () => {
    renderWithProviders(<BlindspotPage />);
    await screen.findByRole("img", { name: B.view_top });
    showAnswer();
    setSlider(B.test.dot, "28");
    expect(await screen.findByText(B.test.too_wide.replace("{{cm}}", "2.7"))).toBeInTheDocument();
  });

  it("puts the dot on the left for the left eye, and a line with a gap in its place", async () => {
    renderWithProviders(<BlindspotPage />);
    await screen.findByRole("img", { name: B.view_top });
    choose(B.test.eye, B.test.eyes.left);
    expect(await screen.findByText(B.test.hint_left)).toBeInTheDocument();
    choose(B.test.target, B.test.targets.gap);
    expect(screen.getByRole("img", { name: B.test.label_gap })).toBeInTheDocument();
    // The gap's two pieces of line, and the cross's two arms.
    expect(screen.getByRole("img", { name: B.test.label_gap }).children).toHaveLength(4);
  });

  it("sets up the nearest and the farthest distance, and the rectangle at CSS's inch", async () => {
    renderWithProviders(<BlindspotPage />);
    await screen.findByRole("img", { name: B.view_top });
    await setUp(3);
    await waitFor(() => expect(sliderText(B.eye.distance)).toMatch(/^25\.5\b/));
    expect(tile(B.figures.near)).toMatch(/25\.5/);
    await setUp(4);
    await waitFor(() => expect(sliderText(B.eye.distance)).toMatch(/^33\.4\b/));
    setSlider(B.calibrate.size, "500");
    expect(await screen.findByText(B.calibrate.measured)).toBeInTheDocument();
    await setUp(5);
    expect(await screen.findByText(B.calibrate.guess)).toBeInTheDocument();
    expect(sliderText(B.calibrate.size)).toMatch(/^324\b/);
  });
});
