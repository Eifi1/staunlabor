/**
 * The bent track's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; what the
 * track tells with lead, without it, turned round, of a slow proton and of a muon the lead stops; the flight and what ends it; the
 * check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CurvedtrackPage, CurvedtrackPreview } from "./curvedtrack-page";
import { useTried } from "./tried";

const X = E.curvedtrack;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const below = (name: string) => fill(X.play.from_below, { name });
const above = (name: string) => fill(X.play.from_above, { name });
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(text));
const chamber = () => screen.findByRole("img", { name: X.view_chamber });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the track bends", () => {
  it("opens with the positron's whole track, tighter behind the lead, and every equation explained", async () => {
    renderWithProviders(<CurvedtrackPage />);
    expect(await chamber()).toBeInTheDocument();
    for (const name of [X.view_chart, X.view_twin]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(X.play.status.reads, { before: "14.0 cm", after: "3.8 cm", one: below(X.names.electron_plus) }));
    expect(screen.queryByTestId("curvedtrack-flying")).not.toBeInTheDocument();
  });

  it("without lead leaves two readings, whichever of the two flew", async () => {
    renderWithProviders(<CurvedtrackPage />);
    await chamber();
    slide(X.play.plate, 0);
    const [positron, electron] = [below(X.names.electron_plus), above(X.names.electron_minus)];
    says(fill(X.play.status.twin, { one: positron, two: electron }));
    press(X.play.swap);
    says(fill(X.play.status.twin, { one: electron, two: positron }));
  });

  it("tells a slow proton by its track alone, and sees a muon stopped", async () => {
    renderWithProviders(<CurvedtrackPage />);
    await chamber();
    pick(X.names.proton_plus);
    says(fill(X.play.status.stopped, { one: below(X.names.proton_plus) }));
    slide(X.play.plate, 0);
    says(fill(X.play.status.slows, { one: below(X.names.proton_plus) }));
    slide(X.play.plate, 6);
    pick(X.play.minus);
    pick(X.names.muon_minus);
    says(fill(X.play.status.stopped, { one: below(X.names.muon_minus) }));
  });

  it("says that the lead hardly slows a fast muon", async () => {
    renderWithProviders(<CurvedtrackPage />);
    await chamber();
    pick(X.names.muon_plus);
    slide(X.play.momentum, 300);
    const readings = { one: below(X.names.muon_plus), two: above(X.names.muon_minus) };
    says(fill(X.play.status.barely, { before: "66.7 cm", after: "64.9 cm", ...readings }));
  });

  it("flies when started, and another field ends the flight", async () => {
    renderWithProviders(<CurvedtrackPage />);
    await chamber();
    press(PLAY.start);
    expect(screen.getByTestId("curvedtrack-flying")).toBeInTheDocument();
    slide(X.play.field, 1);
    expect(screen.queryByTestId("curvedtrack-flying")).not.toBeInTheDocument();
  });

  it("shows the whole track again once it has flown, though a frame was still under way", async () => {
    let frames: FrameRequestCallback[] = [];
    let now = performance.now();
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    // Nothing is called off: the browser may run a frame after the last drawing and before the loop hears of the end.
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const frame = () => {
      const due = frames;
      frames = [];
      now += 100;
      act(() => due.forEach((call) => call(now)));
    };
    renderWithProviders(<CurvedtrackPage />);
    await chamber();
    press(PLAY.start);
    for (let i = 0; i < 200 && screen.queryByTestId("curvedtrack-flying"); i++) frame();
    expect(screen.queryByTestId("curvedtrack-flying")).not.toBeInTheDocument();
    frame();
    expect(screen.queryByTestId("curvedtrack-flying")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CurvedtrackPage />);
    await chamber();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(fill(X.play.status.slows, { one: below(X.names.proton_plus) }));
    act(() => fireEvent.click(buttons[2]));
    says(fill(X.play.status.reads, { before: "14.0 cm", after: "5.1 cm", one: below(X.names.electron_plus) }));
  });

  it("previews the whole track, no controls", async () => {
    renderWithProviders(<CurvedtrackPreview paused />);
    expect(await chamber()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
