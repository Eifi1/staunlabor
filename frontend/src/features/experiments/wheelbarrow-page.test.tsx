/**
 * The wheelbarrow, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawing and the
 * trick's chart, every equation explained; the status on level ground, over the axle, pushing and pulling at the kerb, and where the
 * hands must hold the handles down; the button to the best place; a check's "Set it up"; the restart; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WheelbarrowPage, WheelbarrowPreview } from "./wheelbarrow-page";

const X = E.wheelbarrow;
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

describe("the wheelbarrow", () => {
  it("draws the barrow and the chart, every equation explained, the hands lifting a third", async () => {
    renderWithProviders(<WheelbarrowPage />);
    expect(plain((await scene()).textContent)).toContain(`${X.scene.hands} 188 N`);
    expect(screen.getByRole("img", { name: X.view_chart })).toHaveTextContent(X.chart.pull);
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says([P.status.level, { hand: "188", share: "32" }]);
    expect(screen.getByRole("slider", { name: P.kerb_m })).toBeDisabled();
  });

  it("gets lighter as the load nears the wheel, and asks nothing with it over the axle", async () => {
    renderWithProviders(<WheelbarrowPage />);
    await scene();
    setSlider(P.load_m, 10);
    says([P.status.level, { hand: "47", share: "8" }]);
    press(P.to_best);
    expect(sliderText(P.load_m)).toMatch(/^0/);
    says([P.status.none]);
  });

  it("is pulled over the kerb with less than it is pushed", async () => {
    renderWithProviders(<WheelbarrowPage />);
    await scene();
    pick(P.ways.push);
    says([P.status.push, { hand: "493", share: "84", kerb: "5.0" }]);
    expect(screen.getByRole("slider", { name: P.kerb_m })).toBeEnabled();
    setSlider(P.load_m, 10);
    says([P.status.push, { hand: "685", share: "116", kerb: "5.0" }], [P.status.down, { down: "166" }]);
    pick(P.ways.pull);
    says([P.status.pull, { hand: "408", share: "69", kerb: "5.0" }]);
    press(P.to_best);
    expect(sliderText(P.load_m)).toMatch(/^34\.8/);
    says([P.status.pull, { hand: "389", share: "66", kerb: "5.0" }]);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says([P.status.level, { hand: "188", share: "32" }]);
  });

  it("sets up the textbook's barrow and the wheel at the step", async () => {
    renderWithProviders(<WheelbarrowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says([P.status.level, { hand: "32", share: "7" }]);
    act(() => fireEvent.click(buttons[3]));
    says([P.status.push, { hand: "519", share: "88", kerb: "5.0" }]);
  });

  it("previews the barrow, no controls", async () => {
    renderWithProviders(<WheelbarrowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
