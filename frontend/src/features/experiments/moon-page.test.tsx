/**
 * The moon walk's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the walker and every equation
 * explained, the answer held until asked, a usual Earth pace walking on Earth
 * and past the limit on the Moon, the change and the jump on each world, the
 * check cases' "Set it up", a shorter leg, and the energy chart giving way
 * where no step can be walked.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonPage } from "./moon-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const M = E.moon;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** A status sentence as the page fills it in. */
const status = (template: string, fr: string, change: string) =>
  template.replace("{{fr}}", fr).replace("{{change}}", change);

const world = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));

describe("the moon walk", () => {
  it("shows the walker from the side, every equation explained", async () => {
    renderWithProviders(<MoonPage />);
    expect(await screen.findByRole("img", { name: M.view })).toBeInTheDocument();
    expect(screen.getByText(M.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.moon)).toBeInTheDocument();
    expect(screen.getByText(M.model.suit)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("holds back the change and the limit until asked, then says a usual pace walks on Earth", async () => {
    renderWithProviders(<MoonPage />);
    await screen.findByRole("img", { name: M.view });
    expect(screen.queryByText(M.figures.change)).not.toBeInTheDocument();
    expect(screen.queryByText(status(M.status.walk, "0.22", "0.42"))).not.toBeInTheDocument();
    showAnswer();
    expect(await screen.findByText(status(M.status.walk, "0.22", "0.42"))).toBeInTheDocument();
    expect(tile(M.figures.change)).toMatch(/1\.93/);
    expect(tile(M.figures.limit)).toMatch(/2\.97/);
    expect(tile(M.figures.jump_height)).toMatch(/0\.11/);
    expect(tile(M.figures.jump_time)).toMatch(/0\.31/);
  });

  it("puts the same pace past the walking limit on the Moon, and jumps six times as high there", async () => {
    renderWithProviders(<MoonPage />);
    await screen.findByRole("img", { name: M.view });
    world(M.worlds.moon);
    expect(await screen.findByText(status(M.status.beyond, "1.34", "0.89"))).toBeInTheDocument();
    expect(tile(M.figures.change)).toMatch(/1\.14/);
    expect(tile(M.figures.limit)).toMatch(/1\.21/);
    expect(tile(M.figures.jump_height)).toMatch(/0\.69/);
    expect(tile(M.figures.jump_time)).toMatch(/1\.85/);
    await waitFor(() => expect(sliderText(M.play.gravity)).toMatch(/^1\.62\b/));
    // No walking step to show there.
    expect(screen.getByText(M.change.beyond_note)).toBeInTheDocument();
    // Mars still walks at it.
    world(M.worlds.mars);
    expect(await screen.findByText(status(M.status.walk, "0.58", "0.63"))).toBeInTheDocument();
    expect(tile(M.figures.change)).toMatch(/1\.45/);
  });

  it("sets up the check cases' walkers: just short of the limit on the Moon a person would run", async () => {
    renderWithProviders(<MoonPage />);
    await screen.findByRole("img", { name: M.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    expect(await screen.findByText(status(M.status.run, "0.99", "0.89"))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: M.worlds.moon })).toBeChecked();
    expect(screen.getByText(M.change.energy_hint)).toBeInTheDocument();
  });

  it("changes to running sooner with a shorter leg, and calls a moved gravity the reader's own", async () => {
    renderWithProviders(<MoonPage />);
    await screen.findByRole("img", { name: M.view });
    showAnswer();
    setSlider(M.change.leg, "0.5");
    await waitFor(() => expect(tile(M.figures.change)).toMatch(/1\.44/));
    setSlider(M.play.gravity, "5");
    await waitFor(() => expect(screen.getByRole("radio", { name: M.worlds.own })).toBeChecked());
  });

  it("jumps on the button, which waits until the walker is down again", async () => {
    renderWithProviders(<MoonPage />);
    await screen.findByRole("img", { name: M.view });
    const jump = screen.getByRole("button", { name: M.play.jump });
    fireEvent.click(jump);
    await waitFor(() => expect(jump).toBeDisabled());
  });
});
