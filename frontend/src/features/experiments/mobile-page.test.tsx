/**
 * The mobile's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * mobile and the chart, every equation explained, level at first; a gram more, the threads shifted after it by hand
 * and by the button; a puzzle solved in whole grams; the check cases' "Set it up"; and the preview.
 *
 * The words and the numbers do not wait for the drawing on its way: they stand at once.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MobilePage, MobilePreview } from "./mobile-page";
import { useTried } from "./tried";

const M = E.mobile;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: M.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** One of the page's status lines is this one. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const thread = (rod: string) => fill(P.thread, { rod });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the mobile", () => {
  it("draws the mobile and the chart, every equation explained, level at first", async () => {
    renderWithProviders(<MobilePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_answers })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.level, { total: "12" }));
  });

  it("tilts three rods under one gram more, and hangs level again with the threads shifted", async () => {
    renderWithProviders(<MobilePage />);
    await scene();
    press(fill(P.more, { leaf: "E" }));
    await says(fill(S.tilted, { done: "1", rod: "4", tilt: "16.7" }));
    setSlider(thread("4"), "4.8");
    await says(fill(S.tilted, { done: "2", rod: "1", tilt: "14.4" }));
    press(P.balance);
    await says(fill(S.level, { total: "13" }));
    pick("1");
    expect(sliderText(thread("1"))).toMatch(/^21\.5\b/);
  });

  it("sets a puzzle, solved in whole grams, and forgets it when a thread is shifted", async () => {
    renderWithProviders(<MobilePage />);
    await scene();
    press(P.puzzle);
    await waitFor(() => expect(sliderText(thread("4"))).toMatch(/^2\b/));
    for (const [leaf, grams] of [
      ["A", "4"],
      ["B", "2"],
      ["C", "3"],
      ["D", "5"],
      ["E", "1"],
    ]) {
      pick(leaf);
      setSlider(fill(P.leaf, { leaf }), grams);
    }
    await says(fill(S.solved, { n: "1", of: "3" }));
    setSlider(thread("4"), "2.1");
    await says(fill(S.tilted, { done: "3", rod: "4", tilt: "1.0" }));
  });

  it("sets up the check case of the lowest position, and starts over", async () => {
    renderWithProviders(<MobilePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.tilted, { done: "2", rod: "3", tilt: "41.6" }));
    expect(screen.getByText(P.down_left)).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: /restart|start over/i })));
    await says(fill(S.level, { total: "12" }));
  });

  it("previews the mobile, no controls", async () => {
    renderWithProviders(<MobilePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
