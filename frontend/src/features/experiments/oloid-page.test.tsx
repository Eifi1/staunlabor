/**
 * The oloid: the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the skin a ball's, the centre going
 * up and down, the answer held back until a whole round has touched the
 * floor, the two-circle roller that keeps its centre level, the body dragged
 * by hand, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OloidPage } from "./oloid-page";
import { useTried } from "./tried";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const O = E.oloid;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const bodies = () => screen.getByRole("radiogroup", { name: O.play.body });
const pick = (option: string) => fireEvent.click(within(bodies()).getByRole("radio", { name: option }));
const pause = () => {
  const button = screen.queryByRole("button", { name: PLAY.pause });
  if (button) fireEvent.click(button);
};

describe("the oloid", () => {
  it("draws the body on the floor and says why its skin is a ball's, every equation explained", async () => {
    renderWithProviders(<OloidPage />);
    expect(await screen.findByRole("img", { name: O.view })).toBeInTheDocument();
    // Circles of 10 cm: a segment of 17.3 cm, the skin 1256.6 cm², 4π·r²;
    // 3052.4 cm³ inside, 72.9 % of the ball's 4188.8 cm³; the centre from
    // 7.07 to 7.50 cm, 4.3 mm up and down; a round 48.4 cm on, 5.6 cm aside.
    expect(screen.getByText(fill(O.sweet.skin, { line: "17.3", area: "1,256.6", radius: "10.0" }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(O.sweet.volume, { volume: "3,052.4", share: "72.9", sphere: "4,188.8" })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(O.sweet.centre, { high: "7.50", low: "7.07", bob: "4.3" }))).toBeInTheDocument();
    expect(screen.getByText(fill(O.sweet.way, { advance: "48.4", meander: "5.6" }))).toBeInTheDocument();
    // The two-circle roller at 7.07 cm, its segments 20.0 to 22.0 cm, its skin 1392.4 cm².
    expect(
      screen.getByText(
        fill(O.sweet.two, { level: "7.07", low: "20.0", high: "22.0", area: "1,392.4", sphere: "1,256.6" }),
      ),
    ).toBeInTheDocument();
    // Six in the model, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("holds the verdict back until asked, then says the skin is a ball's and the centre bobs 4.3 mm", async () => {
    renderWithProviders(<OloidPage />);
    await screen.findByRole("img", { name: O.view });
    pause();
    const verdict = fill(O.play.whole, { area: "1,256.6", radius: "10.0", bob: "4.3" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    expect(screen.queryByText(O.play.bob)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(O.play.bob)).toBeInTheDocument();
    expect(screen.getByText(O.play.caption)).toBeInTheDocument();
  });

  it("keeps the two-circle roller's centre at 7.07 cm and names its shortest and longest segment", async () => {
    renderWithProviders(<OloidPage />);
    await screen.findByRole("img", { name: O.view });
    pick(O.play.shapes.two_circle);
    await screen.findByRole("img", { name: O.view });
    pause();
    showAnswer();
    expect(await screen.findByText(fill(O.play.level, { area: "1,392.4", height: "7.07" }))).toBeInTheDocument();
    expect(screen.getByText(O.figures.line_low)).toBeInTheDocument();
    expect(screen.getByText(O.figures.line_high)).toBeInTheDocument();
    pick(O.play.shapes.oloid);
    await waitFor(() => expect(screen.queryByText(O.figures.line_high)).not.toBeInTheDocument());
    expect(screen.getByText(O.figures.line)).toBeInTheDocument();
  });

  it("takes the body by mouse or finger, and a whole round's drag lets the answer out", async () => {
    renderWithProviders(<OloidPage />);
    const view = await screen.findByRole("img", { name: O.view });
    pause();
    // The drawing's pixels one for one, its top left at the box's.
    const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
    const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
    vi.spyOn(view as unknown as SVGSVGElement, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
    const body = view.querySelector("g.cursor-grab")!;
    expect(body).not.toBeNull();
    // 549.6 px a metre: 327 px are 59 cm on, more than a round's 48.4 cm.
    act(() => {
      fireEvent.pointerDown(body, { pointerId: 1, clientX: 118, clientY: 150 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 280, clientY: 150 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 445, clientY: 150 });
      fireEvent.pointerUp(view, { pointerId: 1 });
    });
    expect(
      await screen.findByText(fill(O.play.whole, { area: "1,256.6", radius: "10.0", bob: "4.3" })),
    ).toBeInTheDocument();
  });

  it("sets up the two-circle roller from its check case", async () => {
    renderWithProviders(<OloidPage />);
    await screen.findByRole("img", { name: O.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(within(bodies()).getByRole("radio", { name: O.play.shapes.two_circle })).toBeChecked());
  });

  it("makes the circles larger and the skin with them", async () => {
    renderWithProviders(<OloidPage />);
    await screen.findByRole("img", { name: O.view });
    setSlider(O.change.radius, "15");
    // 4π·(15 cm)² = 2827.4 cm².
    expect(
      await screen.findByText(fill(O.sweet.skin, { line: "26.0", area: "2,827.4", radius: "15.0" })),
    ).toBeInTheDocument();
  });
});
