/**
 * The Pulfrich pendulum's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the glass put down as it starts,
 * the bob going round clockwise behind the left eye's glass and the other way
 * behind the right eye's, a clear glass delaying nothing, the check cases'
 * "Set it up", and a longer pendulum swinging slower.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PulfrichPage } from "./pulfrich-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const P = E.pulfrich;
const glass = (option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: P.play.glass })).getByRole("radio", { name: option }));

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  fireEvent.click(buttons[index]);
};

describe("the Pulfrich pendulum", () => {
  it("starts with the glass put down and the bob swinging straight, every equation explained", async () => {
    renderWithProviders(<PulfrichPage />);
    expect(await screen.findByRole("img", { name: P.view_top })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_front })).toBeInTheDocument();
    expect(screen.getByText(P.status.none)).toBeInTheDocument();
    expect(
      within(screen.getByRole("radiogroup", { name: P.play.glass })).getByRole("radio", { name: P.play.eyes.none }),
    ).toBeChecked();
    // The page's numbers, in the trick's words.
    expect(screen.getByText(P.sweet.behind)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.dark)).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("puts the glass before the left eye: the bob goes round clockwise, 35 cm behind and 26 cm in front", async () => {
    renderWithProviders(<PulfrichPage />);
    await screen.findByRole("img", { name: P.view_top });
    glass(P.play.eyes.left);
    expect(await screen.findByText(P.status.clockwise)).toBeInTheDocument();
    expect(tile(P.figures.light)).toMatch(/10\.0/);
    expect(tile(P.figures.delay)).toMatch(/15\.0/);
    expect(tile(P.figures.speed)).toMatch(/0\.63/);
    expect(tile(P.figures.shift)).toMatch(/9\.4/);
    expect(tile(P.figures.farthest)).toMatch(/35\.0/);
    expect(tile(P.figures.nearest)).toMatch(/26\.0/);
  });

  it("turns the ellipse round behind the right eye's glass, and a clear glass delays nothing", async () => {
    renderWithProviders(<PulfrichPage />);
    await screen.findByRole("img", { name: P.view_top });
    glass(P.play.eyes.right);
    expect(await screen.findByText(P.status.anticlockwise)).toBeInTheDocument();
    setSlider(P.play.density, "0");
    expect(await screen.findByText(P.status.clear)).toBeInTheDocument();
    expect(tile(P.figures.farthest)).toMatch(/0\.0/);
    // A darker glass, a deeper ellipse: density 2 reaches 85 cm behind, 46 cm in front.
    setSlider(P.play.density, "2");
    await waitFor(() => expect(tile(P.figures.farthest)).toMatch(/85\.0/));
    expect(tile(P.figures.nearest)).toMatch(/45\.9/);
    expect(tile(P.figures.delay)).toMatch(/30\.0/);
  });

  it("sets up the bob in the middle, held 35 cm behind the plane, and the light glass", async () => {
    renderWithProviders(<PulfrichPage />);
    await screen.findByRole("img", { name: P.view_top });
    await setUp(3);
    expect(await screen.findByText(P.status.clockwise)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: PLAY.run })).toBeInTheDocument();
    expect(tile(P.figures.now)).toMatch(/35\.0/);
    await setUp(4);
    await waitFor(() => expect(sliderText(P.play.density)).toMatch(/^0\.1\b/));
    expect(tile(P.figures.delay)).toMatch(/1\.5/);
    await setUp(1);
    expect(await screen.findByText(P.status.anticlockwise)).toBeInTheDocument();
  });

  it("lets a longer pendulum swing slower", async () => {
    renderWithProviders(<PulfrichPage />);
    await screen.findByRole("img", { name: P.view_top });
    expect(tile(P.figures.period)).toMatch(/2\.01/);
    setSlider(P.change.length, "2");
    await waitFor(() => expect(tile(P.figures.period)).toMatch(/2\.84/));
  });
});
