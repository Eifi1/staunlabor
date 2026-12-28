/**
 * The boat that is fastest while nobody pulls, the page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the boat, the two charts, every equation explained; the status line for a boat that is fastest between
 * the strokes and for one that is so in the drive; the three starts' buttons; a check case by "Set it up"; the run; the preview.
 *
 * The page is read as a reader who asked for reduced motion has it, with the boat at rest as the blades go in.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RowingboatPage, RowingboatPreview } from "./rowingboat-page";

const X = E.rowingboat;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

describe("the boat that is fastest while nobody pulls", () => {
  it("draws the boat, the stroke and the trick, every equation explained, and says when it is fastest", async () => {
    renderWithProviders(<RowingboatPage />);
    const view = await scene();
    expect(view).toHaveTextContent(X.scene.pull);
    expect(screen.getByRole("img", { name: X.view_stroke })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_still })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.glide, { fast: "5.1", when: "0.47", slow: "3.1", since: "0.31" });
  });

  it("is fastest in the drive with a rower who sits still, and surges less if it is heavy", async () => {
    renderWithProviders(<RowingboatPage />);
    await scene();
    press(P.starts.still);
    expect(sliderText(P.travel_m)).toMatch(/^0\b/);
    says(P.status.drive, { fast: "4.6", when: "0.07", slow: "4.0", since: "0.05" });
    press(P.starts.heavy);
    says(P.status.glide, { fast: "4.7", when: "0.48", slow: "3.6", since: "0.31" });
    press(P.starts.slides);
    says(P.status.glide, { fast: "5.1", when: "0.47", slow: "3.1", since: "0.31" });
  });

  it("follows the sliders", async () => {
    renderWithProviders(<RowingboatPage />);
    await scene();
    setSlider(P.rate, 20);
    says(P.status.drive, { fast: "4.9", when: "0.05", slow: "3.5", since: "0.39" });
  });

  it("sets up the measured races", async () => {
    renderWithProviders(<RowingboatPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(P.status.glide, { fast: "5.1", when: "0.47", slow: "3.1", since: "0.31" });
  });

  it("previews the boat between two strokes, no controls", async () => {
    renderWithProviders(<RowingboatPreview paused />);
    expect(await scene()).toHaveTextContent(X.scene.glide);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
