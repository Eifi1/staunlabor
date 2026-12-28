/**
 * The page about one gram of antimatter against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; what a
 * gram gives and runs, a nanogram's lamp, antihydrogen's neutrinos; the meeting and what ends it; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AntimatterPage, AntimatterPreview } from "./antimatter-page";

const X = E.antimatter;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(text);
const meeting = () => screen.findByRole("img", { name: X.view_meeting_positrons });
const words = (name: string) => plain(screen.getByRole("img", { name }).textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Frames by hand; the page counts each as a twentieth of a second at most, so the four seconds take eighty. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const frame = () =>
  act(() => {
    now += 100;
    const due = frames;
    frames = [];
    due.forEach((call) => call(now));
  });

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => frames.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("one gram of antimatter", () => {
  it("opens with a gram that would run the city for two days, every equation explained", async () => {
    renderWithProviders(<AntimatterPage />);
    expect(await meeting()).toBeInTheDocument();
    // Two in the model, two in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    says(fill(X.play.status.city, { mass: "1 g", energy: "49.9 GWh", electric: "16.5 GWh", time: "2.2 days" }));
    expect(words(X.view_meeting_positrons)).toContain("γ 511 keV");
    expect(words(X.view_energy)).toContain("49.9 GWh");
    expect(words(X.view_ladder)).toContain("1.5·10⁻²² g");
    expect(words(X.view_ladder)).toContain("5.9 pg");
    expect(words(X.view_ladder)).toContain("< 10 ng");
  });

  it("runs a lamp on a nanogram", async () => {
    renderWithProviders(<AntimatterPage />);
    await meeting();
    act(() => void setSlider(X.play.power, -9));
    says(fill(X.play.status.lamp, { mass: "1 ng", energy: "49.9 Wh", electric: "16.5 Wh", time: "9.9 min" }));
  });

  it("loses nearly half of antihydrogen's energy to neutrinos", async () => {
    renderWithProviders(<AntimatterPage />);
    await meeting();
    expect(words(X.view_energy)).not.toContain("22.6 GWh");
    choose(X.kinds.antihydrogen);
    expect(words(X.view_energy)).toContain("22.6 GWh");
    says(fill(X.play.status.city, { mass: "1 g", energy: "49.9 GWh", electric: "9.0 GWh", time: "1.2 days" }));
    expect(words(X.view_meeting_antihydrogen)).toContain("ν");
  });

  it("lets the two meet when started, stands whole again at the end, and another kind ends the meeting", async () => {
    renderWithProviders(<AntimatterPage />);
    const view = await meeting();
    const rays = () => view.querySelectorAll("path").length;
    expect(rays()).toBe(2);
    press(PLAY.start);
    frame();
    frame();
    expect(rays()).toBe(0);
    for (let i = 0; i < 90; i += 1) frame();
    expect(rays()).toBe(2);
    expect(screen.getByRole("button", { name: PLAY.start })).toBeInTheDocument();
    press(PLAY.start);
    frame();
    expect(rays()).toBe(0);
    choose(X.kinds.antihydrogen);
    expect(words(X.view_meeting_antihydrogen)).toContain("γ");
  });

  it("sets up all the antimatter that CERN had made", async () => {
    renderWithProviders(<AntimatterPage />);
    await meeting();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.power)).toMatch(/^\u22128\.00/);
    says(fill(X.play.status.lamp, { mass: "10 ng", energy: "499 Wh", electric: "499 Wh", time: "5.0 h" }));
  });

  it("previews the meeting, no controls", async () => {
    renderWithProviders(<AntimatterPreview paused />);
    expect(await meeting()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
