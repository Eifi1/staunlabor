/**
 * The paper sizes' page against the engine's defaults (`src/test/experiments.ts`): both drawings, every equation explained; the run from A0 to A10;
 * the American sheet that has two shapes; the reader's own; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PapersizePage, PapersizePreview } from "./papersize-page";

const X = E.papersize;
const S = X.play.status;
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null | undefined) =>
  (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const sheet = () => screen.findByRole("img", { name: X.view_sheet });
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the sheet that keeps its shape", () => {
  it("draws the whole sheet and its shape, every equation explained", async () => {
    renderWithProviders(<PapersizePage />);
    expect(await sheet()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_shape })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.metre, { short: "841", long: "1,189" });
    expect(screen.queryByTestId("aside")).not.toBeInTheDocument();
  });

  it("cuts an A0 down to A10 and stops there", async () => {
    renderWithProviders(<PapersizePage />);
    await sheet();
    restart();
    // Ten cuts of 1.2 s, however many frames the run loses at its start.
    passSeconds(15);
    await says(S.same, { n: "10", short: "26", long: "37", ratio: "1.414" });
    expect(screen.getAllByTestId("aside")).toHaveLength(10);
  }, 180_000);

  it("says at the fourth cut that this is A4", async () => {
    renderWithProviders(<PapersizePage />);
    await sheet();
    setSlider(X.play.cuts, "4");
    await says(S.four, { short: "210", long: "297" });
  });

  it("gives the American sheet another shape at one cut and the old one at the next", async () => {
    renderWithProviders(<PapersizePage />);
    await sheet();
    await setUp(3);
    await says(S.other, { ratio: "1.545", before: "1.294" });
    await setUp(5);
    await says(S.back, { short: "216", long: "279", ratio: "1.294" });
    expect(screen.getByRole("img", { name: X.view_shape })).toHaveTextContent("16.3");
  });

  it("takes the reader's own shape from the slider", async () => {
    renderWithProviders(<PapersizePage />);
    await sheet();
    setSlider(X.play.ratio, "1.5");
    await says(S.start, { short: "816", long: "1,225", ratio: "1.500" });
    expect(screen.getByRole("radio", { name: X.play.sheets.own })).toBeChecked();
    expect(sliderText(X.play.ratio)).toMatch(/^1\.50/);
  });

  it("previews the sheet, no controls", async () => {
    renderWithProviders(<PapersizePreview paused />);
    expect(await sheet()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
