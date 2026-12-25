/**
 * The defibrillator's page against the engine's defaults (`src/test/experiments.ts`): the tissue, both charts and the
 * trick's drawing, every equation explained; the jolt of 80 % that silences the whirl, after which the pacemaker beats;
 * the one of 30 % that does not; the silence without a pacemaker; the check cases' "Set it up"; and the preview. Frames
 * are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DefibPage, DefibPreview } from "./defib-page";
import { useTried } from "./tried";

const D = E.defib;
const S = D.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const tissue = () => screen.findByRole("img", { name: D.view_tissue });
/** A tile's text: its label and its number. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

/** Plays `seconds` of the page, 50 ms a frame: a quarter of a time unit each. */
let frames: FrameRequestCallback[] = [];
let now = 0;
function passSeconds(seconds: number) {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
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

describe("the jolt that stops the chaos", () => {
  it("draws the whirling tissue, both charts and the trick, every equation explained", async () => {
    renderWithProviders(<DefibPage />);
    expect(await tissue()).toBeInTheDocument();
    for (const name of [D.view_share, D.view_pulse, D.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.whirl);
    expect(tile(D.play.peak)).toContain("21.7");
    expect(tile(D.play.given)).toContain("142.5");
    expect(screen.queryAllByTestId("jolt")).toHaveLength(0);
  });

  it("falls silent after a jolt of 80 %, and the pacemaker beats again", async () => {
    renderWithProviders(<DefibPage />);
    await tissue();
    press(D.play.strike);
    await says(fill(S.jolt, { s: "80" }));
    expect(screen.getAllByTestId("jolt")).toHaveLength(1);
    passSeconds(1.5);
    await says(S.silent);
    passSeconds(3.5);
    await says(S.beat);
  });

  it("whirls on after a jolt of 30 %", async () => {
    renderWithProviders(<DefibPage />);
    await tissue();
    setSlider(D.play.strength, "30");
    press(D.play.strike);
    passSeconds(3);
    await says(fill(S.left, { s: "30" }));
  });

  it("stays silent without a pacemaker, however often it is jolted", async () => {
    renderWithProviders(<DefibPage />);
    await tissue();
    pick(D.play.pacemaker_off);
    await says(S.whirl_off);
    press(D.play.strike);
    passSeconds(6);
    await says(S.flat);
    press(D.play.strike);
    await says(fill(S.jolt, { s: "80" }));
    passSeconds(6);
    await says(S.flat);
  });

  it("sets up the textbook's box: 10,000 volts", async () => {
    renderWithProviders(<DefibPage />);
    await tissue();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(tile(D.play.voltage)).toContain("10,000"));
    expect(tile(D.play.peak)).toContain("10.0");
  });

  it("previews the tissue, no controls", async () => {
    renderWithProviders(<DefibPreview paused />);
    expect(await tissue()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
