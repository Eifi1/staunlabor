/**
 * The falling bread's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the fall by the time slider, on the edge, sliding, falling and down; the push and
 * the high table that keep the butter on top; the sliders that hold each other; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ToastPage, ToastPreview } from "./toast-page";

const X = E.toast;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** A line up to its first figure. */
const head = (line: string) => line.split("{{")[0];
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

describe("the bread that falls on its butter", () => {
  it("draws the fall, the chart and the trick, every equation explained, and lies there until it is let go", async () => {
    renderWithProviders(<ToastPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.ready, { out: "0.5" }));
  });

  it("tips, slides, falls and lands on its butter after two thirds of a turn", async () => {
    renderWithProviders(<ToastPage />);
    await scene();
    setSlider(X.play.time, 0.05);
    expect(status()).toContain(head(S.tips));
    setSlider(X.play.time, 0.15);
    expect(status()).toContain(head(S.slides));
    setSlider(X.play.time, 0.3);
    expect(status()).toContain(S.falls);
    expect(screen.queryByText(X.scene.landed_down)).not.toBeInTheDocument();
    setSlider(X.play.time, 1);
    expect(status()).toContain(fill(S.landed_down, { turn: "240", s: "0.52" }));
    expect(screen.getByText(X.scene.landed_down)).toBeInTheDocument();
  });

  it("keeps its butter on top when swiped, and from a high table", async () => {
    renderWithProviders(<ToastPage />);
    await scene();
    press(X.play.flicked);
    expect(status()).toContain(fill(S.ready_push, { out: "0.5", push: "1.60" }));
    setSlider(X.play.time, 1);
    expect(status()).toContain(fill(S.landed_up, { turn: "51", s: "0.39" }));
    press(X.play.high);
    expect(sliderText(X.play.height_cm)).toMatch(/^150/);
    setSlider(X.play.time, 1);
    expect(status()).toContain(fill(S.landed_up, { turn: "331", s: "0.69" }));
    press(X.play.nudged);
    expect(status()).toContain(fill(S.ready, { out: "0.5" }));
  });

  it("lands at the slider's last stop, though rounding leaves that one step short of the floor", async () => {
    renderWithProviders(<ToastPage />);
    await scene();
    press(X.play.flicked);
    const end = Number(screen.getByRole("slider", { name: X.play.time }).getAttribute("max"));
    setSlider(X.play.time, (end * 199) / 200);
    expect(status()).toContain(fill(S.landed_up, { turn: "51", s: "0.39" }));
  });

  it("holds the overhang inside the slice's half and the sliding friction under the static one", async () => {
    renderWithProviders(<ToastPage />);
    await scene();
    setSlider(X.play.overhang_cm, 5);
    expect(sliderText(X.play.overhang_cm)).toMatch(/^5\.0/);
    setSlider(X.play.length_cm, 6);
    expect(sliderText(X.play.overhang_cm)).toMatch(/^2\.9/);
    setSlider(X.play.grip, 0.1);
    expect(sliderText(X.play.slide)).toMatch(/^0\.10/);
  });

  it("sets the check cases up on the floor", async () => {
    renderWithProviders(<ToastPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.landed_edge, { turn: "264", s: "0.49" }));
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.thick_cm)).toMatch(/^0\.0/);
  });

  it("previews the slice on the edge, no controls", async () => {
    renderWithProviders(<ToastPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
