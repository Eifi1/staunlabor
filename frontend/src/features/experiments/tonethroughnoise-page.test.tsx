/**
 * The page of the tone behind the noise against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three drawings, every equation explained; the tone heard going on at first, the gap in
 * silence and with the noise an octave higher, the uncertain ground between; a tone that really goes on; a long gap; the
 * sound off until asked; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TonethroughnoisePage, TonethroughnoisePreview } from "./tonethroughnoise-page";

const T = E.tonethroughnoise;
const P = T.play;
const S = P.status;
const says = (line: string, db = "") =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(
      line.replaceAll("{{db}}", db),
    ),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_rounds });

// Reduced motion: the mark stands still until a test starts it.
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

describe("the tone behind the noise", () => {
  it("draws the rounds, the limit and the trick, every equation explained, the tone heard going on", async () => {
    renderWithProviders(<TonethroughnoisePage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_limit })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(11));
    await says(S.on, "13.8");
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("leaves the gap in silence, and with the same noise an octave higher", async () => {
    renderWithProviders(<TonethroughnoisePage />);
    await scene();
    pick(P.fills.silence);
    await says(S.silence);
    press(P.high);
    await says(S.gap, "36.4");
    expect(screen.getByRole("radio", { name: P.fills.noise })).toBeChecked();
    expect(sliderText(P.noise_hz)).toMatch(/^2,?000\b/);
    press(P.back);
    await says(S.on, "13.8");
  });

  it("calls it uncertain just under the limit, and says so of long gaps", async () => {
    renderWithProviders(<TonethroughnoisePage />);
    await scene();
    setSlider(P.tone_db, "55");
    await says(S.edge, "3.8");
    setSlider(P.gap_ms, "300");
    await says(`${S.edge} ${S.long}`, "3.8");
    // Where the gap is heard anyway, its length does not matter.
    setSlider(P.tone_db, "65");
    await says(S.gap, "6.2");
  });

  it("hides a tone that really goes on, and lets it be heard where the noise misses it", async () => {
    renderWithProviders(<TonethroughnoisePage />);
    await scene();
    pick(P.in_gaps.through);
    await says(S.real_hidden, "0.07");
    press(P.high);
    await says(S.real_heard, "32.4");
  });

  it("sets up the check cases, the tone cut out again", async () => {
    renderWithProviders(<TonethroughnoisePage />);
    await scene();
    pick(P.in_gaps.through);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.silence);
    expect(screen.getByRole("radio", { name: P.in_gaps.cut })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    await says(S.edge, "0.00");
  });

  it("previews the rounds, no controls", async () => {
    renderWithProviders(<TonethroughnoisePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
