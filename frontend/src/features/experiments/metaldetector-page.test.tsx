/**
 * The treasure in the sand, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; every sentence of the status with a setting that gives it; the sweep, which a hand on the slider stops; the check
 * cases' "Set it up"; the preview.
 *
 * jsdom has no Web Audio, so of the sound only the switch is looked at. The one sweep watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MetaldetectorPage, MetaldetectorPreview } from "./metaldetector-page";

const X = E.metaldetector;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const sand = () => screen.findByRole("img", { name: X.view_sand });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the treasure in the sand", () => {
  it("opens over the silver franc, the drawings and every equation explained", async () => {
    renderWithProviders(<MetaldetectorPage />);
    expect(plain((await sand()).textContent)).toContain("15 cm");
    for (const name of [X.view_answer, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    says(P.status.sounds, { uv: "32", us: "72.2" });
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("silences today's franc and the gold ring along with the ring-pull", async () => {
    renderWithProviders(<MetaldetectorPage />);
    await sand();
    press(P.mute);
    says(P.status.sounds, { uv: "32", us: "72.2" });
    for (const [name, us] of [
      [X.finds.pull, "19.7"],
      [X.finds.franc, "11.6"],
      [X.finds.gold, "15.6"],
      [X.finds.foil, "2.6"],
    ]) {
      pick(name);
      says(P.status.muted, { us, limit: "25" });
    }
    pick(X.finds.franc);
    press(P.all);
    says(P.status.sounds, { uv: "88", us: "11.6" });
  });

  it("hears nothing too deep or too far beside", async () => {
    renderWithProviders(<MetaldetectorPage />);
    await sand();
    slide(P.depth, 40);
    says(P.status.deep, { deepest: "23.4" });
    slide(P.depth, 15);
    slide(P.side, 30);
    says(P.status.beside);
  });

  it("sweeps to and fro, and stops for a hand on the slider", async () => {
    renderWithProviders(<MetaldetectorPage />);
    await sand();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.start);
    // About a second and a half: the coil is near its farthest place.
    for (let frame = 0; frame < 90; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(sliderText(P.side)).toMatch(/^4\d\b/);
    says(P.status.beside);
    slide(P.side, 0);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    says(P.status.sounds, { uv: "32", us: "72.2" });
  });

  it("stops the sweep for a number being typed", async () => {
    renderWithProviders(<MetaldetectorPage />);
    await sand();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.start);
    const field = screen.getByRole("textbox", { name: `${P.side} (cm)` });
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "7" } });
    for (let frame = 0; frame < 30; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(field).toHaveValue("7");
    fireEvent.blur(field);
    expect(sliderText(P.side)).toMatch(/^7\b/);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MetaldetectorPage />);
    await sand();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: X.finds.pull })).toBeChecked();
    says(P.status.sounds, { uv: "69", us: "19.7" });
    act(() => fireEvent.click(buttons[5]));
    says(P.status.deep, { deepest: "23.4" });
  });

  it("previews the coil over the sand, no controls", async () => {
    renderWithProviders(<MetaldetectorPreview paused />);
    expect(await sand()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
