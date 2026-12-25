/**
 * The falling chimney's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the fall by the time slider, whole, broken and down; the small one that stays
 * whole, the loose blocks, the stick that beats the ball; one that breaks as it is let go; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChimneyfallPage, ChimneyfallPreview } from "./chimneyfall-page";

const X = E.chimneyfall;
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
const BROKEN = fill(S.broken, { m: "22.0", pct: "44", s: "3.71", lean: "19.0" });

beforeEach(() => {
  mockExperiments();
});

describe("the chimney that breaks as it falls", () => {
  it("draws the chimney, the chart and the trick, every equation explained, and stands until it is let go", async () => {
    renderWithProviders(<ChimneyfallPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.ready, { tilt: "5.0" }));
  });

  it("is pressed in front, then pulled, breaks 22 m up and arrives in two pieces", async () => {
    renderWithProviders(<ChimneyfallPage />);
    await scene();
    setSlider(X.play.time, 1);
    expect(status()).toContain(S.pressed);
    setSlider(X.play.time, 3.5);
    expect(status()).toContain(S.pulled);
    setSlider(X.play.time, 5);
    expect(status()).toContain(BROKEN);
    expect(screen.getByText(fill(X.scene.broken, { m: "22.0" }))).toBeInTheDocument();
    setSlider(X.play.time, 7);
    expect(status()).toContain(fill(S.landed_broken, { stone: "3.19", column: "6.11", m: "22.0", pct: "44" }));
  });

  it("stays whole at 2 m, and goes back to the start when a slider moves", async () => {
    renderWithProviders(<ChimneyfallPage />);
    await scene();
    // On a logarithmic track the value is typed: the slider's own scale is the kit's.
    const field = screen.getByRole("textbox", { name: `${X.play.height} (m)` });
    act(() => {
      fireEvent.change(field, { target: { value: "2" } });
      fireEvent.blur(field);
    });
    expect(status()).toContain(fill(S.ready, { tilt: "5.0" }));
    setSlider(X.play.time, 2);
    expect(status()).toContain(S.landed_whole.split(":")[0]);
  });

  it("lets loose blocks break in the middle, and the stick reach the ground before the ball", async () => {
    renderWithProviders(<ChimneyfallPage />);
    await scene();
    press(X.play.blocks);
    setSlider(X.play.time, 0.6);
    expect(status()).toContain(fill(S.broken, { m: "0.38", pct: "50", s: "0.41", lean: "6.3" }));
    press(X.play.stick);
    expect(sliderText(X.play.tilt)).toMatch(/^60/);
    setSlider(X.play.time, 1);
    expect(status()).toContain(fill(S.landed_whole, { strength: "4,000", stone: "0.32", column: "0.28" }));
  });

  it("breaks at once when it leans far as it is let go", async () => {
    renderWithProviders(<ChimneyfallPage />);
    await scene();
    setSlider(X.play.tilt, 60);
    expect(status()).toContain(S.at_once.split(",")[0]);
  });

  it("sets the check cases up at the moment they speak of", async () => {
    renderWithProviders(<ChimneyfallPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(S.broken.split(" ")[0]);
    expect(sliderText(X.play.strength)).toMatch(/^350/);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(S.landed_whole.split(":")[0]);
  });

  it("previews the broken chimney, no controls", async () => {
    renderWithProviders(<ChimneyfallPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.broken, { m: "22.0" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
