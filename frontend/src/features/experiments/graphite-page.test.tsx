/**
 * Floating over graphite against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the cube lying at the start, the window
 * held back and every equation explained; lowered, it floats, then shoots up to
 * the lid and the window is out; stuck, it lets go only well above where it
 * jumped; without a diamagnet it never floats; the 1 mm steps; a check case's
 * "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GraphitePage, GraphitePreview } from "./graphite-page";
import { useTried } from "./tried";

const S = E.graphite;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{{${key}}}`).join(value), text);
const lies = (pull: string, push: string) => fill(S.play.status.lies, { pull, push, weight: "9.19" });
const floats = (gap: string) => fill(S.play.status.floats, { gap, weight: "9.19" });
const sticks = (pull: string) => fill(S.play.status.sticks, { pull, weight: "9.19" });
const whole = () => screen.findByRole("img", { name: /^The ring / });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("floating over graphite", () => {
  it("starts with the cube lying under the ring at 160 mm, the window held back, every equation explained", async () => {
    renderWithProviders(<GraphitePage />);
    expect(await whole()).toHaveAttribute(
      "aria-label",
      fill(S.view.label_whole, { ring: "160.0", state: S.view.states.lies }),
    );
    expect(screen.getByText(lies("2.60", "3.61"))).toBeInTheDocument();
    expect(sliderText(S.play.ring)).toMatch(/^160\.0\b/);
    expect(sliderText(S.play.edge)).toMatch(/^5\.0\b/);
    expect(screen.getByRole("radio", { name: S.play.floors.pyrolytic })).toBeChecked();
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    expect(screen.queryByText(S.window.says)).not.toBeInTheDocument();
    // Six in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(screen.getByText(S.model.graphite_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("lowered, the cube floats 0.20 mm up at 120 mm, shoots to the lid at 110 mm, and the window is out", async () => {
    renderWithProviders(<GraphitePage />);
    await whole();
    setSlider(S.play.ring, "120");
    expect(await screen.findByText(floats("0.20"))).toBeInTheDocument();
    for (const figure of ["6.56", "2.64", "2.55", "10.0", "1.16"]) {
      expect(screen.getAllByText(figure).length, figure).toBeGreaterThan(0);
    }
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    setSlider(S.play.ring, "110");
    expect(await screen.findByText(sticks("12.55"))).toBeInTheDocument();
    // Tried: it floated and left the window; the window is 16.24 mm wide, from 110.06 to 126.30 mm.
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
    expect(screen.getByText(S.window.says)).toBeInTheDocument();
    for (const figure of ["16.24", "126.30", "110.06", "2.25", "121.65"]) {
      expect(screen.getAllByText(figure).length, figure).toBeGreaterThan(0);
    }
  });

  it("stuck to the lid, holds there at 121.5 mm and drops back to float at 122 mm", async () => {
    renderWithProviders(<GraphitePage />);
    await whole();
    setSlider(S.play.ring, "110");
    expect(await screen.findByText(sticks("12.55"))).toBeInTheDocument();
    setSlider(S.play.ring, "121.5");
    expect(await screen.findByText(sticks("9.23"))).toBeInTheDocument();
    setSlider(S.play.ring, "122");
    expect(await screen.findByText(floats("0.13"))).toBeInTheDocument();
  });

  it("without a diamagnet never floats: it lies at 107 mm and sticks at 106 mm", async () => {
    renderWithProviders(<GraphitePage />);
    await whole();
    const floors = screen.getByRole("radiogroup", { name: S.play.floor });
    fireEvent.click(within(floors).getByRole("radio", { name: S.play.floors.none }));
    setSlider(S.play.ring, "107");
    expect(await screen.findByText(lies("9.11", "0.00"))).toBeInTheDocument();
    setSlider(S.play.ring, "106");
    expect(await screen.findByText(sticks("14.00"))).toBeInTheDocument();
    // Lying, then stuck, it never floated: the answer is still held.
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(S.window.says)).toBeInTheDocument();
  });

  it("moves the ring a millimetre at a time", async () => {
    renderWithProviders(<GraphitePage />);
    await whole();
    fireEvent.click(screen.getByRole("button", { name: S.play.lower }));
    expect(await screen.findByText(lies("2.65", "3.61"))).toBeInTheDocument();
    expect(sliderText(S.play.ring)).toMatch(/^159\.0\b/);
    fireEvent.click(screen.getByRole("button", { name: S.play.higher }));
    expect(await screen.findByText(lies("2.60", "3.61"))).toBeInTheDocument();
  });

  it("sets up the bounce's case, the ring at 115 mm and the cube 0.52 mm up, and none for the frog", async () => {
    renderWithProviders(<GraphitePage />);
    await whole();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(screen.getByText(floats("0.52"))).toBeInTheDocument());
    expect(screen.getAllByText("7.4").length).toBeGreaterThan(0);
  });

  it("draws the preview's box", async () => {
    renderWithProviders(<GraphitePreview paused />);
    expect(await screen.findByRole("img", { name: /^The box: / })).toBeInTheDocument();
  });
});
