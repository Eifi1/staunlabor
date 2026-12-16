/**
 * Sinking with closed eyes against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the platform at the top and every
 * equation explained, the felt rising at the stop and the lowest felt point
 * open from the start, a start that sets the run going, a start under the
 * threshold from a check case's "Set it up", open eyes, and a deeper drop.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SinkingPage } from "./sinking-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const S = E.sinking;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

const view = () => screen.findByRole("img", { name: S.view });

describe("sinking with closed eyes", () => {
  it("shows the platform at the top, every equation explained, and nothing held back", async () => {
    renderWithProviders(<SinkingPage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByText(S.play.ready)).toBeInTheDocument();
    expect(screen.getByText(S.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.turn)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
    // Seven in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(13);
  });

  it("says from the start that the stop feels like rising at 8.8 cm/s, and the lowest felt point 19 cm down", async () => {
    renderWithProviders(<SinkingPage />);
    await view();
    expect(tile(S.figures.felt_stop)).toMatch(/8\.8/);
    expect(tile(S.figures.lowest)).toMatch(/19/);
    expect(tile(S.figures.force)).toMatch(/9\.81/);
  });

  it("sets the run going on «Lower», and back to the top again", async () => {
    renderWithProviders(<SinkingPage />);
    await view();
    fireEvent.click(screen.getByRole("button", { name: S.play.start }));
    const now = new RegExp(`^${S.play.now.split("{{")[0]}`);
    expect(await screen.findByText(now)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: S.play.reset }));
    expect(await screen.findByText(S.play.ready)).toBeInTheDocument();
  });

  it("sets up the threshold's case: a start under 0.067 m/s² is not felt at all", async () => {
    renderWithProviders(<SinkingPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[1]);
    expect(await screen.findByText(S.play.unnoticed)).toBeInTheDocument();
    expect(tile(S.figures.felt_stop)).toMatch(/0\.0/);
    expect(tile(S.figures.lowest)).toMatch(/\D0\s?cm$/);
  });

  it("with open eyes feels what truly happens", async () => {
    renderWithProviders(<SinkingPage />);
    await view();
    fireEvent.click(screen.getByRole("radio", { name: S.eyes.open }));
    expect(await screen.findByText(S.play.seeing)).toBeInTheDocument();
    expect(tile(S.figures.lowest)).toMatch(/60/);
  });

  it("feels its stop more like rising after a deeper drop", async () => {
    renderWithProviders(<SinkingPage />);
    await view();
    setSlider(S.play.drop, "2");
    await waitFor(() => expect(tile(S.figures.felt_stop)).toMatch(/9\.2/));
  });
});
