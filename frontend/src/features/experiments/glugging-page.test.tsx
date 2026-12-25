/**
 * The glugging bottle's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the race by the time slider, both open, the swirled one empty, both empty; the
 * swirl that is too strong and the one that is as slow as glugging; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GluggingPage, GluggingPreview } from "./glugging-page";

const X = E.glugging;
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

describe("the bottle that glugs", () => {
  it("draws the race, the chart and the trick, every equation explained, both bottles shut", async () => {
    renderWithProviders(<GluggingPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(S.ready);
  });

  it("empties the swirled bottle first, then the one that glugs", async () => {
    renderWithProviders(<GluggingPage />);
    await scene();
    setSlider(X.play.time, 1);
    expect(status()).toContain(S.both);
    setSlider(X.play.time, 5);
    expect(status()).toContain(fill(S.swirled_empty, { swirl: "2.6" }));
    expect(screen.getByText(fill(X.scene.empty, { s: "2.6" }).replace("\u00a0", " "))).toBeInTheDocument();
    setSlider(X.play.time, 9);
    expect(status()).toContain(fill(S.end_faster, { swirl: "2.6", glug: "8.5", times: "3.2" }));
  });

  it("lets a swirl that is too strong lose, and one a little weaker come in nearly equal", async () => {
    renderWithProviders(<GluggingPage />);
    await scene();
    press(X.play.strong);
    expect(sliderText(X.play.core_percent)).toMatch(/^85/);
    setSlider(X.play.time, 10);
    expect(status()).toContain(fill(S.glugged_empty, { glug: "8.5" }));
    setSlider(X.play.time, 20);
    expect(status()).toContain(fill(S.end_slower, { glug: "8.5", swirl: "13.6", times: "1.6" }));
    setSlider(X.play.core_percent, 79);
    expect(status()).toContain(S.ready);
    setSlider(X.play.time, 20);
    expect(status()).toContain(S.end_even.split("{{")[0]);
    press(X.play.narrow);
    expect(sliderText(X.play.opening_mm)).toMatch(/^18\.0/);
    expect(sliderText(X.play.core_percent)).toMatch(/^50/);
  });

  it("sets the check cases up, full and shut", async () => {
    renderWithProviders(<GluggingPage />);
    await scene();
    setSlider(X.play.time, 1);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.height_cm)).toMatch(/^44\.7/);
    expect(sliderText(X.play.neck_cm)).toMatch(/^0\.0/);
    expect(status()).toContain(S.ready);
  });

  it("previews both bottles, no controls", async () => {
    renderWithProviders(<GluggingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
