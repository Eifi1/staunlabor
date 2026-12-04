/**
 * The hyperbolic slot: the page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the rod through its hyperbolic
 * slot with 2.0 mm to spare, the answer held back until the axle has turned
 * half a turn, the circular arc the rod would cut 16.1 mm into, the axle
 * turned by hand in the slanted view and the rod slid along the slot
 * front-on, the check cases' "Set it up", and a rod set steep enough for the
 * arc to let it through.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SlotPage } from "./slot-page";
import { useTried } from "./tried";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const S = E.slot;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const pick = (option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: S.play.slot })).getByRole("radio", { name: option }));
const pause = () => {
  const button = screen.queryByRole("button", { name: PLAY.pause });
  if (button) fireEvent.click(button);
};

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** The drawing's pixels one for one, its top left at the box's. */
function oneForOne(view: HTMLElement) {
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view as unknown as SVGSVGElement, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
}

describe("the hyperbolic slot", () => {
  it("draws the rod, the axle and the pane twice and says why a straight rod fits a hyperbola, every equation explained", async () => {
    renderWithProviders(<SlotPage />);
    expect(await screen.findByRole("img", { name: S.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.front })).toBeInTheDocument();
    // The page's rod, 10 cm from the axle, slanted by 40°, 2 cm thick: 23.2 cm
    // out at the pane's edges, the slot bent 14.2 cm round at the waist, 2.0 mm
    // to spare; the arc, 30.2 cm round, 16.1 mm into the pane at 15.8 cm.
    expect(screen.getByText(fill(S.sweet.straight, { waist: "10.0", edge: "23.2" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.sweet.hyperbola, { bend: "14.2", slant: "40" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.sweet.room, { room: "2.0" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.sweet.arc, { radius: "30.2", height: "15.8", depth: "16.1" }))).toBeInTheDocument();
    // Six in the model, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds the verdict back until asked, then says the rod passes with 2.0 mm to spare everywhere", async () => {
    renderWithProviders(<SlotPage />);
    await screen.findByRole("img", { name: S.view });
    pause();
    const verdict = fill(S.play.passes, { room: "2.0" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    expect(screen.queryByText(S.play.room)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(S.play.room)).toBeInTheDocument();
    expect(screen.getByText(S.play.caption)).toBeInTheDocument();
  });

  it("says the rod would stick in the circular arc, cutting 16.1 mm into the pane at 15.8 cm", async () => {
    renderWithProviders(<SlotPage />);
    await screen.findByRole("img", { name: S.view });
    pause();
    pick(S.play.slots.arc);
    showAnswer();
    expect(await screen.findByText(fill(S.play.stuck, { height: "15.8", depth: "16.1" }))).toBeInTheDocument();
    expect(screen.getByText(`${S.play.caption} ${S.play.caption_arc}`)).toBeInTheDocument();
  });

  it("turns the axle as the rod is dragged sideways, and half a turn lets the answer out", async () => {
    renderWithProviders(<SlotPage />);
    const view = await screen.findByRole("img", { name: S.view });
    pause();
    oneForOne(view);
    const rod = view.querySelector(".cursor-grab")!;
    expect(rod).not.toBeNull();
    // 49.5 px a radian: 200 px is past half a turn.
    act(() => {
      fireEvent.pointerDown(rod, { pointerId: 1, clientX: 100, clientY: 100 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 200, clientY: 100 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 300, clientY: 100 });
      fireEvent.pointerUp(view, { pointerId: 1 });
    });
    expect(await screen.findByText(fill(S.play.passes, { room: "2.0" }))).toBeInTheDocument();
  });

  it("slides the rod along the slot front-on: at the waist's height it passes 10.0 cm from the axle", async () => {
    renderWithProviders(<SlotPage />);
    await screen.findByRole("img", { name: S.view });
    pause();
    const front = screen.getByRole("img", { name: S.front });
    oneForOne(front);
    const slot = front.querySelector(".cursor-grab")!;
    expect(slot).not.toBeNull();
    // 500 px a metre from 36 cm above the waist: the waist at 180 px.
    act(() => {
      fireEvent.pointerDown(slot, { pointerId: 1, clientX: 100, clientY: 180 });
      fireEvent.pointerUp(front, { pointerId: 1 });
    });
    await waitFor(() => expect(tile(S.play.out)).toContain("10.0"));
    expect(tile(S.play.height)).toContain("0.0");
  });

  it("sets up the slot's section from its check case: at 45°, 14.1 cm out", async () => {
    renderWithProviders(<SlotPage />);
    await screen.findByRole("img", { name: S.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(tile(S.play.out)).toContain("14.1"));
    expect(tile(S.play.height)).toContain("11.9");
  });

  it("lets a steep thin rod through even the circular arc", async () => {
    renderWithProviders(<SlotPage />);
    await screen.findByRole("img", { name: S.view });
    setSlider(S.change.distance, "15");
    setSlider(S.change.slant, "15");
    setSlider(S.change.thickness, "0.5");
    expect(await screen.findByText(fill(S.sweet.arc_fits, { radius: "219.6", room: "1.8" }))).toBeInTheDocument();
    pause();
    pick(S.play.slots.arc);
    showAnswer();
    expect(await screen.findByText(fill(S.play.squeezes, { room: "1.8" }))).toBeInTheDocument();
  });

  it("redraws the slot for a flatter rod", async () => {
    renderWithProviders(<SlotPage />);
    await screen.findByRole("img", { name: S.view });
    setSlider(S.change.slant, "30");
    expect(await screen.findByText(fill(S.sweet.straight, { waist: "10.0", edge: "17.6" }))).toBeInTheDocument();
  });
});
