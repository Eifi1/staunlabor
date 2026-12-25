/**
 * The whip's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the loop by its slider, before the tip and after the loop has outrun sound; the hand that does not
 * pull, the even cord; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WhipcrackPage, WhipcrackPreview } from "./whipcrack-page";

const X = E.whipcrack;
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

describe("the whip that outruns sound", () => {
  it("draws the whip, the speeds and the trick, every equation explained, and waits for the throw", async () => {
    renderWithProviders(<WhipcrackPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.ready, { hand: "10.0" }));
    expect(screen.queryByText(X.scene.crack)).not.toBeInTheDocument();
  });

  it("has the tip outrun sound first and cracks when the loop does", async () => {
    renderWithProviders(<WhipcrackPage />);
    await scene();
    setSlider(X.play.way, 1.5);
    expect(status()).toContain(S.slower.split("{{")[0]);
    setSlider(X.play.way, 2.8);
    expect(status()).toContain(S.tip_over.split("{{")[0]);
    expect(screen.queryByText(X.scene.crack)).not.toBeInTheDocument();
    setSlider(X.play.way, 2.9);
    expect(status()).toContain(fill(S.crack, { cm: "10.7", loop: "361", mach: "2.1" }));
    expect(screen.getByText(X.scene.crack)).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.tip, { v: "727" }))).toBeInTheDocument();
  });

  it("stays silent at the end without the pull, and with an even cord", async () => {
    renderWithProviders(<WhipcrackPage />);
    await scene();
    press(X.play.no_pull);
    setSlider(X.play.way, 2.9);
    expect(status()).toContain(fill(S.end_tip, { tip: "488", loop: "244" }));
    press(X.play.even);
    expect(sliderText(X.play.tip)).toMatch(/^100/);
    setSlider(X.play.way, 2.9);
    expect(status()).toContain(fill(S.end_slow, { tip: "77.2" }));
  });

  it("keeps the pull within the throw, and the loop at its end when a slider moves", async () => {
    renderWithProviders(<WhipcrackPage />);
    await scene();
    setSlider(X.play.pull, 10);
    setSlider(X.play.way, 2.9);
    setSlider(X.play.hand, 5);
    expect(sliderText(X.play.pull)).toMatch(/^5/);
    expect(status()).toContain(S.end_tip.split("{{")[0]);
  });

  it("sets the check cases up at the place they speak of", async () => {
    renderWithProviders(<WhipcrackPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.crack, { cm: "10.9", loop: "343", mach: "2.0" }));
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.way)).toMatch(/^2\.25/);
  });

  it("previews the running loop, no controls", async () => {
    renderWithProviders(<WhipcrackPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
