/**
 * Moiré's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the exhibit's bands as it starts, closing up
 * as the sheet turns and gone with the sheets alike, the answer to how far
 * they run held back until the sheet is slid, the predicted bands, the knob
 * and the grip, and the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoirePage } from "./moire-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const bands = (spacing: string) => E.moire.play.status_bands.replace("{{spacing}}", spacing);

/** The drawing's units a pixel each, its top left at the box's, so a pointer lands where the drawing says. */
async function drawing() {
  const view = await screen.findByRole("img", { name: E.moire.view });
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return view;
}

describe("moiré", () => {
  it("starts with dark bands 11.5 mm apart, nearly across the lines, every equation explained", async () => {
    renderWithProviders(<MoirePage />);
    expect(await screen.findByRole("img", { name: E.moire.view })).toBeInTheDocument();
    expect(screen.getByText(bands("11.5"))).toBeInTheDocument();
    expect(screen.queryByText(E.moire.play.narrow)).not.toBeInTheDocument();
    // Five in the model, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("closes the bands up as the sheet turns further, has none with the sheets alike, and says when they are no broader than the lines", async () => {
    renderWithProviders(<MoirePage />);
    await screen.findByRole("img", { name: E.moire.view });
    setSlider(E.moire.play.angle, "6");
    expect(await screen.findByText(bands("9.6"))).toBeInTheDocument();
    setSlider(E.moire.play.angle, "1");
    expect(await screen.findByText(bands("57.3"))).toBeInTheDocument();
    setSlider(E.moire.play.angle, "0");
    expect(await screen.findByText(E.moire.play.status_none)).toBeInTheDocument();
    setSlider(E.moire.play.angle, "20");
    expect(await screen.findByText(bands("2.9"))).toBeInTheDocument();
    expect(screen.getByText(E.moire.play.narrow)).toBeInTheDocument();
  });

  it("holds back how far the bands run until the sheet is slid: a whole band, 11.5 times as far", async () => {
    renderWithProviders(<MoirePage />);
    await screen.findByRole("img", { name: E.moire.view });
    const answer = E.moire.play.speedup
      .replace("{{line}}", "1.00")
      .replace("{{spacing}}", "11.5")
      .replace("{{speedup}}", "11.5");
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    setSlider(E.moire.play.slide, "1");
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(sliderText(E.moire.play.slide)).toMatch(/^1\.00\b/);
    fireEvent.click(screen.getByRole("button", { name: E.moire.play.back }));
    await waitFor(() => expect(sliderText(E.moire.play.slide)).toMatch(/^0\.00\b/));
    // Parallel sheets of 1 and 1.25 mm: bands every 5 mm, 4 times as far as the sheet.
    setSlider(E.moire.play.angle, "0");
    setSlider(E.moire.change.top, "1.25");
    expect(await screen.findByText(bands("5.0"))).toBeInTheDocument();
    const parallel = E.moire.play.speedup
      .replace("{{line}}", "1.25")
      .replace("{{spacing}}", "5.0")
      .replace("{{speedup}}", "4.0");
    expect(screen.getByText(parallel)).toBeInTheDocument();
  });

  it("marks the predicted dark bands when asked, four across the disc at the exhibit's turn", async () => {
    renderWithProviders(<MoirePage />);
    await screen.findByRole("img", { name: E.moire.view });
    expect(screen.queryByTestId("moire-bands")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: E.moire.play.predicted }));
    const marked = await screen.findByTestId("moire-bands");
    expect(marked.querySelectorAll("line")).toHaveLength(4);
  });

  it("turns the top sheet at its knob and slides it at its grip", async () => {
    renderWithProviders(<MoirePage />);
    const view = await drawing();
    // The knob to 10° counter-clockwise, a radius of 160 from the middle.
    const rad = (10 * Math.PI) / 180;
    fireEvent.pointerDown(screen.getByTestId("moire-knob"), { pointerId: 1, clientX: 206, clientY: 61 });
    fireEvent.pointerMove(view, {
      pointerId: 1,
      clientX: 220 - 160 * Math.sin(rad),
      clientY: 220 - 160 * Math.cos(rad),
    });
    fireEvent.pointerUp(view, { pointerId: 1 });
    await waitFor(() => expect(sliderText(E.moire.play.angle)).toMatch(/^10\.0\b/));
    // The grip a millimetre, ten units, along the sheet's own normal.
    const again = await drawing();
    fireEvent.pointerDown(screen.getByTestId("moire-grip"), { pointerId: 2, clientX: 220, clientY: 220 });
    fireEvent.pointerMove(again, {
      pointerId: 2,
      clientX: 220 + 10 * Math.cos(rad),
      clientY: 220 - 10 * Math.sin(rad),
    });
    fireEvent.pointerUp(again, { pointerId: 2 });
    await waitFor(() => expect(sliderText(E.moire.play.slide)).toMatch(/^1\.00\b/));
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
  });

  it("sets up the parallel sheets of 1 and 1.05 mm and the beat of 1000 and 800 lines a metre", async () => {
    renderWithProviders(<MoirePage />);
    await screen.findByRole("img", { name: E.moire.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[1]);
    expect(await screen.findByText(bands("21.0"))).toBeInTheDocument();
    expect(sliderText(E.moire.change.top)).toMatch(/^1\.05\b/);
    expect(sliderText(E.moire.play.angle)).toMatch(/^0\.0\b/);
    fireEvent.click(buttons[4]);
    expect(await screen.findByText(bands("5.0"))).toBeInTheDocument();
    expect(sliderText(E.moire.change.top)).toMatch(/^1\.25\b/);
  });
});
