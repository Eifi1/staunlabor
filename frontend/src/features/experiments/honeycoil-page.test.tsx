/**
 * Honey that coils itself up, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * table and every equation explained; every line of the status with a height that gives it; the coil that turns, pauses, and is a
 * heap where no circle forms; the two honeys; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a second of turning takes none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HoneycoilPage, HoneycoilPreview } from "./honeycoil-page";

const G = E.honeycoil;
const P = G.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const drawing = () => screen.findByRole("img", { name: G.view_fall });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no height. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
const coil = () => screen.getByTestId("coil").innerHTML;

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets so many frames of a tenth of a second go by. */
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

describe("honey that coils itself up", () => {
  it("shows the coil, the table of four heights, every equation explained", async () => {
    renderWithProviders(<HoneycoilPage />);
    await drawing();
    says(fill(P.status.inertia, { height: "12.0", turns: "12.2" }));
    expect(screen.getAllByTestId("height").map((row) => row.textContent)).toEqual([
      "32.42.456.00.9",
      "68.21.346.03.0",
      "1228.90.715.212.2",
      "2492.40.403.166.9",
    ]);
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("says what keeps the circle going, from every height", async () => {
    renderWithProviders(<HoneycoilPage />);
    await drawing();
    type(P.height, "cm", "7");
    says(fill(P.status.hop, { height: "7.00", turns: "4.02" }));
    type(P.height, "cm", "3");
    says(fill(P.status.weight, { height: "3.00", turns: "0.89" }));
    expect(plain(screen.getByTestId("pace").textContent ?? "")).toBe(fill(P.slower, { times: "2" }));
    type(P.height, "cm", "2");
    expect(screen.getByTestId("pace")).toHaveTextContent(P.real_time);
    type(P.height, "cm", "1");
    says(fill(P.status.none, { height: "1.00" }));
    expect(screen.getByTestId("heap")).toBeInTheDocument();
    expect(screen.queryByTestId("coil")).not.toBeInTheDocument();
    expect(screen.queryByTestId("now")).not.toBeInTheDocument();
  });

  it("turns until it is paused", async () => {
    renderWithProviders(<HoneycoilPage />);
    await drawing();
    const before = coil();
    run(5);
    const later = coil();
    expect(later).not.toBe(before);
    press(PLAY.pause);
    run(5);
    expect(coil()).toBe(later);
  });

  it("lets runny honey turn ten times as fast", async () => {
    renderWithProviders(<HoneycoilPage />);
    await drawing();
    press(P.runny);
    says(fill(P.status.inertia, { height: "12.0", turns: "126" }));
    press(P.thick);
    says(fill(P.status.inertia, { height: "12.0", turns: "12.2" }));
  });

  it("sets up a case", async () => {
    renderWithProviders(<HoneycoilPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => says(fill(P.status.push, { height: "0.48", turns: "1.10" })));
  }, 60_000);

  it("previews the coil, no controls", async () => {
    renderWithProviders(<HoneycoilPreview paused />);
    await drawing();
    expect(screen.getByTestId("coil")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
