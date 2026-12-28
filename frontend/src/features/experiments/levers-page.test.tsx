/**
 * The three kinds of lever, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawing and
 * the trick's chart, every equation explained; the status of each tool, of hand and load at one place and past one another; the swap; a
 * check's "Set it up"; the restart; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeversPage, LeversPreview } from "./levers-page";

const X = E.levers;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (...lines: [string, Record<string, string>?][]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(lines.map(([line, values]) => fill(line, values ?? {})).join(" ")),
  );
/** The page's start, and the tweezers. */
const NUTCRACKER = [
  [S.second],
  [S.more, { load: "280.0", hand: "70.0", way: "2.0", hand_way: "8.0" }],
  [S.cracks, { nut: "274.0" }],
] as [string, Record<string, string>?][];
const TWEEZERS = [
  [S.third],
  [S.less, { load: "28.0", hand: "70.0", way: "20.0", hand_way: "8.0" }],
  [S.holds, { need: "684.9" }],
] as [string, Record<string, string>?][];

beforeEach(() => {
  mockExperiments();
});

describe("the three kinds of lever", () => {
  it("draws the nutcracker and the chart, every equation explained", async () => {
    renderWithProviders(<LeversPage />);
    expect(plain((await scene()).textContent)).toContain(`${X.scene.load} 280.0 N, 2.0 mm`);
    expect(screen.getByRole("img", { name: X.view_chart })).toHaveTextContent(X.chart.third);
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(...NUTCRACKER);
  });

  it("says of each tool what lies in the middle, and what a walnut would ask", async () => {
    renderWithProviders(<LeversPage />);
    await scene();
    pick(P.tools.tweezers);
    says(...TWEEZERS);
    pick(P.tools.scissors);
    says(
      [S.first],
      [S.more, { load: "140.0", hand: "70.0", way: "4.0", hand_way: "8.0" }],
      [S.holds, { need: "137.0" }],
    );
  });

  it("makes tweezers of the nutcracker once the load is past the hand", async () => {
    renderWithProviders(<LeversPage />);
    await scene();
    setSlider(P.load_cm, 14);
    says([S.none], [S.same], [S.holds, { need: "274.0" }]);
    expect(screen.getByRole("radio", { name: P.tools.nutcracker })).toBeChecked();
    setSlider(P.load_cm, 16);
    says(
      [S.third],
      [S.less, { load: "61.3", hand: "70.0", way: "9.1", hand_way: "8.0" }],
      [S.holds, { need: "313.1" }],
    );
    expect(screen.getByRole("radio", { name: P.tools.tweezers })).toBeChecked();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says(...NUTCRACKER);
  });

  it("swaps hand and load, unless the hand would come too near the joint", async () => {
    renderWithProviders(<LeversPage />);
    await scene();
    press(P.swap);
    expect(sliderText(P.hand_cm)).toMatch(/^3\.5/);
    expect(sliderText(P.load_cm)).toMatch(/^14\.0/);
    says(
      [S.third],
      [S.less, { load: "17.5", hand: "70.0", way: "32.0", hand_way: "8.0" }],
      // 1095.84 N, rounded up; the formatter groups the thousands.
      [S.holds, { need: formatNumber(1095.9, 1, "en") }],
    );
    press(P.swap);
    says(...NUTCRACKER);
    setSlider(P.load_cm, 2);
    expect(screen.getByRole("button", { name: P.swap })).toBeDisabled();
  });

  it("closes the tool without changing what it says, and opens it for a check's lever", async () => {
    renderWithProviders(<LeversPage />);
    await scene();
    setSlider(P.squeezed, 100);
    expect(sliderText(P.squeezed)).toMatch(/^100/);
    says(...NUTCRACKER);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.squeezed)).toMatch(/^0/);
    says(
      [S.second],
      [S.more, { load: "613.9", hand: "80.1", way: "1.0", hand_way: "8.0" }],
      [S.cracks, { nut: "274.0" }],
    );
    act(() => fireEvent.click(buttons[5]));
    says(...TWEEZERS);
  });

  it("previews the tool, no controls", async () => {
    renderWithProviders(<LeversPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
