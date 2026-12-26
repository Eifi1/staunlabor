/**
 * The page of the rider on the wall against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the start's rider holding on; too slow, only just and the record at a press; more
 * than a head bears; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom nothing moves until he starts it, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WallriderPage, WallriderPreview } from "./wallrider-page";

const X = E.wallrider;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const barrel = () => screen.findByRole("img", { name: X.view_barrel });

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

describe("the rider on the wall", () => {
  it("draws the wall, the rider, the chart and the three walls, every equation explained, the start's rider up", async () => {
    renderWithProviders(<WallriderPage />);
    await barrel();
    expect(screen.getByRole("img", { name: X.view_wall })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.holds, { push: "2.2", lean: "24.0" }))).toBeInTheDocument();
  });

  it("lets a rider who is too slow slide, and says from which speed he would stay up", async () => {
    renderWithProviders(<WallriderPage />);
    await barrel();
    type(P.speed, "km/h", "25");
    const slides = { down: "1.2", way: "2.5", least: "31.8" };
    expect(await screen.findByText(fill(P.status.slides, slides))).toBeInTheDocument();
  });

  it("only just holds him at a press, and lets him go a tenth of a km/h slower", async () => {
    renderWithProviders(<WallriderPage />);
    await barrel();
    press(P.just);
    expect(
      await screen.findByText(fill(P.status.just, { least: "31.8", lean: "34.9", limit: "35.0" })),
    ).toBeInTheDocument();
    type(P.speed, "km/h", "31.7");
    expect(await screen.findByText(new RegExp(P.status.slides.split(":")[0]))).toBeInTheDocument();
  });

  it("rides the record of 2016 with a push of 6.4 g", async () => {
    renderWithProviders(<WallriderPage />);
    await barrel();
    press(P.record);
    expect(await screen.findByText(fill(P.status.holds, { push: "6.4", lean: "8.8" }))).toBeInTheDocument();
  });

  it("says when more weighs on him than a head bears", async () => {
    renderWithProviders(<WallriderPage />);
    await barrel();
    type(P.speed, "km/h", "80");
    expect(await screen.findByText(fill(P.status.faint, { felt: "8.9", faint: "7" }))).toBeInTheDocument();
  });

  it("sets a check case up: all the mass at the wall", async () => {
    renderWithProviders(<WallriderPage />);
    await barrel();
    type(P.speed, "km/h", "25");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(fill(P.status.holds, { push: "2.5", lean: "21.7" }))).toBeInTheDocument();
  });

  it("previews the lap, no controls", async () => {
    renderWithProviders(<WallriderPreview paused />);
    expect(await barrel()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
