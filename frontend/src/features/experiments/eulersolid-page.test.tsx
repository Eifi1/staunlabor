/**
 * Corners minus edges plus faces, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * solid, the bars and the shares drawn, every equation explained; corners cut off and roofs set on; the ring; the football and the
 * ball of triangles; the view going round; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a round takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EulersolidPage, EulersolidPreview } from "./eulersolid-page";

const S = E.eulersolid;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, number>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (v: number, e: number, f: number, x: number, second: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(
    `${fill(P.status.sum, { v, e, f, x })} ${plain(second)}`,
  );
const solid = () => screen.findByRole("img", { name: S.view_solid });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drawn = () => screen.getByRole("img", { name: S.view_solid }).innerHTML;

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the view go round for so many frames of a tenth of a second. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("corners minus edges plus faces", () => {
  it("draws a cube with one corner off, the bars and the shares, every equation explained", async () => {
    renderWithProviders(<EulersolidPage />);
    await solid();
    says(10, 15, 7, 2, P.status.solid);
    // The cut corner is one of the upper ones, and the solid is seen from above.
    expect(screen.getAllByTestId("face-cut")).toHaveLength(1);
    expect(screen.getByTestId("balance")).toBeInTheDocument();
    expect(screen.getAllByTestId("share").map((share) => share.textContent)).toEqual([
      "1/24 ×",
      "1/36 ×",
      "1/612 ×",
      "0–",
      "−1/6–",
    ]);
    // Seven in the model, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("keeps the two whatever is cut off and set on", async () => {
    renderWithProviders(<EulersolidPage />);
    await solid();
    setSlider(P.cuts, "8");
    says(24, 36, 14, 2, P.status.solid);
    setSlider(P.roofs, "6");
    expect(screen.getAllByTestId("face-roof").length).toBeGreaterThan(8);
    // Six octagons become 48 triangles; the cuts' eight triangles stay.
    says(30, 84, 56, 2, P.status.solid);
  });

  it("comes to nought for the ring", async () => {
    renderWithProviders(<EulersolidPage />);
    await solid();
    choose(P.solids.ring);
    expect(screen.getByRole("img", { name: S.view_ring })).toBeInTheDocument();
    says(16, 32, 16, 0, P.status.ring);
    expect(screen.queryByTestId("balance")).not.toBeInTheDocument();
    setSlider(P.cuts, "8");
    says(40, 64, 24, 0, P.status.ring);
  });

  it("cuts the football, and starts whole with another solid", async () => {
    renderWithProviders(<EulersolidPage />);
    await solid();
    press(P.football);
    says(60, 90, 32, 2, fill(P.status.ball, { five: 12, six: 20 }));
    choose(P.solids.dodecahedron);
    says(20, 30, 12, 2, fill(P.status.ball, { five: 12, six: 0 }));
    setSlider(P.roofs, "12");
    says(32, 90, 60, 2, fill(P.status.dome, { five: 12, six: 20 }));
  });

  it("waits, goes round, and stops where the reader sets the view", async () => {
    renderWithProviders(<EulersolidPage />);
    await solid();
    const before = drawn();
    run(5);
    expect(drawn()).toEqual(before);
    press(P.start);
    run(10);
    await waitFor(() => expect(drawn()).not.toEqual(before));
    setSlider(P.yaw, "200");
    const set = drawn();
    run(10);
    expect(drawn()).toEqual(set);
    setSlider(P.tilt, "-40");
    expect(drawn()).not.toEqual(set);
    // Whoever is in the field stops it before he has typed anything.
    press(PLAY.run);
    run(5);
    act(() => screen.getByRole("textbox", { name: `${P.yaw} (°)` }).focus());
    const held = drawn();
    run(10);
    expect(drawn()).toEqual(held);
  });

  it("sets up a case", async () => {
    renderWithProviders(<EulersolidPage />);
    await solid();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => says(39, 93, 56, 2, P.status.solid));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => says(16, 32, 16, 0, P.status.ring));
  });

  it("previews the football, no controls", async () => {
    renderWithProviders(<EulersolidPreview paused />);
    expect(await solid()).toBeInTheDocument();
    expect(screen.getAllByTestId("face-cut").length).toBeGreaterThan(3);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
