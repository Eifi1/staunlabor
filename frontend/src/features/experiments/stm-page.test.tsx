/**
 * The page of the needle that feels out atoms against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the needle moved by
 * hand; each manner of the control; the height kept instead; the check cases' "Set it up"; the
 * picture written line by line; and the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StmPage, StmPreview } from "./stm-page";

const M = E.stm;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, twenty frames each (the kit takes at most 50 ms a frame). */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (seconds: number) => {
    for (let i = 0; i < Math.round(20 * seconds); i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

/** Whether the visitor asked for reduced motion: then the page opens with the picture written. */
function reducedMotion(asked: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: asked && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  mockExperiments();
  reducedMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("feeling out atoms", () => {
  it("draws the needle and the charts, every equation explained", async () => {
    renderWithProviders(<StmPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [M.view_control, M.view_fall]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.follows, { gap: "0.46", n: "4" }));
    expect(screen.getByText(fill(M.scene.gap, { value: "0.47 nm" }))).toBeInTheDocument();
    expect(screen.getByText(fill(M.scene.current, { value: "0.81 nA" }))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
  });

  it("lets the reader move the needle by hand", async () => {
    renderWithProviders(<StmPage />);
    await scene();
    setSlider(P.column, "0");
    // Just landed, 0.1 nm too high.
    await waitFor(() => expect(screen.getByText(fill(M.scene.gap, { value: "0.56 nm" }))).toBeInTheDocument());
    setSlider(P.line, "1");
    expect(sliderText(P.line)).toMatch(/^1\b/);
  });

  it("tells each manner of the control", async () => {
    renderWithProviders(<StmPage />);
    await scene();
    setSlider(P.gain, "0.05");
    await says(fill(S.lags, { n: "45" }));
    setSlider(P.gain, "1");
    await says(fill(S.at_once, { gap: "0.46" }));
    setSlider(P.gain, "1.8");
    await says(fill(S.overshoots, { n: "11" }));
    setSlider(P.gain, "2");
    await says(S.endless);
    expect(screen.getByText(P.tiles.never)).toBeInTheDocument();
    setSlider(P.gain, "2.2");
    await says(fill(S.hits, { touches: "44" }));
  });

  it("keeps the height instead, where the upper layer lets 119 times the current flow", async () => {
    renderWithProviders(<StmPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.modes.height })));
    await says(fill(S.height, { atom: "2.0", times: "119" }));
    expect(screen.getByRole("slider", { name: P.gain })).toBeDisabled();
    expect(screen.queryByRole("img", { name: M.view_control })).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<StmPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.height, { atom: "2.0", times: "119" }));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(S.follows, { gap: "0.46", n: "7" }));
  });

  it("writes the picture line by line and goes back to the missing atom at its end", async () => {
    reducedMotion(false);
    const run = frames();
    renderWithProviders(<StmPage />);
    await scene();
    run(4);
    const line = Number.parseInt(sliderText(P.line) ?? "", 10);
    expect(line).toBeGreaterThan(9);
    expect(line).toBeLessThan(15);
    press(P.finish);
    expect(sliderText(P.line)).toMatch(/^28\b/);
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
  });

  it("previews the scene alone, no controls", async () => {
    renderWithProviders(<StmPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
