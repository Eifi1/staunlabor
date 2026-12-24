/**
 * The pulley block's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the views and every equation explained;
 * a hundred kilos too heavy on four strands; six strands lift them to the top;
 * a hand that eases off and friction that holds, then does not; the ends of the
 * sliders; the check cases' "Set it up"; and the preview.
 */
import { describe, beforeEach, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PulleysPage, PulleysPreview } from "./pulleys-page";
import { useTried } from "./tried";

const P = E.pulleys;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const LONG = { timeout: 60_000 };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("a hundred kilos with one hand", () => {
  it("draws the views, every equation explained, the load too heavy on four strands", async () => {
    renderWithProviders(<PulleysPage />);
    await scene();
    for (const name of [P.view_chart, P.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.down, { hand: "250", pull: "305.7" }));
  });

  it("lifts it to the top on six strands, holds it with less, and loses it with less still", async () => {
    renderWithProviders(<PulleysPage />);
    await scene();
    press(P.play.needed);
    await waitFor(() => expect(sliderText(P.play.parts)).toMatch(/^6\b/));
    // Faster than ten seconds: a hand that has a strong pull on one strand.
    setSlider(P.play.hand, 1000);
    setSlider(P.play.load, 50);
    setSlider(P.play.parts, 1);
    await waitFor(() => expect(status()).toContain(fill(S.top, { hand: "1,000", pull: "534.5", n: "1" })), LONG);
    setSlider(P.play.hand, 500);
    await waitFor(() => expect(status()).toContain(fill(S.hangs, { hand: "500", pull: "534.5", hold: "449.8" })));
    setSlider(P.play.hand, 440);
    await waitFor(() => expect(status()).toContain(fill(S.down, { hand: "440", pull: "534.5" })), LONG);
  }, 180_000);

  it("names no best number and no limit where there is none", async () => {
    renderWithProviders(<PulleysPage />);
    await scene();
    expect(screen.queryByText(P.play.no_best)).not.toBeInTheDocument();
    setSlider(P.play.friction, 0);
    await waitFor(() => expect(screen.getByText(P.play.no_best)).toBeInTheDocument());
    expect(screen.getByText(P.play.no_limit)).toBeInTheDocument();
    // Five hundred kilos and ten newtons: no strands of the slider do it.
    setSlider(P.play.load, 500);
    setSlider(P.play.hand, 10);
    await waitFor(() => expect(screen.getByRole("button", { name: P.play.needed })).toBeDisabled());
  });

  it("sets up the twelve strands and the manufacturer's ten", async () => {
    renderWithProviders(<PulleysPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(fill(S.lifts, { hand: "250", pull: "81.7", n: "12" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.play.friction)).toMatch(/^4\.5/));
    expect(sliderText(P.play.parts)).toMatch(/^10\b/);
  });

  it("previews the load on its way up, no controls", async () => {
    renderWithProviders(<PulleysPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
