/**
 * The joint that jerks, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the shafts and the
 * two charts, every equation explained; the status line even, nearly even and varying; the four starts' buttons; the sliders; a check case
 * by "Set it up"; the preview.
 *
 * The page is read as a reader who asked for reduced motion has it, with the shafts at rest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CardanjointPage, CardanjointPreview } from "./cardanjoint-page";

const X = E.cardanjoint;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_shafts });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (...lines: string[]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(lines.join(" ")));
const MIDDLE = fill(P.status.middle_varies, { low: "766", high: "1,305" });
const EVEN = fill(P.status.last_even, { rpm: "1,000" });
const varies = (low: string, high: string, like: string) => fill(P.status.last_varies, { low, high, like });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the joint that jerks", () => {
  it("draws the shafts and the charts, every equation explained, and says the output is even", async () => {
    renderWithProviders(<CardanjointPage />);
    const view = plain((await scene()).textContent);
    for (const name of [X.shafts.drive, X.shafts.middle, X.shafts.last, "1,000 1/min", "950 1/min"])
      expect(view).toContain(name);
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_lead })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(MIDDLE, EVEN);
  });

  it("straightens a joint, twists the forks and bends unequally by the buttons", async () => {
    renderWithProviders(<CardanjointPage />);
    await scene();
    press(P.starts.single);
    says(MIDDLE, varies("766", "1,305", "40.0"));
    press(P.starts.crossed);
    says(MIDDLE, varies("587", "1,704", "54.1"));
    press(P.starts.unequal);
    says(MIDDLE, varies("885", "1,131", "27.8"));
    press(P.starts.pair);
    says(MIDDLE, EVEN);
  });

  it("follows the sliders, and says nearly where only the rounding is even", async () => {
    renderWithProviders(<CardanjointPage />);
    await scene();
    press(P.starts.single);
    setSlider(P.rpm, 100);
    setSlider(P.first_deg, 1);
    says(fill(P.status.middle_nearly, { rpm: "100" }), fill(P.status.last_nearly, { rpm: "100" }));
    setSlider(P.first_deg, 0);
    says(fill(P.status.middle_even, { rpm: "100" }), fill(P.status.last_even, { rpm: "100" }));
    // A button keeps the reader's speed.
    press(P.starts.pair);
    expect(sliderText(P.rpm)).toMatch(/^100\b/);
  });

  it("sets up two joints of 45 degrees against each other", async () => {
    renderWithProviders(<CardanjointPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(fill(P.status.middle_varies, { low: "707", high: "1,414" }), varies("500", "2,000", "60.0"));
  });

  it("previews the shafts, no controls", async () => {
    renderWithProviders(<CardanjointPreview paused />);
    expect((await scene()).textContent).toContain(X.shafts.last);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
