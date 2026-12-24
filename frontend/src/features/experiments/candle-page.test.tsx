/**
 * The candle's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the balance and the trick's drawing, every equation
 * explained; the reading that falls in the open, rises with the fumes caught and
 * stands still under the glass; each way's end; the check cases' "Set it up";
 * the preview.
 *
 * The clock itself is not waited for: the button and the slider let the time pass.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CandlePage, CandlePreview } from "./candle-page";

const T = E.candle;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the balance shows and why. */
const status = () => screen.getAllByRole("status").find((element) => /balance/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const reading = () => screen.getByTestId("reading").textContent;

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("where the wax goes", () => {
  it("draws the balance and the trick, every equation explained, the candle not lit yet", async () => {
    renderWithProviders(<CandlePage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start);
    expect(reading()).toBe("0.00 g");
    expect(screen.queryByTestId("flame")).not.toBeInTheDocument();
    for (const line of [T.model.masses_numbers, T.model.balance_numbers, T.model.glass, T.sweet.numbers]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("grows lighter in the open and heavier with the same candle's fumes caught", async () => {
    renderWithProviders(<CandlePage />);
    await scene();
    setSlider(T.play.time, "1");
    await says(S.open, { burnt: "6.30", fumes: "28.02" });
    expect(reading()).toBe("−6.30 g");
    expect(screen.getByTestId("flame")).toBeInTheDocument();
    pick(T.play.ways.caught);
    await says(S.caught, { burnt: "6.30", oxygen: "21.72" });
    expect(reading()).toBe("+21.72 g");
    expect(screen.getByTestId("catcher")).toBeInTheDocument();
    press(T.play.to_end);
    await says(S.caught_out, { oxygen: "172.38" });
    expect(screen.queryByTestId("flame")).not.toBeInTheDocument();
    pick(T.play.ways.open);
    await says(S.open_out, { burnt: "50.00", fumes: "222.38" });
  });

  it("shows no change under the glass, where the flame is out at 14 % of oxygen", async () => {
    renderWithProviders(<CandlePage />);
    await scene();
    setSlider(T.play.time, "2");
    pick(T.play.ways.closed);
    // Another clock: lit afresh.
    await says(S.start);
    setSlider(T.play.time, "20");
    await says(S.closed, { percent: "18.1", burnt: "0.035" });
    press(T.play.to_end);
    await says(S.closed_out, { seconds: "48", percent: "14.0", burnt: "0.084" });
    expect(reading()).toBe("0.000 g");
    expect(screen.getByRole("button", { name: T.play.to_end })).toBeDisabled();
    setSlider(T.play.limit, "10");
    await says(S.closed, { percent: "14.0", burnt: "0.084" });
  });

  it("takes less oxygen for stearin", async () => {
    renderWithProviders(<CandlePage />);
    await scene();
    pick(T.play.ways.caught);
    pick(T.play.waxes.stearin);
    setSlider(T.play.time, "1");
    await says(S.caught, { burnt: "6.30", oxygen: "18.42" });
  });

  it("sets up the caught hour and the tealight under its beaker", async () => {
    renderWithProviders(<CandlePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.caught, { burnt: "6.30", oxygen: "21.72" });
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toHaveTextContent(/still 14\.\d % of oxygen/));
    press(T.play.to_end);
    await says(S.closed_out, { seconds: "14.1", percent: "14.0", burnt: "0.011" });
  });

  it("previews the balance with the fumes caught, no controls", async () => {
    renderWithProviders(<CandlePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("catcher")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
