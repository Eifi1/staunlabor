/**
 * The column that stays up, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * the status rising, only just and falling back; the buttons; a small eruption any jet lifts; the run, which ends with the column
 * standing; the check cases' "Set it up"; the preview.
 *
 * The column stands until its rise is asked for, with reduced motion or without; the runs watched here go on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AshcloudPage, AshcloudPreview } from "./ashcloud-page";

const X = E.ashcloud;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
/** The rate goes on a track by powers of ten: typed, not slid. */
const typeRate = (tonnes: string) => {
  const field = screen.getByRole("textbox", { name: `${P.rate} (t/s)` });
  act(() => void fireEvent.change(field, { target: { value: tonnes } }));
  act(() => void fireEvent.blur(field));
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the column that stays up", () => {
  it("opens with a column almost thirty kilometres high, the drawings and every equation explained", async () => {
    renderWithProviders(<AshcloudPage />);
    expect(plain((await scene()).textContent)).toContain("29.5 km");
    for (const name of [X.view_density, X.view_trick]) expect(screen.getByLabelText(plain(name))).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.rises, { top: "29.5", lift: "612" });
  });

  it("only just rises at 104 m/s and falls back below", async () => {
    renderWithProviders(<AshcloudPage />);
    await scene();
    slide(P.speed, 104);
    says(P.status.barely, { top: "32.7", need: "104" });
    slide(P.speed, 90);
    says(P.status.falls, { top: "730", need: "104" });
    expect(screen.getByText(P.caption_falls)).toBeInTheDocument();
    expect(screen.getByText(P.never)).toBeInTheDocument();
  });

  it("lifts a small eruption at the slowest speed the page has", async () => {
    renderWithProviders(<AshcloudPage />);
    await scene();
    typeRate("1000");
    says(P.status.rises, { top: "10.1", lift: "44" });
    expect(plain(document.body.textContent)).toContain(plain(fill(P.any_speed, { least: "50" })));
  });

  it("plays the fall at a button's press, and stands finished at another vent", async () => {
    renderWithProviders(<AshcloudPage />);
    const view = await scene();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(P.fallen);
    expect(sliderText(P.speed)).toMatch(/^90\b/);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    expect(plain(view.textContent)).toMatch(/km0 m0 s$/);
    slide(P.speed, 80);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    expect(plain(view.textContent)).toMatch(/km520 m15 s$/);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<AshcloudPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(P.status.rises, { top: "31.8", lift: "711" });
    act(() => fireEvent.click(buttons[3]));
    says(P.status.rises, { top: "11.4", lift: "55" });
  });

  it("previews the column standing, no controls", async () => {
    renderWithProviders(<AshcloudPreview paused />);
    expect(plain((await scene()).textContent)).toContain("29.5 km");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
