/**
 * The page of two books that will not part against the engine's defaults (`src/test/experiments.ts`): the scene and the trick's chart, every
 * equation explained; the pull of the first books, of thicker ones whose paper tears, and with every other sheet out; the run that draws the
 * books apart and the restart; a number typed while it runs; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhonebooksPage, PhonebooksPreview } from "./phonebooks-page";

const X = E.phonebooks;
const P = X.play;
const S = P.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line beside the books: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(line));
const holds = (force: string, weight: string) => fill(S.holds, { force, weight });
const choose = (name: string) => act(() => void fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => void fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

/** Frames handed out by the test: `play(seconds)` runs so many, a twentieth of a second each, the longest step the kit takes. */
function holdFrames() {
  const waiting = new Map<number, FrameRequestCallback>();
  let id = 0;
  let now = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    waiting.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (gone: number) => void waiting.delete(gone));
  return (seconds: number) => {
    for (let k = 0; k < seconds * 20; k += 1) {
      act(() => {
        now += 50;
        const due = [...waiting.values()];
        waiting.clear();
        due.forEach((callback) => callback(now));
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("two books that will not part", () => {
  it("draws the books and the trick's chart, every equation explained, and holds 485 N", async () => {
    renderWithProviders(<PhonebooksPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_sheets })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(holds("485 N", "49 kg"));
    expect(screen.getAllByTestId("sheet")).toHaveLength(20);
    expect(screen.getByTestId("chart-now")).toBeInTheDocument();
    expect(screen.getByTestId("chart-tears")).toBeInTheDocument();
  });

  it("holds next to nothing with every other sheet out", async () => {
    renderWithProviders(<PhonebooksPage />);
    await scene();
    choose(P.books_thinned);
    await says(fill(S.thinned, { force: "0.50 N", weight: "51 g" }));
    expect(screen.getAllByTestId("sheet")).toHaveLength(10);
  });

  it("says when it goes beyond the experiments, and when the paper tears first", async () => {
    renderWithProviders(<PhonebooksPage />);
    await scene();
    setSlider(P.sheets, 120);
    await says(`${holds("12.1 kN", "1,229 kg")} ${plain(S.beyond)}`);
    press(P.phone);
    await says(fill(S.tears, { strength: "208 N" }));
    expect(screen.getAllByTestId("sheet-over").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("pull-bar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("chart-now")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: PLAY.start })).toBeDisabled();
    press(P.pads);
    await says(holds("485 N", "49 kg"));
  });

  it("draws the books apart to the end, ever more easily, and goes back to where they held", async () => {
    const play = holdFrames();
    renderWithProviders(<PhonebooksPage />);
    await scene();
    press(PLAY.start);
    play(6);
    await says(holds("3.8 N", "392 g"));
    expect(sliderText(P.gap_mm)).toMatch(/^200/);
    press(PLAY.restart);
    expect(sliderText(P.gap_mm)).toMatch(/^50/);
  });

  it("stops the run when the reader sets the gap", async () => {
    const play = holdFrames();
    renderWithProviders(<PhonebooksPage />);
    await scene();
    press(PLAY.start);
    play(1);
    setSlider(P.gap_mm, 100);
    play(1);
    await says(holds("17.7 N", "1.8 kg"));
  });

  it("sets up a case", async () => {
    renderWithProviders(<PhonebooksPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[3]));
    await says(fill(S.thinned, { force: "0.50 N", weight: "51 g" }));
    expect(screen.getByRole("radio", { name: P.books_thinned })).toBeChecked();
  });

  it("previews the books at their firmest, no controls", async () => {
    renderWithProviders(<PhonebooksPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("pull-bar")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
