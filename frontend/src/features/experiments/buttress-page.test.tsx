/**
 * The arm that holds the cathedral, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawing and the trick's chart, every equation explained; the status of a pier that cracks, topples, stays whole and slides, and of the
 * wall alone; the button to just enough stone; a check's "Set it up"; the restart; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ButtressPage, ButtressPreview } from "./buttress-page";

const X = E.buttress;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

beforeEach(() => {
  mockExperiments();
});

describe("the arm that holds the cathedral", () => {
  it("draws the church and the chart, every equation explained, the pier cracked and standing", async () => {
    renderWithProviders(<ButtressPage />);
    const drawn = plain((await scene()).textContent);
    expect(drawn).toContain(`${X.scene.push} 340 kN`);
    expect(drawn).toContain(`${X.scene.bears} 406 kN`);
    expect(plain(screen.getByRole("img", { name: X.view_chart }).textContent)).toContain("66 kN");
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.arm_cracked, { height: "7.89", bearing: "1.88", depth: "5.00" });
  });

  it("topples without the pinnacle, stays whole when deep, and slides when low and pushed hard", async () => {
    renderWithProviders(<ButtressPage />);
    await scene();
    setSlider(P.thrust_kn, 400);
    says(P.status.arm_cracked, { height: "8.99", bearing: "0.18", depth: "5.00" });
    setSlider(P.pinnacle_kn, 0);
    says(P.status.arm_topples, { leaves: "0.76" });
    setSlider(P.foot_m, 8);
    setSlider(P.thrust_kn, 800);
    setSlider(P.depth_m, 7);
    says(P.status.arm_slides);
    setSlider(P.thrust_kn, 250);
    setSlider(P.depth_m, 8);
    says(P.status.arm_whole, { edge: "3.75" });
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says(P.status.arm_cracked, { height: "7.89", bearing: "1.88", depth: "5.00" });
  });

  it("lets the wall alone topple until it is thick enough", async () => {
    renderWithProviders(<ButtressPage />);
    await scene();
    pick(P.ways.wall);
    says(P.status.wall_topples, { leaves: "17.58" });
    expect(screen.queryByRole("slider", { name: P.pinnacle_kn })).not.toBeInTheDocument();
    press(P.enough);
    expect(sliderText(P.wall_m)).toMatch(/^2\.5/);
    expect(plain((await scene()).textContent)).toContain(`${X.scene.push} 340 kN`);
    pick(P.ways.arm);
    press(P.enough);
    expect(sliderText(P.depth_m)).toMatch(/^4\.6/);
  });

  it("cannot make a pier deep enough where 8 m do not do", async () => {
    renderWithProviders(<ButtressPage />);
    await scene();
    setSlider(P.foot_m, 25);
    setSlider(P.thrust_kn, 800);
    expect(screen.getByRole("button", { name: P.enough })).toBeDisabled();
  });

  it("sets up the page's pier from a check; the church in Goa has no button", async () => {
    renderWithProviders(<ButtressPage />);
    await scene();
    pick(P.ways.wall);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.arm_cracked, { height: "7.89", bearing: "1.88", depth: "5.00" });
  });

  it("previews the church, no controls", async () => {
    renderWithProviders(<ButtressPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
