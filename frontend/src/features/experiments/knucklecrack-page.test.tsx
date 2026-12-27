/**
 * The cracking joint's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the pull from rest to the crack; the silent second pull, the wait too short and the
 * wait long enough; easing off after a crack; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KnucklecrackPage, KnucklecrackPreview } from "./knucklecrack-page";

const X = E.knucklecrack;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("what cracks in a finger", () => {
  it("draws the joint, the pull's chart and the cameras, every equation explained, and rests until it is pulled", async () => {
    renderWithProviders(<KnucklecrackPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_cameras })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(S.rest);
  });

  it("puts the fluid under tension and cracks", async () => {
    renderWithProviders(<KnucklecrackPage />);
    await scene();
    setSlider(X.play.pull_n, 10);
    expect(status()).toContain(S.sticks.split("{{")[0]);
    setSlider(X.play.pull_n, 40);
    expect(status()).toContain(S.tension.split("{{")[0]);
    expect(screen.queryByText(X.scene.crack)).not.toBeInTheDocument();
    setSlider(X.play.pull_n, 81);
    expect(status()).toContain(fill(S.cracks, { mm: "1.89" }));
    expect(screen.getByText(X.scene.crack)).toBeInTheDocument();
  });

  it("does not crack again at once nor after ten minutes, but after twenty", async () => {
    renderWithProviders(<KnucklecrackPage />);
    await scene();
    press(X.play.at_once);
    expect(status()).toContain(fill(S.gas, { gas: "2.5", wait: "13" }));
    setSlider(X.play.pull_n, 100);
    expect(status()).toContain(fill(S.opens, { mm: "1.89", wait: "13" }));
    press(fill(X.play.after, { min: "10" }));
    expect(sliderText(X.play.pull_n)).toMatch(/^0/);
    setSlider(X.play.pull_n, 100);
    expect(status()).toContain(fill(S.opens, { mm: "1.89", wait: "3" }));
    press(fill(X.play.after, { min: "20" }));
    setSlider(X.play.pull_n, 100);
    expect(screen.getByText(X.scene.crack)).toBeInTheDocument();
  });

  it("keeps the gas when the pull is eased off after the crack", async () => {
    renderWithProviders(<KnucklecrackPage />);
    await scene();
    setSlider(X.play.pull_n, 100);
    expect(screen.getByText(X.scene.crack)).toBeInTheDocument();
    setSlider(X.play.pull_n, 50);
    expect(screen.queryByText(X.scene.crack)).not.toBeInTheDocument();
    expect(sliderText(X.play.minutes)).toMatch(/^0/);
    expect(status()).toContain(S.opens.split("{{")[0]);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<KnucklecrackPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.gap_mm)).toMatch(/^1\.60/);
    expect(status()).toContain(fill(S.tension, { pull: "87", kpa: "−388" }));
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByText(X.scene.crack)).toBeInTheDocument();
  });

  it("previews the joint alone, no controls", async () => {
    renderWithProviders(<KnucklecrackPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
