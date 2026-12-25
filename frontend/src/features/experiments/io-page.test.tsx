/**
 * The kneaded moon's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; Io as it is; a circle without heat; Europa's distance, where the Earth gives off
 * more; the neighbours taken away; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so Io stands still until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IoPage, IoPreview } from "./io-page";

const X = E.io;
const P = X.play;
/** The line with its values, its hard spaces as the soft ones the page's text is compared by. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the moon that Jupiter kneads", () => {
  it("draws the orbit and both charts, every equation explained, and tells Io's heat beside the Earth's", async () => {
    renderWithProviders(<IoPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_heat })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_lap })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.more, { tw: "68", times: "18" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.distance, { km: "420,100" }))).toBeInTheDocument();
  });

  it("makes no heat on a circle", async () => {
    renderWithProviders(<IoPage />);
    await scene();
    setSlider(P.eccentricity, "0");
    expect(await screen.findByText(P.status.circle)).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.distance, { km: "421,800" }))).toBeInTheDocument();
  });

  it("gives off half the Earth's heat at Europa's distance, and next to none far out on a rounder orbit", async () => {
    renderWithProviders(<IoPage />);
    await scene();
    setSlider(P.distance, "671100");
    expect(await screen.findByText(fill(P.status.less, { percent: "54" }))).toBeInTheDocument();
    setSlider(P.distance, "1100000");
    setSlider(P.eccentricity, "0.01");
    expect(await screen.findByText(P.status.least)).toBeInTheDocument();
  });

  it("counts the years once the neighbours are taken away, and has them back at once", async () => {
    renderWithProviders(<IoPage />);
    await scene();
    pick(P.gone);
    expect(await screen.findByText(/^Without neighbours the orbit grows round/)).toBeInTheDocument();
    pick(P.held);
    expect(await screen.findByText(fill(P.status.more, { tw: "68", times: "18" }))).toBeInTheDocument();
  });

  it("sets a check case up: the orbit one fading time after its neighbours left", async () => {
    renderWithProviders(<IoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    const gone = fill(P.status.gone, { years: "210,000", ellipse: "37", heat: "14" });
    expect(await screen.findByText(gone)).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.years, { years: "210,000" }))).toBeInTheDocument();
  });

  it("previews Io on its ellipse, no controls", async () => {
    renderWithProviders(<IoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
