/**
 * Nine numbers draw the outlines, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * picture, the reckoning and every equation explained; the grids and what the status says of each; the reader's own numbers; the
 * walk; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a walk takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EdgedetectPage, EdgedetectPreview } from "./edgedetect-page";

const S = E.edgedetect;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(
    fill(line, values),
  );
const view = () => screen.findByRole("img", { name: S.view_grid });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const answer = () => screen.getByTestId("answer").textContent;
const column = () => screen.getByRole("slider", { name: P.column }).getAttribute("aria-valuetext");

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the page run for so many frames of a tenth of a second. */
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

describe("nine numbers draw the outlines", () => {
  it("reckons up the house's wall, every equation explained", async () => {
    renderWithProviders(<EdgedetectPage />);
    await view();
    expect(answer()).toBe("55.0");
    says(S.status.change, { answer: "55.0" });
    expect(within(screen.getByTestId("reckoning")).getAllByText("205")).toHaveLength(6);
    expect(screen.getByLabelText(S.view_disc)).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("finds nothing in the even sky, and there copies, blurs and sharpens to the same grey", async () => {
    renderWithProviders(<EdgedetectPage />);
    await view();
    setSlider(P.column, "5");
    setSlider(P.row, "5");
    says(S.status.cancel, { answer: "0.0" });
    choose(S.kernels.copy);
    says(S.status.copy, { from: "150", to: "150" });
    for (const name of [S.kernels.blur, S.kernels.sharpen]) {
      choose(name);
      says(S.status.keep, { from: "150", to: "150" });
    }
  });

  it("takes the reader's own numbers", async () => {
    renderWithProviders(<EdgedetectPage />);
    await view();
    choose(S.kernels.copy);
    choose(S.kernels.own);
    // The middle is chosen at first.
    setSlider(P.weight, "2");
    says(S.status.alter, { sum: "2.00", from: "205", to: "255" });
    setSlider(P.divisor, "2");
    says(S.status.copy, { from: "205", to: "205" });
    const first = fill(P.cell, { row: "1", column: "1", weight: "0" });
    act(() => fireEvent.click(screen.getByRole("button", { name: first })));
    setSlider(P.weight, "-2");
    // The sky's 150 is taken from the wall's 205.
    says(S.status.change, { answer: "55.0" });
  });

  it("changes the picture and adds noise", async () => {
    renderWithProviders(<EdgedetectPage />);
    await view();
    choose(S.pictures.sharp);
    expect(answer()).toBe("146.0");
    choose(S.pictures.soft);
    expect(answer()).toBe("107.0");
    setSlider(P.noise, "30");
    expect(answer()).not.toBe("107.0");
  });

  it("walks on pixel by pixel, and stops where the reader looks", async () => {
    renderWithProviders(<EdgedetectPage />);
    await view();
    expect(column()).toContain("11");
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    run(12);
    await waitFor(() => expect(column()).not.toContain("11"));
    setSlider(P.column, "40");
    run(12);
    expect(column()).toContain("40");
  });

  it("sets up a case, one with a grid of its own too", async () => {
    renderWithProviders(<EdgedetectPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(answer()).toBe("146.0"));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => says(S.status.cancel, { answer: "0.0" }));
    expect(screen.getByRole("group", { name: P.own_grid })).toBeInTheDocument();
  });

  it("previews the house's outlines, no controls", async () => {
    renderWithProviders(<EdgedetectPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
