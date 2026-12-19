/**
 * Two blocks counting π's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the speeds' circle and the
 * trick's chart, every equation explained, the heavy block coming at 0.5 m/s;
 * 314 hits at 10⁴ times the mass; a loss bringing 37 hits and, below the
 * threshold, hits without end; the check cases' "Set it up"; the table of exact
 * and double counts; and the preview.
 *
 * The twin waits for a reader who asked for reduced motion, so no frame runs;
 * for that reader a change goes straight to the end of the run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlocksPage, BlocksPreview } from "./blocks-page";

const B = E.blocks;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders. */
const status = () =>
  screen.getAllByRole("status").find((element) => / hits|m\/s\./.test(element.textContent ?? ""))?.textContent;
const scene = () => screen.findByRole("img", { name: B.view_scene });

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

describe("two blocks counting π", () => {
  it("draws the blocks, the circle and the trick, every equation explained, the heavy block coming", async () => {
    renderWithProviders(<BlocksPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_circle })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(B.play.status.coming, { v: "0.50" }));
    expect(screen.getByText(B.model.count_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.model.loss_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(B.trick.dot, { hits: "31" }))).toBeInTheDocument();
    // The doubles one short at 10³⁰, the exact count beside them.
    expect(screen.getByText("3141592653589792 ✗")).toBeInTheDocument();
    expect(screen.getByText("3141592653589793")).toBeInTheDocument();
  });

  it("counts 314 hits at ten thousand times the mass", async () => {
    renderWithProviders(<BlocksPage />);
    await scene();
    setSlider(B.play.ratio, "0.4");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.apart, { n: "314", v: "0.500", u: "0.085" })));
  });

  it("brings more hits with a loss, and below the threshold hits without end", async () => {
    renderWithProviders(<BlocksPage />);
    await scene();
    setSlider(B.play.restitution, "0.9");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.apart, { n: "37", v: "0.071", u: "0.063" })));
    setSlider(B.play.restitution, "0.8");
    await waitFor(() => expect(status()).toBe(fill(B.play.status.pinched, { n: "111", t: "2.07" })));
    expect(screen.getByText(B.play.endless)).toBeInTheDocument();
  });

  it("sets up the equal blocks' and the lossy case", async () => {
    renderWithProviders(<BlocksPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(B.play.status.apart_rest, { n: "3", v: "0.500" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(B.play.status.apart, { n: "37", v: "0.071", u: "0.063" })));
  });

  it("previews the blocks pushed, no controls", async () => {
    renderWithProviders(<BlocksPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
