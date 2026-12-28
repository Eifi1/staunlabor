/**
 * The page `feedbackhowl` against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the four buttons and what they make of the loop; the sliders and the pattern; the slow howl and the edge; a check
 * case's "Set it up"; the switch without Web Audio; the preview.
 *
 * Read for a reader who asked for reduced motion: the page waits at the rustle.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FeedbackhowlPage, FeedbackhowlPreview } from "./feedbackhowl-page";

const X = E.feedbackhowl;
const P = X.play;
const S = P.status;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const loop = () => screen.findByRole("img", { name: X.view_howl });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const says = (line: string) => expect(status()).toHaveTextContent(line);
const NEAR = fill(S.howls, { tone: "2,746", change: "5.91", turns: "11", time: "16 ms" });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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
  vi.restoreAllMocks();
});

describe("the microphone that howls", () => {
  it("draws the loop and its gain, explains every equation, and howls", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    const drawing = await loop();
    expect(screen.getByRole("img", { name: X.view_loop })).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(NEAR);
    expect(drawing).toHaveTextContent(X.scene.bars);
  });

  it("falls silent a step back and turned away, and howls again too near", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    await loop();
    press(P.pictures.step_back);
    says(fill(S.fades, { tone: "2,574", change: "6.03", time: "58 ms" }));
    expect(sliderText(P.sliders.distance_m)).toMatch(/^2\.00\b/);
    press(P.pictures.turned);
    says(fill(S.fades, { tone: "2,746", change: "6.13", time: "14 ms" }));
    press(P.pictures.near);
    says(NEAR);
  });

  it("howls on when a microphone that hears all round is turned away", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    await loop();
    press(P.pictures.turned);
    choose(P.patterns.omni);
    says(NEAR);
  });

  it("tells a slow howl's time", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    await loop();
    press(P.pictures.edge);
    says(fill(S.howls_slowly, { tone: "2,451", change: "0.17", turns: "352", time: "1.0 s" }));
  });

  it("follows the amplifier's slider", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    await loop();
    setSlider(P.sliders.gain_db, -7);
    says(fill(S.fades, { tone: "2,746", change: "1.09", time: "80 ms" }));
  });

  it("sets up the example that dies away", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    await loop();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => says(fill(S.fades, { tone: "2,000", change: "3.00", time: "300 ms" })));
  });

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<FeedbackhowlPage />);
    await loop();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the loop, no controls", async () => {
    renderWithProviders(<FeedbackhowlPreview paused />);
    expect(await loop()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
