/**
 * The page of the hat that never repeats against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the floor, the chart and every equation explained; the floor grown to its largest and
 * taken up to four hats; the foil sent from one good place to the next, moved by its sliders and laid back; the check
 * cases' "Set it up"; and the preview. The counts are the port's (held to the engine by `simulate.test.ts`).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HattilePage, HattilePreview } from "./hattile-page";

const X = E.hattile;
const P = X.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const floor = () => screen.findByRole("img", { name: X.view_floor });
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.length)?.textContent;
const grown = (hats: string, mirrored: string, ratio: string) => fill(P.status.grown, { hats, mirrored, ratio });
const moved = (length: string, matched: string, inside: string, share: string) =>
  fill(P.status.moved, { length, matched, inside, share });

beforeEach(() => {
  mockExperiments();
});

describe("the hat that never repeats", () => {
  it("draws the floor and the chart, every equation explained, and starts with 169 hats", async () => {
    renderWithProviders(<HattilePage />);
    await floor();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(grown("169", "22", "6.68"));
    expect(screen.getByText(X.sweet.answer)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.back })).toBeDisabled();
  });

  it("grows to 7,921 hats and goes back to four, where there is no good place", async () => {
    renderWithProviders(<HattilePage />);
    await floor();
    press(P.grow);
    expect(status()).toBe(grown("1,156", "147", "6.86"));
    press(P.grow);
    expect(status()).toBe(grown("7,921", "1,009", "6.85"));
    expect(screen.getByRole("button", { name: P.grow })).toBeDisabled();
    for (let i = 0; i < 4; i++) press(P.shrink);
    expect(status()).toBe(grown("4", "1", "3.00"));
    expect(screen.getByRole("button", { name: P.shrink })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.good })).toBeDisabled();
  });

  it("sends the foil from one good place to the next, round again, and lays it back", async () => {
    renderWithProviders(<HattilePage />);
    await floor();
    press(P.good);
    expect(status()).toBe(moved("3.5", "11", "139", "7.9"));
    press(P.good);
    expect(status()).toBe(moved("9.2", "39", "117", "33.3"));
    press(P.good);
    expect(status()).toBe(moved("12.5", "45", "111", "40.5"));
    expect(screen.getByText(P.caption_foil)).toBeInTheDocument();
    press(P.good);
    expect(status()).toBe(moved("3.5", "11", "139", "7.9"));
    press(P.back);
    expect(status()).toBe(grown("169", "22", "6.68"));
  });

  it("moves the foil by its sliders, and back onto the floor when a step is laid", async () => {
    renderWithProviders(<HattilePage />);
    await floor();
    setSlider(P.columns, "-4");
    setSlider(P.rows, "1");
    expect(status()).toBe(moved("12.5", "45", "111", "40.5"));
    press(P.grow);
    expect(sliderText(P.columns)).toMatch(/^0\b/);
    expect(status()).toBe(grown("1,156", "147", "6.86"));
  });

  it("colours the hats by the way they lie", async () => {
    renderWithProviders(<HattilePage />);
    await floor();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.colours_of.turns })));
    expect(screen.getByText(P.caption_turns)).toBeInTheDocument();
  });

  it("sets up a check case: the largest floor, the foil laid back", async () => {
    renderWithProviders(<HattilePage />);
    await floor();
    press(P.good);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toBe(grown("7,921", "1,009", "6.85"));
  });

  it("previews the floor without controls", async () => {
    renderWithProviders(<HattilePreview paused />);
    await floor();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByTestId("hattile-grip")).not.toBeInTheDocument();
  });
});
