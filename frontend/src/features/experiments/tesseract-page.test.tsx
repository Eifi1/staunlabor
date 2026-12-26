/**
 * The shadow of a four-dimensional cube, the page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the solid shadow, the flat one and the trick, every equation explained; A flat, turned inside out
 * and back; the poses and the sun; the turning itself; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a round takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TesseractPage, TesseractPreview } from "./tesseract-page";

const S = E.tesseract;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const shadow = () => screen.findByRole("img", { name: S.view_shadow });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const edges = () => screen.getAllByTestId("edge").map((line) => line.getAttribute("x1"));

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the body turn for so many frames of a tenth of a second. */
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

describe("the shadow of a four-dimensional cube", () => {
  it("draws the solid shadow, the flat one and the trick, every equation explained", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    expect(screen.getAllByTestId("edge")).toHaveLength(32);
    expect(screen.getByRole("img", { name: S.view_sheet })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(fill(P.status.a_outside, { a: "3.38", b: "0.42" }));
  });

  it("turns A from the outer cube through flat and aside to the inner one", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    setSlider(P.turn, "45");
    says(fill(P.status.a_front, { a: "1.53", b: "0.50" }));
    press(P.flatten);
    says(plain(P.status.flat_a));
    setSlider(P.turn, "90");
    says(fill(P.status.aside, { a: "0.49", b: "0.49" }));
    setSlider(P.turn, "135");
    says(fill(P.status.b_front, { a: "0.50", b: "1.53" }));
    setSlider(P.turn, "180");
    says(fill(P.status.b_outside, { a: "0.42", b: "3.38" }));
  });

  it("shows two shadows of one size in sunlight, and no lamp to move", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    expect(screen.getByTestId("lamp")).toBeInTheDocument();
    choose(P.lights.sun);
    says(fill(P.status.sun_same, { a: "1.00" }));
    expect(screen.queryByTestId("lamp")).not.toBeInTheDocument();
    choose(P.poses.corner);
    says(fill(P.status.sun_apart, { a: "0.50" }));
    expect(screen.getByRole("radio", { name: P.poses.corner })).toBeChecked();
    press(P.flatten);
    says(plain(P.status.sun_flat));
    expect(screen.getByRole("radio", { name: P.poses.corner })).not.toBeChecked();
  });

  it("has no flat A to go to where no turn makes one", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    expect(screen.getByRole("button", { name: P.flatten })).toBeEnabled();
    setSlider(P.second, "80");
    expect(screen.getByRole("button", { name: P.flatten })).toBeDisabled();
  });

  it("waits to be turned, turns, and stops where the reader sets a turn", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    const before = edges();
    run(5);
    expect(edges()).toEqual(before);
    press(P.start);
    run(10);
    await waitFor(() => expect(edges()).not.toEqual(before));
    setSlider(P.turn, "180");
    run(10);
    says(fill(P.status.b_outside, { a: "0.42", b: "3.38" }));
  });

  it("leaves a turn alone while it is typed", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    press(P.start);
    run(5);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${P.turn}`) });
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "180" } });
    run(5);
    expect(field).toHaveValue("180");
    act(() => field.blur());
    run(5);
    says(fill(P.status.b_outside, { a: "0.42", b: "3.38" }));
  });

  it("walks round the shadow without changing it", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    const before = edges();
    setSlider(P.yaw, "90");
    expect(edges()).not.toEqual(before);
    says(fill(P.status.a_outside, { a: "3.38", b: "0.42" }));
  });

  it("sets up a case", async () => {
    renderWithProviders(<TesseractPage />);
    await shadow();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => says(plain(P.status.flat_a)));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => says(fill(P.status.sun_apart, { a: "0.50" })));
  });

  it("previews the turning shadow, no controls", async () => {
    renderWithProviders(<TesseractPreview paused />);
    expect(await shadow()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
