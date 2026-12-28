/**
 * The plate on a stick's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the scene, the
 * axis and the trick's chart, every equation explained; a slow plate that slides off after 4.0 s, and one spun again in time; the
 * status of a plate that was set down too tilted, hangs, lies on its middle, rubs on nothing or turns too slowly; a check's "Set it up"; the preview.
 *
 * Only the animation frames are faked, so the plate's clock moves only as far as a test advances it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpinningplatePage, SpinningplatePreview } from "./spinningplate-page";

const X = E.spinningplate;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const frames = async (ms: number) => {
  for (let left = ms; left > 0; left -= 500) {
    await act(async () => {
      vi.advanceTimersByTime(Math.min(500, left));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the plate on the stick", () => {
  it("draws the plate, its axis and the chart, every equation explained, and waits to be spun", async () => {
    renderWithProviders(<SpinningplatePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_axis })).toHaveTextContent("27°");
    expect(screen.getByRole("img", { name: X.view_chart })).toHaveTextContent("1.24");
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await frames(1_000);
    says(P.status.enough, { turns: "3.00", needed: "0.84", left: "16.6" });
  });

  it("slides off after 4.0 s when it was spun at 1.2 turns a second, and is set up again by the next spin", async () => {
    renderWithProviders(<SpinningplatePage />);
    await scene();
    setSlider(P.turns_s, 1.2);
    says(P.status.enough, { turns: "1.20", needed: "0.84", left: "2.8" });
    press(P.spin);
    await frames(4_500);
    says(P.status.off, { t: "4.0", turns: "0.68", needed: "0.84" });
    press(P.spin);
    says(P.status.enough, { turns: "1.20", needed: "0.84", left: "2.8" });
  }, 60_000);

  it("slides off with more than the least turning when it was set down at 10°, and says why", async () => {
    renderWithProviders(<SpinningplatePage />);
    await scene();
    setSlider(P.height_m, 3);
    setSlider(P.turns_s, 1.7);
    setSlider(P.lean_deg, 10);
    says(P.status.enough, { turns: "1.70", needed: "1.61", left: "0.7" });
    press(P.spin);
    await frames(1_000);
    says(P.status.tilted, { t: "0.4", turns: "1.65", needed: "1.61" });
  }, 60_000);

  it("keeps up when it is spun again in time", async () => {
    renderWithProviders(<SpinningplatePage />);
    await scene();
    setSlider(P.turns_s, 1.2);
    press(P.spin);
    for (let k = 0; k < 3; k++) {
      await frames(2_000);
      press(P.spin);
      says(P.status.enough, { turns: "1.20", needed: "0.84", left: "2.8" });
    }
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says(P.status.enough, { turns: "1.20", needed: "0.84", left: "2.8" });
  }, 60_000);

  it("says when it hangs, lies on its middle, rubs on nothing or turns too slowly", async () => {
    renderWithProviders(<SpinningplatePage />);
    await scene();
    setSlider(P.height_m, -2);
    says(P.status.hangs);
    setSlider(P.height_m, 0);
    says(P.status.level);
    setSlider(P.height_m, 1);
    setSlider(P.point_m, 0);
    says(P.status.free, { turns: "3.00", needed: "0.84" });
    setSlider(P.turns_s, 0.5);
    says(P.status.slow, { needed: "0.84", tilt: "2.0" });
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.shapes.hoop })));
    says(P.status.slow, { needed: "0.59", tilt: "2.0" });
  });

  it("sets up the hoop and the plate that hangs", async () => {
    renderWithProviders(<SpinningplatePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(P.status.enough, { turns: "3.00", needed: "0.59", left: "37.0" });
    act(() => fireEvent.click(buttons[5]));
    says(P.status.hangs);
  });

  it("previews the plate, no controls", async () => {
    renderWithProviders(<SpinningplatePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
