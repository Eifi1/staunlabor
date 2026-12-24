/**
 * Caesar's last breath's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the ladder,
 * every equation explained; the first breaths of the page's row, one molecule,
 * two, one, none; a hundred at once; Jeans' one molecule in a breath of 0.4 L;
 * a drop in Lake Constance and in the sea; the check cases' "Set it up"; and
 * the preview.
 *
 * The breaths are taken for a reader who asked for reduced motion, for whom
 * one arrives at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BreathPage, BreathPreview } from "./breath-page";

const B = E.breath;
const says = (line: string, n = "") => line.replace("{{n}}", n);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (group: string, name: string) =>
  act(() => fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: B.view_scene });
/** The play's line under the controls: what the last portion held. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.match(/^(By this sum|The draw)/))?.textContent;
const reads = (line: string) => waitFor(() => expect(status()).toBe(line));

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

describe("Caesar's last breath", () => {
  it("draws the scene, the chart and the ladder, every equation explained, no breath taken at first", async () => {
    renderWithProviders(<BreathPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_ladder })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(says(B.play.status.air.ask, "1.47"));
  });

  it("takes breath after breath: one molecule, two, one, none, and begins anew", async () => {
    renderWithProviders(<BreathPage />);
    await scene();
    press(B.play.take_air);
    await reads(B.play.status.air.one);
    press(B.play.take_air);
    await reads(says(B.play.status.air.many, "2"));
    press(B.play.take_air);
    await reads(B.play.status.air.one);
    press(B.play.take_air);
    await reads(B.play.status.air.none);
    press("Start again");
    await reads(says(B.play.status.air.ask, "1.47"));
  });

  it("takes a hundred at once, up to three thousand", async () => {
    renderWithProviders(<BreathPage />);
    await scene();
    for (let k = 0; k < 30; k += 1) press(B.play.hundred_air);
    expect(screen.getByRole("button", { name: B.play.hundred_air })).toBeDisabled();
    expect(screen.getByRole("button", { name: B.play.take_air })).toBeDisabled();
    expect(screen.getByText("3,000")).toBeInTheDocument();
  });

  it("gives Jeans' one molecule for his breath of 0.4 L", async () => {
    renderWithProviders(<BreathPage />);
    await scene();
    setSlider(B.play.caesars, "0.4");
    setSlider(B.play.yours, "0.4");
    await reads(says(B.play.status.air.ask, "0.94"));
  });

  it("finds a drop in every drop of Lake Constance, and a glass in the sea a thousandfold", async () => {
    renderWithProviders(<BreathPage />);
    await scene();
    pick(B.play.into, B.play.wholes.lake);
    await reads(says(B.play.status.water.ask, "2.78·10¹⁰"));
    pick(B.play.pour, B.play.drop);
    pick(B.play.scoop, B.play.drop);
    await reads(says(B.play.status.water.ask, "1,738"));
    pick(B.play.into, B.play.wholes.sea);
    await reads(says(B.play.status.water.ask, "6.25·10⁻⁵"));
    press(B.play.take_water);
    await reads(B.play.status.water.none);
    pick(B.play.pour, B.play.glass);
    pick(B.play.scoop, B.play.glass);
    await reads(says(B.play.status.water.ask, "1,000"));
    pick(B.play.into, B.play.wholes.atmosphere);
    await reads(says(B.play.status.air.ask, "1.47"));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BreathPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    const lines = [
      says(B.play.status.air.ask, "0.94"),
      says(B.play.status.air.ask, "5.87"),
      says(B.play.status.air.ask, "1.47"),
      says(B.play.status.air.ask, "1.00"),
      says(B.play.status.water.ask, "1,738"),
      says(B.play.status.water.ask, "1,000"),
    ];
    for (const [k, line] of lines.entries()) {
      act(() => fireEvent.click(buttons[k]));
      await reads(line);
    }
  });

  it("previews the breaths, no controls", async () => {
    renderWithProviders(<BreathPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
