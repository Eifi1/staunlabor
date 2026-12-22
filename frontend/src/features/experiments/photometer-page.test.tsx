/**
 * The grease spot between two lamps' page against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the paper's two views, the
 * contrast along the bench and the trick drawn, every equation explained; the
 * page's bench with four times the light from the left, the spot 36.9 % darker
 * from the left and 61.7 % brighter from the right; "Balance" putting the
 * paper at 60 cm, where it vanishes and the distances read the bulbs equal; a
 * disc half open moving the balance to 49.7 cm; a candle against a bulb read
 * as 15.92 times; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhotometerPage, PhotometerPreview } from "./photometer-page";

const P = E.photometer;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the light and the spot from each side, or what the distances say. */
const status = () =>
  screen.getAllByRole("status").find((element) => /light|spot/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const S = P.play.status;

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

describe("the grease spot between two lamps", () => {
  it("draws both views, the contrast and the trick, every equation explained, the spot seen at first", async () => {
    renderWithProviders(<PhotometerPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    const seen = [
      fill(S.more_left, { n: "4.00" }),
      fill(S.left_darker, { n: "36.9" }),
      fill(S.right_brighter, { n: "61.7" }),
    ].join(" ");
    expect(status()).toBe(seen);
    expect(screen.getByText(fill(P.scene.darker, { n: "36.9" }))).toBeInTheDocument();
    expect(screen.getByText(P.model.sheet_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.eye_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.computed.numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("“Balance” puts the paper at 60 cm, where the spot vanishes and the bulbs read equal", async () => {
    renderWithProviders(<PhotometerPage />);
    await scene();
    press(P.play.balance);
    await waitFor(() => expect(status()).toBe(fill(S.gone, { found: "1.00", true: "1.00" })));
    expect(sliderText(P.play.position)).toMatch(/^60\.0\b/);
    expect(screen.getByRole("button", { name: P.play.balance })).toBeDisabled();
    expect(screen.getAllByText(P.scene.gone)).toHaveLength(2);
  });

  it("a disc half open moves the balance to 49.7 cm", async () => {
    renderWithProviders(<PhotometerPage />);
    await scene();
    pick(P.play.discs.half);
    await waitFor(() => expect(screen.getByRole("button", { name: P.play.balance })).toBeEnabled());
    press(P.play.balance);
    await waitFor(() => expect(status()).toBe(fill(S.gone_disc, { found: "1.00", true: "1.00" })));
    expect(sliderText(P.play.position)).toMatch(/^49\.7\b/);
  });

  it("a candle against a 25 W bulb balances at 24.1 cm, the bulb read as 15.92 candles", async () => {
    renderWithProviders(<PhotometerPage />);
    await scene();
    act(() => fireEvent.change(screen.getByLabelText(P.play.left), { target: { value: "candle" } }));
    press(P.play.balance);
    await waitFor(() => expect(status()).toBe(fill(S.gone, { found: "15.92", true: "15.92" })));
    expect(sliderText(P.play.position)).toMatch(/^24\.1\b/);
  });

  it("sets up the half-open disc and the eye's stretch at the middle", async () => {
    renderWithProviders(<PhotometerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(S.gone_disc, { found: "1.00", true: "1.00" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(S.gone, { found: "1.00", true: "1.00" })));
    expect(sliderText(P.play.position)).toMatch(/^60\.0\b/);
  });

  it("previews the paper sliding through the balance, no controls", async () => {
    renderWithProviders(<PhotometerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
