/**
 * The page of the wedge that splits against the engine's defaults (`src/test/experiments.ts`): the log, the chart and the trick's drawing, every
 * equation explained; the slender wedge and the maul under their push; let go, stuck and squeezed out; no friction; the check cases' "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a blow and the letting go are over at once, so that no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WedgePage, WedgePreview } from "./wedge-page";

const X = E.wedge;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const log = () => screen.findByRole("img", { name: X.view_log });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const THIN = { push: "4.0", side: "3.6", smooth: "15.2" };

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

describe("the wedge that splits", () => {
  it("draws the log, the chart and the trick, every equation explained, the slender wedge under its push", async () => {
    renderWithProviders(<WedgePage />);
    expect(await log()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_work })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.pushed, THIN);
    expect(screen.getByTestId("pushes")).toBeInTheDocument();
  });

  it("stays stuck once let go, the maul five times more loosely, until the next blow", async () => {
    renderWithProviders(<WedgePage />);
    await log();
    press(X.play.let_go);
    await says(S.holds, { angle: "15.0", stick: "43.6", pull: "1,817" });
    expect(screen.queryByTestId("pushes")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.let_go })).toBeDisabled();
    press(X.play.maul);
    await says(S.pushed, { push: "4.0", side: "2.4", smooth: "6.3" });
    press(X.play.let_go);
    await says(S.holds, { angle: "35.0", stick: "43.6", pull: "368" });
    press(X.play.strike);
    await says(S.pushed, { push: "4.0", side: "2.4", smooth: "6.3" });
  });

  it("is squeezed out where friction is too small, and loses nothing without any", async () => {
    renderWithProviders(<WedgePage />);
    await log();
    press(X.play.maul);
    setSlider(X.play.friction, "0.3");
    press(X.play.let_go);
    await says(S.out, { angle: "35.0", stick: "33.4", pull: "82" });
    expect(screen.getByText(X.play.tiles.pull_none)).toBeInTheDocument();
    setSlider(X.play.friction, "0");
    await says(S.pushed_smooth, { push: "4.0", side: "6.3" });
  });

  it("never says that a stuck wedge takes nothing to pull out", async () => {
    renderWithProviders(<WedgePage />);
    await log();
    setSlider(X.play.push, "0.5");
    setSlider(X.play.angle, "53");
    setSlider(X.play.friction, "0.5");
    press(X.play.let_go);
    await says(S.holds, { angle: "53.0", stick: "53.1", pull: S.little });
    setSlider(X.play.angle, "55");
    setSlider(X.play.friction, "0.52");
    press(X.play.let_go);
    await says(S.out, { angle: "55.000", stick: "54.949", pull: S.little });
  });

  it("sets up the check of the work with the maul", async () => {
    renderWithProviders(<WedgePage />);
    await log();
    await setUp(5);
    await says(S.pushed, { push: "4.0", side: "2.4", smooth: "6.3" });
    expect(sliderText(X.play.angle)).toMatch(/^35/);
  });

  it("previews the wedge, no controls", async () => {
    renderWithProviders(<WedgePreview paused />);
    expect(await log()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
