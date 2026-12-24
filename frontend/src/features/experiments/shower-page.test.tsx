/**
 * The shower's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; the
 * eager hand from cold; the patient one; the one that reckons; the visitor's own
 * tap; the check cases' "Set it up"; and the preview.
 */
import { describe, beforeEach, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShowerPage, ShowerPreview } from "./shower-page";
import { useTried } from "./tried";

const P = E.shower;
const S = P.play.status;
/** A status line with its figures left open. */
const like = (line: string) =>
  new RegExp(
    `^${line
      .split(/\{\{\w+\}\}/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[\\d.]+")}$`,
  );
const said = (line: string) => screen.getAllByRole("status").some((e) => like(line).test(e.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const LONG = { timeout: 60_000 };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("too cold, too hot, too cold", () => {
  it("draws the views, every equation explained, and the eager hand in the cold", async () => {
    renderWithProviders(<ShowerPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(said(S.cold)).toBe(true);
    expect(screen.getByText(P.play.regime.swings)).toBeInTheDocument();
  });

  it("names the hand that never passes, and the one that never calms down", async () => {
    renderWithProviders(<ShowerPage />);
    await scene();
    press(P.play.patient);
    await waitFor(() => expect(sliderText(P.play.eager)).toMatch(/^4\.6/));
    expect(screen.getByText(P.play.regime.creeps)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.play.patient })).toBeDisabled();
    setSlider(P.play.eager, 25);
    await waitFor(() => expect(screen.getByText(P.play.regime.grows)).toBeInTheDocument());
    expect(screen.getByText(P.play.not_settled)).toBeInTheDocument();
  });

  it("gives too hot water after the cold", async () => {
    renderWithProviders(<ShowerPage />);
    await scene();
    // A short pipe and a hasty hand: too hot after a few seconds.
    setSlider(P.play.pipe, 3);
    setSlider(P.play.eager, 40);
    // Hotter water still to come at first, then the tap is past it.
    await waitFor(() => expect(said(S.hotter)).toBe(true), LONG);
    await waitFor(() => expect(said(S.hot)).toBe(true), LONG);
  }, 180_000);

  it("lets the hand that reckons wait, and the visitor turn the tap himself", async () => {
    renderWithProviders(<ShowerPage />);
    await scene();
    pick(P.play.hands.remembers);
    await waitFor(() => expect(said(S.reckons)).toBe(true));
    expect(screen.queryByText(P.play.regime.swings)).not.toBeInTheDocument();
    pick(P.play.hands.own);
    await waitFor(() => expect(screen.queryByText(P.play.hottest_tile)).not.toBeInTheDocument());
    expect(said(S.own_there)).toBe(true);
    setSlider(P.play.own, 56);
    await waitFor(() => expect(said(S.own_way)).toBe(true));
  });

  it("sets up the hand at the upper limit and the one that reckons", async () => {
    renderWithProviders(<ShowerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.play.eager)).toMatch(/^19\.7/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(said(S.reckons)).toBe(true));
    expect(sliderText(P.play.eager)).toMatch(/^12/);
  });

  it("previews the pipe filling with hot water, no controls", async () => {
    renderWithProviders(<ShowerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
