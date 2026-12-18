/**
 * The sounding bars' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the bar from the side, the run, the
 * spectrum and the trick's chart, every equation explained; the start's
 * 595.3 Hz and its overtones at 2.76 and 5.40 times, the second silent in the
 * middle; an octave up at 28.28 cm; carved like a marimba, 299.5 Hz and 1 : 4;
 * a tap on the fundamental's node; a tap on a bar of the run; the ball let go;
 * Murata's arched bar set up; the sound off; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { XylophonePage, XylophonePreview } from "./xylophone-page";
import { useTried } from "./tried";

const X = E.xylophone;
/** The play's line under the controls. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => text.includes(" Hz") || text === X.play.status.rolling) ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A template with its placeholders filled. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** A figure tile's number, as the tile shows it. */
const shows = (text: string) => expect(screen.getAllByText(text).length).toBeGreaterThan(0);

/** A view whose box is laid over its view box, so a click's place is a place
 *  in the drawing (jsdom lays nothing out). */
async function view(name: string) {
  const found = await screen.findByRole("group", { name });
  const [, , w, h] = found.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(found, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return found;
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the sounding bars", () => {
  it("draws the bar, the run, its spectrum and the trick, every equation explained", async () => {
    renderWithProviders(<XylophonePage />);
    await view(X.view_bar);
    expect(screen.getByRole("group", { name: X.view_run })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    // The start: 595.3 Hz, its overtones 1,641 and 3,217 Hz (the English separators); an octave up at 28.28 cm.
    shows("595.3");
    shows("1,641");
    shows("3,217");
    shows("28.28");
    shows("22.4");
    shows("0.210");
    shows("1.62");
    expect(status()).toBe(fill(X.play.status.middle, { hz: "595.3", second: "2.76", third: "5.40" }));
    expect(screen.getByText(fill(X.play.times, { ratio: "2.76" }))).toBeInTheDocument();
    expect(sliderText(X.play.length)).toMatch(/^40\.0\b/);
    expect(screen.getByText(X.model.roots)).toBeInTheDocument();
    expect(screen.getByText(X.sweet.numbers)).toBeInTheDocument();
    // Muted until switched on.
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("an octave up takes 28.28 cm, not half the length", async () => {
    renderWithProviders(<XylophonePage />);
    await view(X.view_bar);
    press(X.play.octave);
    await waitFor(() => shows("1,190.6"));
    expect(sliderText(X.play.length)).toMatch(/^28\.3\b/);
  });

  it("carved like a marimba, sounds at 299.5 Hz with its second tone at 4 times", async () => {
    renderWithProviders(<XylophonePage />);
    await view(X.view_bar);
    press(X.play.tune_marimba);
    await waitFor(() => shows("299.5"));
    expect(screen.getByText(fill(X.play.times, { ratio: "4.00" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.play.times, { ratio: "9.00" }))).toBeInTheDocument();
    expect(sliderText(X.play.depth)).toMatch(/^52\.8\b/);
    press(X.play.uncut);
    await waitFor(() => shows("595.3"));
  });

  it("struck by a tap on the fundamental's node, says where it was struck", async () => {
    renderWithProviders(<XylophonePage />);
    const bar = await view(X.view_bar);
    // 40 cm of the 60 the view draws over 280 units, from 20: the node at 0.2242 of it.
    act(() => fireEvent.click(bar, { clientX: 20 + 0.22416 * 0.4 * (280 / 0.6), clientY: 100 }));
    await waitFor(() => expect(sliderText(X.play.at)).toMatch(/^22\.4\b/));
    expect(status()).toBe(fill(X.play.status.bar, { at: "22.4", hz: "595.3", second: "2.76", third: "5.40" }));
  });

  it("sets a bar of the run a step higher by a tap, and lets the ball go", async () => {
    renderWithProviders(<XylophonePage />);
    const run = await view(X.view_run);
    expect(within(run).getAllByText("2")).toHaveLength(1);
    // The first bar, 6 cm down the run from 14 at 320 units a metre.
    act(() => fireEvent.click(run, { clientX: 14 + 0.06 * 320, clientY: 100 }));
    await waitFor(() => expect(within(run).getAllByText("2")).toHaveLength(2));
    press(X.play.tunes.jacques);
    await waitFor(() => expect(within(run).getAllByText("1")).toHaveLength(4));
    press(X.play.roll);
    await waitFor(() => expect(status()).toBe(X.play.status.rolling));
  });

  it("sets up Murata's arched bar: 30 cm, cut 50 % deep, at 521.9 Hz", async () => {
    renderWithProviders(<XylophonePage />);
    await view(X.view_bar);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => shows("521.9"));
    expect(sliderText(X.play.length)).toMatch(/^30\.0\b/);
    expect(sliderText(X.play.depth)).toMatch(/^50\.0\b/);
  });

  it("previews the run, no controls", async () => {
    renderWithProviders(<XylophonePreview paused />);
    expect(await screen.findByRole("img", { name: X.view_run })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
