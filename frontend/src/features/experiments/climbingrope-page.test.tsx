/**
 * The climbing rope's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the same pull at
 * the start; more rope, a static rope, a rope too short for its fall; the film and its
 * way out; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ClimbingropePage, ClimbingropePreview } from "./climbingrope-page";

const S = E.climbingrope;
const P = S.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_scene });
const START = fill(P.status.same, { kn: "6.33", factor: "0.80" });

beforeEach(() => mockExperiments());

describe("not how far, but how much rope", () => {
  it("draws the falls, the charts and the metres, every equation explained, the pull the same at first", async () => {
    renderWithProviders(<ClimbingropePage />);
    await scene();
    for (const name of [S.view_chart, S.view_metres]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // The ropes' chart lies in the folded background, which no role is found in.
    expect(screen.getByLabelText(S.view_ropes)).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("pulls less with more rope for the same fall, and harder with a static rope", async () => {
    renderWithProviders(<ClimbingropePage />);
    await scene();
    press(P.more_rope);
    expect(
      await screen.findByText(
        fill(P.status.left, { left: "6.33", right: "3.64", left_factor: "0.80", right_factor: "0.20" }),
      ),
    ).toBeInTheDocument();
    press(P.factor);
    expect(await screen.findByText(START)).toBeInTheDocument();
    press(P.static);
    expect(await screen.findByText(fill(P.status.same, { kn: "7.85", factor: "0.80" }))).toBeInTheDocument();
    press(P.climbing);
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("names the right rope when the fall there is the harder one", async () => {
    renderWithProviders(<ClimbingropePage />);
    await scene();
    setSlider(P.left_fall, 0);
    expect(
      await screen.findByText(
        fill(P.status.right, { left: "1.57", right: "6.33", left_factor: "0.00", right_factor: "0.80" }),
      ),
    ).toBeInTheDocument();
  });

  it("takes the fall back with a rope too short for it", async () => {
    renderWithProviders(<ClimbingropePage />);
    await scene();
    setSlider(P.right_rope, 5);
    expect(sliderText(P.right_fall)).toMatch(/^10\.0\b/);
  });

  it("lets both fall, and goes to the end when asked or when a setting is changed", async () => {
    renderWithProviders(<ClimbingropePage />);
    await scene();
    press(P.drop);
    expect(await screen.findByText(P.status.falling)).toBeInTheDocument();
    press(P.skip);
    expect(await screen.findByText(START)).toBeInTheDocument();
    press(P.drop);
    setSlider(P.mass, 60);
    expect(await screen.findByRole("button", { name: P.drop })).toBeInTheDocument();
  });

  it("sets a check case up, both of its falls", async () => {
    renderWithProviders(<ClimbingropePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.left_rope)).toMatch(/^30\.0\b/);
    expect(sliderText(P.right_fall)).toMatch(/^2\.0\b/);
  });

  it("previews the two falls, without a control", async () => {
    renderWithProviders(<ClimbingropePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
