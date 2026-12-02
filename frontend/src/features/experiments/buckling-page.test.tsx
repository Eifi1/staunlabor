/**
 * The buckling ruler's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the ruler straight under its weights
 * up to the critical load and bowed past it, the critical load held back until
 * then, the ends held another way, the weights dragged on, the grid's
 * eigenvalue, the check cases' "Set it up", and every equation explained.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BucklingPage } from "./buckling-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const bowed = (cm: string) => E.buckling.play.bowed.replace("{{cm}}", cm);

const view = () => screen.findByRole("group", { name: E.buckling.view });

describe("the buckling ruler", () => {
  it("stands straight with nothing on it, and explains every equation", async () => {
    renderWithProviders(<BucklingPage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByText(E.buckling.play.straight)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.buckling.play.push })).toBeDisabled();
    // Three in the model, two in the computation, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("stays straight up to 596 g and bows far out just past it, then shows the critical load", async () => {
    renderWithProviders(<BucklingPage />);
    await view();
    setSlider(E.buckling.play.load, "590");
    expect(screen.getByText(E.buckling.play.straight)).toBeInTheDocument();
    // The answer is held until the ruler has buckled.
    expect(screen.queryAllByText("596")).toHaveLength(0);
    setSlider(E.buckling.play.load, "610");
    // 2 % past the critical load, the top already stands 7.9 cm out.
    expect(await screen.findByText(bowed("7.9"))).toBeInTheDocument();
    expect(screen.getAllByText("596").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: E.buckling.play.push })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: E.buckling.play.push }));
    expect(screen.getByText(bowed("7.9"))).toBeInTheDocument();
  });

  it("carries the same weights straight again once hinged at both ends", async () => {
    renderWithProviders(<BucklingPage />);
    await view();
    setSlider(E.buckling.play.load, "610");
    expect(await screen.findByText(bowed("7.9"))).toBeInTheDocument();
    const ends = screen.getByRole("radiogroup", { name: E.buckling.play.ends });
    fireEvent.click(screen.getByRole("radio", { name: E.buckling.ends.pinned_pinned }));
    expect(ends).toBeInTheDocument();
    expect(await screen.findByText(E.buckling.play.straight)).toBeInTheDocument();
    // Four times as much: 2386 g, and sixteen times clamped at both ends.
    expect(screen.getAllByText(/^2,?386$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^9,?542$/).length).toBeGreaterThan(0);
  });

  it("takes weights dragged onto the top end", async () => {
    renderWithProviders(<BucklingPage />);
    const drawing = await view();
    const weights = drawing.querySelector("g.cursor-ns-resize");
    expect(weights).not.toBeNull();
    fireEvent.pointerDown(weights!, { pointerId: 1, clientX: 0, clientY: 100 });
    // Twice the full stack's height is the slider's whole track, a kilogram here: down by 60, 500 g.
    fireEvent.pointerMove(drawing, { pointerId: 1, clientX: 0, clientY: 160 });
    await waitFor(() => expect(sliderText(E.buckling.play.load)).toMatch(/^500\b/));
    expect(screen.getByText(E.buckling.play.straight)).toBeInTheDocument();
    fireEvent.pointerMove(drawing, { pointerId: 1, clientX: 0, clientY: 220 });
    fireEvent.pointerUp(drawing, { pointerId: 1 });
    await waitFor(() => expect(sliderText(E.buckling.play.load)).toMatch(/^1,?000\b/));
    expect(screen.queryByText(E.buckling.play.straight)).not.toBeInTheDocument();
  });

  it("finds the critical load on a grid, the closer the more pieces", async () => {
    renderWithProviders(<BucklingPage />);
    await view();
    // 20 pieces: 0.0514 % short of Euler's, the second eigenvalue 8.963 times the first.
    expect(screen.getByText("0.0514")).toBeInTheDocument();
    expect(screen.getByText("8.963")).toBeInTheDocument();
    setSlider(E.buckling.grid.pieces, "200");
    expect(await screen.findByText("0.0005")).toBeInTheDocument();
    expect(screen.getByText("9.000")).toBeInTheDocument();
  });

  it("sets up the check cases: ten pieces hinged, and the top end turned square", async () => {
    renderWithProviders(<BucklingPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(sliderText(E.buckling.grid.pieces)).toMatch(/^10\b/));
    expect(screen.getByRole("radio", { name: E.buckling.ends.pinned_pinned })).toBeChecked();
    fireEvent.click(buttons[5]);
    await waitFor(() => expect(sliderText(E.buckling.play.load)).toMatch(/^831\b/));
    expect(screen.getByRole("radio", { name: E.buckling.ends.clamped_free })).toBeChecked();
    expect(await screen.findByText(bowed("22.9"))).toBeInTheDocument();
  });
});
