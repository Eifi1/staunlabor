/**
 * Egg white turns to snow, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * every sentence of the status with a setting that gives it; the whisk, started by a button and running to its end; the check cases' "Set
 * it up"; the preview.
 *
 * The page opens on the finished foam and whisks only when asked to; the one run watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EggwhitePage, EggwhitePreview } from "./eggwhite-page";

const X = E.eggwhite;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const glass = () => screen.findByRole("img", { name: X.view_glass });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("egg white turns to snow", () => {
  it("opens on the finished foam, with the drawings and every equation explained", async () => {
    renderWithProviders(<EggwhitePage />);
    const text = plain((await glass()).textContent);
    expect(text).toContain("287 mL");
    expect(text).toContain("3.3 cm");
    for (const name of [X.view_stress, X.view_drops]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.stands, { air: "81", lump: "3.3" });
  });

  it("says when the foam is liquid, flows, is soft and is gone", async () => {
    renderWithProviders(<EggwhitePage />);
    await glass();
    slide(P.whisk, 0);
    says(P.status.liquid, { volume: "54" });
    slide(P.whisk, 60);
    says(P.status.runs, { air: "45" });
    slide(P.whisk, 345);
    says(P.status.soft, { air: "74", lump: "0.6" });
    slide(P.whisk, 1065);
    slide(P.yolk, 1);
    says(P.status.stands, { air: "76", lump: "1.3" });
    slide(P.yolk, 4);
    says(P.status.gone);
  });

  it("starts the whisk from the liquid at a button's press", async () => {
    renderWithProviders(<EggwhitePage />);
    const view = await glass();
    press(P.three);
    expect(sliderText(P.yolk)).toMatch(/^3\b/);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    // No lump on a foam that is being whisked.
    expect(plain(view.textContent)).not.toContain("cm");
  });

  it("stops after the longest time and shows the lump", async () => {
    renderWithProviders(<EggwhitePage />);
    const view = await glass();
    slide(P.whisk, 1060);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.run);
    // Five seconds at 90 a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 20; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toContain("3.3 cm");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<EggwhitePage />);
    const view = await glass();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(P.whisk)).toMatch(/^161\b/);
    says(P.status.barely, { air: "64" });
    act(() => fireEvent.click(buttons[4]));
    expect(plain(view.textContent)).toContain("226 mL");
  });

  it("previews the foam, no controls", async () => {
    renderWithProviders(<EggwhitePreview paused />);
    expect(await glass()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
