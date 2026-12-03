/**
 * The lasso chain: the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the loop on its wheel with every
 * equation explained, the pull λv² as the wheel and the chain change, the
 * answer held back, the knock, the throw and the hanging up again, the
 * trick's numbers, a check case's "Set it up", and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LassoPage, LassoPreview } from "./lasso-page";
import { useTried } from "./tried";

const W = E.lasso;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the lasso chain", () => {
  it("draws the loop on its wheel with the pull λv² and every equation explained", async () => {
    renderWithProviders(<LassoPage />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    for (const name of [W.play.tap, W.play.throw, W.play.hang])
      expect(screen.getByRole("button", { name })).toBeEnabled();
    expect(sliderText(W.play.speed)).toMatch(/^6\.0\b/);
    // λv² at 6 m/s and 0.1 kg a metre.
    expect(screen.getByText(W.figures.pull)).toBeInTheDocument();
    expect(screen.getAllByText("3.60").length).toBeGreaterThan(0);
    // Four in what happens, two in how it is computed, one for each of the five checks.
    expect(legends()).toHaveLength(11);
  });

  it("holds back the wave against the chain until asked", async () => {
    renderWithProviders(<LassoPage />);
    await screen.findByRole("img", { name: W.view });
    expect(screen.queryByText(W.figures.wave)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(W.figures.wave)).toBeInTheDocument();
    expect(screen.getByText((text) => text.startsWith(W.play.answer.split("{{wave}}")[0]))).toBeInTheDocument();
  });

  it("throws the loop off the wheel, and hangs it back", async () => {
    renderWithProviders(<LassoPage />);
    await screen.findByRole("img", { name: W.view });
    fireEvent.click(screen.getByRole("button", { name: W.play.tap }));
    fireEvent.click(screen.getByRole("button", { name: W.play.throw }));
    // In the air: no more knocking at the button's spot, no second throw.
    expect(screen.getByRole("button", { name: W.play.tap })).toBeDisabled();
    expect(screen.getByRole("button", { name: W.play.throw })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: W.play.hang }));
    expect(screen.getByRole("button", { name: W.play.throw })).toBeEnabled();
  });

  it("pulls with λv²: twice the speed four times, twice the mass twice", async () => {
    renderWithProviders(<LassoPage />);
    await screen.findByRole("img", { name: W.view });
    setSlider(W.play.speed, "3");
    await waitFor(() => expect(sliderText(W.play.speed)).toMatch(/^3\.0\b/));
    expect(screen.getAllByText("0.90").length).toBeGreaterThan(0);
    setSlider(W.change.density, "0.2");
    await waitFor(() => expect(sliderText(W.change.density)).toMatch(/^0\.20\b/));
    expect(screen.getAllByText("1.80").length).toBeGreaterThan(0);
  });

  it("says in the trick how much of the pull at the wheel is λv²", async () => {
    renderWithProviders(<LassoPage />);
    await screen.findByRole("img", { name: W.view });
    const numbers = W.sweet.numbers.replace("{{pull}}", "3.60").replace("{{top}}", "4.29").replace("{{share}}", "84");
    expect(await screen.findByText(numbers)).toBeInTheDocument();
  });

  it("sets the pull's case up: no gravity, no drag", async () => {
    renderWithProviders(<LassoPage />);
    await screen.findByRole("img", { name: W.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByRole("radio", { name: W.change.none })).toBeChecked());
    expect(sliderText(W.change.drag)).toMatch(/^0\.00\b/);
  });

  it("draws the preview, the loop running round its wheel, with no controls", async () => {
    renderWithProviders(<LassoPreview paused />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
