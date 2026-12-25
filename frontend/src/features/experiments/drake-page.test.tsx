/**
 * The page of how many are calling out there against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; Green Bank's 20 and
 * 50 million; one guess that takes N below one; draws by the thousand against what is expected, up
 * to the last one; the slider that makes life's rate known; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom no draw is made until a button asks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DrakePage, DrakePreview } from "./drake-page";

const X = E.drake;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const product = () => screen.findByRole("img", { name: X.view_product });
/** Types a value into a slider's number field. */
const type = (name: string, value: string) => {
  const field = screen.getByRole("textbox", { name });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
/** The line that counts the draws, found by its beginning and its end: the draws between are the generator's. */
const drawn = (draws: string, exact: string) => {
  const [head] = fill(P.status.drawn, { draws }).split("{{below}}");
  const tail = fill(P.status.drawn, { exact }).split("{{share}}")[1];
  return screen.getByText((text) => text.startsWith(head) && text.endsWith(tail));
};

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
});

describe("how many are calling out there", () => {
  it("draws the product and the spans, every equation explained, twenty at the start", async () => {
    renderWithProviders(<DrakePage />);
    expect(await product()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_spans })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(fill(P.status.guess, { n: "20" }))).toBeInTheDocument();
  });

  it("multiplies the guesses: fifty million at the highest, below one with life on one planet in a hundred million", async () => {
    renderWithProviders(<DrakePage />);
    await product();
    press(P.bank_high);
    await waitFor(() => expect(screen.getByText(fill(P.status.guess, { n: "50,000,000" }))).toBeInTheDocument());
    press(P.bank_low);
    type(P.life, "100000000");
    await waitFor(() => expect(screen.getByText(fill(P.status.under, { n: "2.0 · 10⁻⁷" }))).toBeInTheDocument());
  });

  it("draws by the thousand, stops at ten thousand and begins again", async () => {
    renderWithProviders(<DrakePage />);
    await product();
    pick(P.mode_draw);
    expect(await screen.findByRole("img", { name: X.view_draws })).toBeInTheDocument();
    expect(screen.getByText(P.status.none)).toBeInTheDocument();
    press(P.one_more);
    await waitFor(() => expect(drawn("1", "52")).toBeInTheDocument());
    for (let i = 0; i < 10; i++) press(P.many);
    await waitFor(() => expect(drawn("10,000", "52")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: P.many })).toBeDisabled();
    press(PLAY.restart);
    await waitFor(() => expect(screen.getByRole("button", { name: P.many })).toBeEnabled());
  });

  it("expects 12 % below one once life's rate is known", async () => {
    renderWithProviders(<DrakePage />);
    await product();
    pick(P.mode_draw);
    press(P.many);
    type(P.spread, "0");
    await waitFor(() => expect(drawn("1,000", "12")).toBeInTheDocument());
  });

  it("sets up the check cases: the highest guesses, and a thousand draws", async () => {
    renderWithProviders(<DrakePage />);
    await product();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByText(fill(P.status.guess, { n: "50,000,000" }))).toBeInTheDocument());
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(drawn("1,000", "12")).toBeInTheDocument());
  });

  it("previews the draws, no controls", async () => {
    renderWithProviders(<DrakePreview paused />);
    expect(await screen.findByRole("img", { name: X.view_draws })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
