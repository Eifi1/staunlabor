/**
 * The tuning fork's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the fork from the side and from above,
 * its spectrum and the trick's chart, every equation explained; the start's
 * 130.0 Hz and its clang, pure after 2.14 s; turned to its quietest direction,
 * 54.6° and 71 dB down; a soft mallet, pure after 0.69 s; a tap on the clang's
 * node; Russell's two check cases set up; the sound off; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TuningForkPage, TuningForkPreview } from "./tuningfork-page";
import { useTried } from "./tried";

const T = E.tuningfork;
/** The play's line under the controls: the tone and the ear. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes(" dB"))?.textContent ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A template with its placeholders filled. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** A figure tile's number, as the tile shows it. */
const shows = (text: string) => expect(screen.getAllByText(text).length).toBeGreaterThan(0);

/** The fork from the side, its box laid over its view box so a click's place
 *  is a place in the drawing (jsdom lays nothing out). */
async function fork() {
  const view = await screen.findByRole("group", { name: T.view_fork });
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return view;
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the tuning fork's pure tone", () => {
  it("draws the fork from the side and from above, its spectrum and the trick, every equation explained", async () => {
    renderWithProviders(<TuningForkPage />);
    await fork();
    expect(screen.getByRole("img", { name: T.view_field })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    // The start: 130.0 Hz, the clang at 815 Hz, 6.27 times; 2.45 and 0.39 s; pure after 2.14 s.
    shows("130.0");
    shows("815");
    shows("2.45");
    shows("0.39");
    shows("2.14");
    expect(screen.getByText(fill(T.play.times, { ratio: "6.27" }))).toBeInTheDocument();
    expect(status()).toContain(fill(T.play.status.ear, { r: "5.0 cm", turn: "0.0", db: "0.0" }));
    expect(status()).toContain("2.14 s");
    expect(sliderText(T.play.at)).toMatch(/^100\.0\b/);
    expect(screen.getByText(T.model.roots)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
    // Muted until switched on.
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("turns to its quietest direction, 54.6° and 71 dB under the tines' direction", async () => {
    renderWithProviders(<TuningForkPage />);
    await fork();
    press(T.play.quiet);
    await waitFor(() =>
      expect(status()).toContain(fill(T.play.status.ear, { r: "5.0 cm", turn: "54.6", db: "−71.0" })),
    );
    expect(sliderText(T.play.turn)).toMatch(/^54\.6\b/);
  });

  it("struck with the soft mallet, is pure after 0.69 s", async () => {
    renderWithProviders(<TuningForkPage />);
    await fork();
    pick(T.play.mallets.soft);
    await waitFor(() => shows("0.69"));
  });

  it("struck by a tap on the clang's node, keeps only the third to die: pure after 0.62 s", async () => {
    renderWithProviders(<TuningForkPage />);
    const view = await fork();
    // The upper tine at 0.7834 of its 150 units from the yoke at 66.
    act(() => fireEvent.click(view, { clientX: 66 + 0.78344 * 150, clientY: 67 }));
    await waitFor(() => expect(sliderText(T.play.at)).toMatch(/^78\.3\b/));
    shows("0.62");
  });

  it("sets up Russell's two cases: 426 Hz, 5 cm away, turned by 54° and by 90°", async () => {
    renderWithProviders(<TuningForkPage />);
    await fork();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => shows("425.9"));
    expect(sliderText(T.play.length)).toMatch(/^27\.6\b/);
    expect(status()).toContain(fill(T.play.status.ear, { r: "5.0 cm", turn: "54.0", db: "−39.4" }));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(T.play.status.ear, { r: "5.0 cm", turn: "90.0", db: "−5.4" })));
  });

  it("previews the fork from the side, no controls", async () => {
    renderWithProviders(<TuningForkPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_fork })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
