/**
 * The heartbeats' page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the years run
 * to the end of both lives and again from the birth; another animal, a typed time; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BillionbeatsPage, BillionbeatsPreview } from "./billionbeats-page";

const X = E.billionbeats;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const race = () => screen.findByRole("img", { name: X.view_race });
const restart = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const choose = (label: string, name: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: label }), { target: { value: name } }));
const PAIR = { one: X.who.shrew, other: X.who.bluewhale };
const BORN = { ...PAIR, rate_one: "835", rate_other: "13" };
const DONE = { ...PAIR, beats_one: "1.41", beats_other: "0.75", rates: "64", totals: "1.9" };

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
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

describe("a billion heartbeats", () => {
  it("draws the two lives, the mammals and the laws, every equation explained", async () => {
    renderWithProviders(<BillionbeatsPage />);
    expect(await race()).toBeInTheDocument();
    for (const name of [X.view_herd, X.view_laws]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready, BORN);
  });

  it("runs both lives to their end, and again from the birth", async () => {
    renderWithProviders(<BillionbeatsPage />);
    await race();
    restart();
    passSeconds(15);
    await says(S.done, DONE);
    restart();
    passSeconds(15);
    await says(S.done, DONE);
  }, 180_000);

  it("stops at a time set by hand, with both alive and with one life over", async () => {
    renderWithProviders(<BillionbeatsPage />);
    await race();
    setSlider(X.play.years, "3");
    await says(S.alive, { ...PAIR, years: "3.0", beats_one: "1.32", beats_other: "0.02" });
    setSlider(X.play.years, "50");
    await says(S.one_over, { ...PAIR, years: "50.0", beats_one: "1.41", beats_other: "0.34" });
  });

  it("stops for the hand in the year's field, so that a number half typed stays", async () => {
    renderWithProviders(<BillionbeatsPage />);
    await race();
    restart();
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${X.play.years}`) });
    act(() => fireEvent.focus(field));
    act(() => fireEvent.change(field, { target: { value: "3" } }));
    passSeconds(1);
    expect(field).toHaveValue("3");
  }, 60_000);

  it("puts another animal in, born anew, and names the shorter life first", async () => {
    renderWithProviders(<BillionbeatsPage />);
    await race();
    setSlider(X.play.years, "50");
    choose(X.play.one, "human");
    await says(S.ready, { one: X.who.bluewhale, other: X.who.human, rate_one: "13", rate_other: "65" });
    // Nobody races against itself.
    expect(screen.getAllByRole("option", { name: X.who.human })).toHaveLength(1);
  });

  it("sets up the check cases at the end of both lives", async () => {
    renderWithProviders(<BillionbeatsPage />);
    await race();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const human = { one: X.who.shrew, other: X.who.human, beats_one: "1.41", beats_other: "4.19" };
    await says(S.done, { ...human, rates: "13", totals: "3.0" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.done, DONE);
  });

  it("previews the two lives alone, no controls", async () => {
    renderWithProviders(<BillionbeatsPreview paused />);
    expect(await race()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
