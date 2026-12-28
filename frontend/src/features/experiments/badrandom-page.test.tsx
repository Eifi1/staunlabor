/**
 * The page of the striped random numbers against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; RANDU's planes missed, found by the button and by hand, and out of reach from high above; the
 * two other machines; a new start; the cube turning by itself; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the cube stands still, but where it turns by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BadrandomPage, BadrandomPreview } from "./badrandom-page";
import { offDeg } from "./simulate/badrandom";

const X = E.badrandom;
const S = X.play.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
const cloud = () => screen.findByRole("img", { name: X.view_cloud });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const off = (yaw: number, tilt: number) => offDeg("randu", yaw, tilt).toFixed(0);
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

/** jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion, or did not. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("chance with stripes", () => {
  it("shows the cloud beside its planes, every equation explained", async () => {
    renderWithProviders(<BadrandomPage />);
    await cloud();
    expect(screen.getByRole("img", { name: X.view_slice })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.off, { off: 36 }));
  });

  it("finds the fifteen planes with the button, and loses them a few degrees on", async () => {
    renderWithProviders(<BadrandomPage />);
    await cloud();
    press(X.play.to_edge);
    await says(fill(S.striped, { points: "2,000", planes: 15 }));
    setSlider(X.play.yaw, 64);
    await says(fill(S.off, { off: off(64, 15) }));
  });

  it("finds them by hand too, but not from straight above", async () => {
    renderWithProviders(<BadrandomPage />);
    await cloud();
    setSlider(X.play.tilt, 0);
    setSlider(X.play.yaw, 56.5);
    await says(fill(S.striped, { points: "2,000", planes: 15 }));
    setSlider(X.play.tilt, 90);
    await says(fill(S.steep, { off: 5 }));
  });

  it("turns with a drag", async () => {
    renderWithProviders(<BadrandomPage />);
    const cube = await cloud();
    act(() => {
      fireEvent.pointerDown(cube, { clientX: 100, clientY: 100, pointerId: 1, pointerType: "touch" });
      fireEvent.pointerMove(cube, { clientX: 50, clientY: 100, pointerId: 1, pointerType: "touch" });
      fireEvent.pointerUp(cube, { pointerId: 1 });
    });
    await waitFor(() => expect(sliderText(X.play.yaw)).toMatch(/^50\b/));
  });

  it("says that the finer machine's planes are too close, and that the tiny one repeats", async () => {
    renderWithProviders(<BadrandomPage />);
    await cloud();
    choose(X.play.machine_minstd);
    await says(fill(S.fine, { planes: 764, gap: "0.16" }));
    expect(screen.getByText(X.play.about_minstd)).toBeInTheDocument();
    choose(X.play.machine_tiny);
    press(X.play.to_edge);
    await says(fill(S.striped, { points: 128, planes: 4 }));
  });

  it("starts from another number, on the same planes", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<BadrandomPage />);
    const cube = await cloud();
    const before = cube.querySelector("path")?.getAttribute("d");
    press(X.play.again);
    await waitFor(() => expect(cube.querySelector("path")?.getAttribute("d")).not.toBe(before));
    press(X.play.to_edge);
    await says(fill(S.striped, { points: "2,000", planes: 15 }));
  });

  it("turns by itself until the reader takes over", async () => {
    // Frames by hand, each a twentieth of a second.
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    motion(false);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    const pass = (count: number) => {
      for (let i = 0; i < count; i += 1) {
        act(() => {
          now += 50;
          const due = frames;
          frames = [];
          due.forEach((frame) => frame(now));
        });
      }
    };
    renderWithProviders(<BadrandomPage />);
    await cloud();
    const start = sliderText(X.play.yaw);
    pass(20);
    expect(sliderText(X.play.yaw)).not.toBe(start);
    setSlider(X.play.yaw, 100);
    pass(20);
    expect(sliderText(X.play.yaw)).toMatch(/^100\b/);
  }, 180_000);

  it("sets up the edge without a tilt", async () => {
    renderWithProviders(<BadrandomPage />);
    await cloud();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.tilt)).toMatch(/^0\b/));
    await says(fill(S.striped, { points: "2,000", planes: 15 }));
  });

  it("previews the cloud, no controls", async () => {
    renderWithProviders(<BadrandomPreview paused />);
    expect(await cloud()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
