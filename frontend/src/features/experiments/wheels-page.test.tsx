/**
 * Square wheels' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the square level on its bumps, the
 * answer held back until the tricycle has gone a bump, the bob on flat ground,
 * the triangle that sticks, the tricycle pushed by hand, and the check cases'
 * "Set it up".
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WheelsPage } from "./wheels-page";
import { useTried } from "./tried";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const W = E.wheels;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const pick = (group: string, option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: option }));
const pause = () => {
  const button = screen.queryByRole("button", { name: PLAY.pause });
  if (button) fireEvent.click(button);
};

describe("square wheels", () => {
  it("draws the tricycle on its bumps and says why it rides level, every equation explained", async () => {
    renderWithProviders(<WheelsPage />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    // The page's square: 20 cm to a side's middle, 28.3 cm to a corner, so a
    // bob of 8.3 cm on flat ground; bumps 8.3 cm high and 35.3 cm long, their
    // arc a side's 40 cm; the triangle's corner 1.9 cm into the next bump.
    expect(screen.getByText(fill(W.sweet.reach, { inradius: "20.0", corner: "28.3", bob: "8.3" }))).toBeInTheDocument();
    expect(screen.getByText(fill(W.sweet.road, { height: "8.3", length: "35.3", arc: "40.0" }))).toBeInTheDocument();
    expect(screen.getByText(fill(W.sweet.same, { cut: "1.9" }))).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds the axle's level back until asked, then says it stays 28.3 cm above the valleys", async () => {
    renderWithProviders(<WheelsPage />);
    await screen.findByRole("img", { name: W.view });
    pause();
    expect(screen.queryByText(fill(W.play.level, { height: "28.3" }))).not.toBeInTheDocument();
    expect(screen.queryByText(W.play.bob)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(fill(W.play.level, { height: "28.3" }))).toBeInTheDocument();
    expect(screen.getByText(W.play.bob)).toBeInTheDocument();
  });

  it("bobs by 8.3 cm with every side on flat ground", async () => {
    renderWithProviders(<WheelsPage />);
    await screen.findByRole("img", { name: W.view });
    pick(W.play.road, W.play.roads.flat);
    await screen.findByRole("img", { name: W.view });
    pause();
    showAnswer();
    expect(await screen.findByText(fill(W.play.bobs, { bob: "8.3" }))).toBeInTheDocument();
  });

  it("says the triangle sticks, its corner 1.9 cm deep in the next bump, and fits nowhere else in the list", async () => {
    renderWithProviders(<WheelsPage />);
    await screen.findByRole("img", { name: W.view });
    pick(W.play.wheel, W.play.shapes.triangle);
    expect(await screen.findByText(fill(W.play.stuck, { cut: "1.9" }))).toBeInTheDocument();
    expect(screen.getByText(W.play.cut)).toBeInTheDocument();
    // Its axle would ride level, at its corners' 40 cm – were it not stuck.
    const show = screen.queryByRole("button", { name: E.frame.show });
    if (show) fireEvent.click(show);
    expect(screen.getByText(fill(W.play.level_stuck, { height: "40.0" }))).toBeInTheDocument();
    // On flat ground it stands on its corners and cuts nothing.
    pick(W.play.road, W.play.roads.flat);
    await waitFor(() => expect(screen.queryByText(fill(W.play.stuck, { cut: "1.9" }))).not.toBeInTheDocument());
    pick(W.play.wheel, W.play.shapes.hexagon);
    pick(W.play.road, W.play.roads.catenary);
    await waitFor(() => expect(screen.queryByText(W.play.cut)).not.toBeInTheDocument());
  });

  it("takes the tricycle by mouse or finger, and a bump's ride lets the answer out", async () => {
    renderWithProviders(<WheelsPage />);
    const view = await screen.findByRole("img", { name: W.view });
    pause();
    // The drawing's pixels one for one, its top left at the box's.
    const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
    const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
    vi.spyOn(view as unknown as SVGSVGElement, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
    const trike = view.querySelector("g.cursor-grab")!;
    expect(trike).not.toBeNull();
    // 180 px a metre: half a metre on.
    act(() => {
      fireEvent.pointerDown(trike, { pointerId: 1, clientX: 300, clientY: 100 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 345, clientY: 100 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 390, clientY: 100 });
      fireEvent.pointerUp(view, { pointerId: 1 });
    });
    expect(await screen.findByText(fill(W.play.level, { height: "28.3" }))).toBeInTheDocument();
  });

  it("sets up the flat ground and the triangle where it sticks deepest", async () => {
    renderWithProviders(<WheelsPage />);
    await screen.findByRole("img", { name: W.view });
    const setUp = async (index: number) => {
      const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
      expect(buttons).toHaveLength(6);
      act(() => fireEvent.click(buttons[index]));
    };
    await setUp(3);
    await waitFor(() =>
      expect(
        within(screen.getByRole("radiogroup", { name: W.play.road })).getByRole("radio", { name: W.play.roads.flat }),
      ).toBeChecked(),
    );
    await setUp(5);
    expect(await screen.findByText(fill(W.play.stuck, { cut: "1.9" }))).toBeInTheDocument();
    expect(
      within(screen.getByRole("radiogroup", { name: W.play.wheel })).getByRole("radio", {
        name: W.play.shapes.triangle,
      }),
    ).toBeChecked();
    // Held where the corner is deepest: the cut there is the deepest cut.
    expect(screen.getByRole("button", { name: PLAY.run })).toBeInTheDocument();
  });

  it("grows the bumps with the wheel", async () => {
    renderWithProviders(<WheelsPage />);
    await screen.findByRole("img", { name: W.view });
    setSlider(W.change.inradius, "10");
    expect(
      await screen.findByText(fill(W.sweet.road, { height: "4.1", length: "17.6", arc: "20.0" })),
    ).toBeInTheDocument();
  });
});
