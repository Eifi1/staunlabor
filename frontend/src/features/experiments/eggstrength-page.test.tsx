/**
 * Standing on eggs, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawing and the
 * trick's chart, every equation explained; the status with enough eggs and with too few, for one egg pressed from outside and from inside,
 * whole, cracked and broken; the buttons to the limit; a check's "Set it up"; the restart; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EggstrengthPage, EggstrengthPreview } from "./eggstrength-page";

const X = E.eggstrength;
const P = X.play;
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

beforeEach(() => {
  mockExperiments();
});

describe("standing on eggs", () => {
  it("draws the shell and the chart, every equation explained, 24 eggs holding", async () => {
    renderWithProviders(<EggstrengthPage />);
    expect(plain((await scene()).textContent)).toContain(`${X.scene.force} 30.6 N`);
    expect(screen.getByRole("img", { name: X.view_chart })).toHaveTextContent(X.chart.peck);
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says([P.status.stand, { eggs: "24", force: "30.6", limit: "63.7" }], [P.status.cracked]);
  });

  it("breaks the eggs when there are too few, and finds the fewest that hold", async () => {
    renderWithProviders(<EggstrengthPage />);
    await scene();
    setSlider(P.eggs, 10);
    says([P.status.stand_broken, { eggs: "10", force: "73.5", limit: "63.7", fewest: "12" }]);
    press(P.to_fewest);
    expect(sliderText(P.eggs)).toMatch(/^12/);
    says([P.status.stand, { eggs: "12", force: "61.3", limit: "63.7" }], [P.status.cracked]);
  });

  it("holds 30 N from outside and breaks at two from inside", async () => {
    renderWithProviders(<EggstrengthPage />);
    await scene();
    pick(P.ways.press);
    says([P.status.press, { force: "30.0", limit: "63.7" }], [P.status.cracked]);
    setSlider(P.force_n, 0);
    says([P.status.none]);
    press(P.to_break);
    says([P.status.press_broken, { force: "63.7", limit: "63.7" }]);
    pick(P.ways.peck);
    says([P.status.peck, { force: "1.00", limit: "2.31" }]);
    press(P.to_break);
    says([P.status.peck_broken, { force: "2.31", limit: "2.31" }]);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says([P.status.stand, { eggs: "24", force: "30.6", limit: "63.7" }], [P.status.cracked]);
  });

  it("sets up the eggs of the test, from inside and from outside", async () => {
    renderWithProviders(<EggstrengthPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says([P.status.peck_broken, { force: "2.60", limit: "2.31" }]);
    act(() => fireEvent.click(buttons[1]));
    says([P.status.press, { force: "49.0", limit: "63.7" }], [P.status.cracked]);
  });

  it("previews the shell, no controls", async () => {
    renderWithProviders(<EggstrengthPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
