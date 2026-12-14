/**
 * The compass needles against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the square disc stirred, every
 * equation explained and the answer held back; the answer when asked, near and
 * far; the triangular lattice; the magnet brought on and lifted off from the
 * keyboard; the needles turning as time runs; a check case's "Set it up"; the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CompassPage, CompassPreview } from "./compass-page";
import { useTried } from "./tried";

const C = E.compass;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const disc = (needles: number) => screen.findByRole("group", { name: new RegExp(`: ${needles} compass needles`) });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the compass needles", () => {
  it("stirs the square disc's 197 needles, explains every equation and holds the answer back", async () => {
    renderWithProviders(<CompassPage />);
    expect(await disc(197)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: C.play.lattices.square })).toBeChecked();
    expect(sliderText(C.play.spacing)).toMatch(/^2\.5\b/);
    expect(screen.getByRole("button", { name: C.play.stir })).toBeInTheDocument();
    expect(screen.queryByText(C.numbers.rows_takeover)).not.toBeInTheDocument();
    expect(screen.getAllByText(E.frame.held).length).toBeGreaterThan(0);
    // Three in what happens, four in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(13);
  });

  it("answers when asked: at 2.5 cm a neighbour's 64 µT beat the Earth's 21.5, the rows lie lower up to 3.0 cm", async () => {
    renderWithProviders(<CompassPage />);
    await disc(197);
    showAnswer();
    const near = fill(C.numbers.near_square, { spacing: "2.5", neighbour: "64", earth: "21.5", takeover: "3.0" });
    expect(await screen.findByText(near)).toBeInTheDocument();
    expect(screen.getByText(C.numbers.rows_takeover)).toBeInTheDocument();
    expect(screen.getAllByText("3.0").length).toBeGreaterThan(0);
    expect(screen.getByText("−2.549")).toBeInTheDocument();
  });

  it("puts the needles 6 cm apart, where the Earth wins over the rows", async () => {
    renderWithProviders(<CompassPage />);
    await disc(197);
    setSlider(C.play.spacing, "6");
    await waitFor(() => expect(sliderText(C.play.spacing)).toMatch(/^6\.0\b/));
    showAnswer();
    const far = fill(C.numbers.far_square, { spacing: "6.0", neighbour: "4.6", earth: "21.5", takeover: "3.0" });
    expect(await screen.findByText(far)).toBeInTheDocument();
  });

  it("lays the triangular lattice's 241 needles, a whirl lower than all north up to 2.7 cm", async () => {
    renderWithProviders(<CompassPage />);
    await disc(197);
    const lattices = screen.getByRole("radiogroup", { name: C.play.lattice });
    fireEvent.click(within(lattices).getByRole("radio", { name: C.play.lattices.triangular }));
    expect(await disc(241)).toBeInTheDocument();
    showAnswer();
    const near = fill(C.numbers.near_triangular, { spacing: "2.5", neighbour: "64", earth: "21.5", takeover: "2.7" });
    expect(await screen.findByText(near)).toBeInTheDocument();
    expect(screen.getByText("−2.759")).toBeInTheDocument();
  });

  it("brings the magnet onto the disc with the arrow keys and lifts it off with Escape", async () => {
    renderWithProviders(<CompassPage />);
    await disc(197);
    const magnet = screen.getByRole("slider", { name: C.play.magnet });
    expect(magnet).toHaveAttribute("aria-valuetext", C.play.magnet_off);
    fireEvent.keyDown(magnet, { key: "ArrowRight" });
    expect(magnet).toHaveAttribute("aria-valuetext", fill(C.play.magnet_at, { east: "0.0", north: "0.0" }));
    fireEvent.keyDown(magnet, { key: "ArrowRight" });
    expect(magnet).toHaveAttribute("aria-valuetext", fill(C.play.magnet_at, { east: "1.0", north: "0.0" }));
    expect(screen.getByText(C.play.magnet_status)).toBeInTheDocument();
    fireEvent.keyDown(magnet, { key: "Escape" });
    expect(magnet).toHaveAttribute("aria-valuetext", C.play.magnet_off);
  });

  it("turns the needles as time runs", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<CompassPage />);
    await disc(197);
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText(C.play.turning)).toBeInTheDocument();
  });

  it("sets up the triangular lattice for its check case", async () => {
    renderWithProviders(<CompassPage />);
    await disc(197);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[3]);
    expect(await disc(241)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: C.play.lattices.triangular })).toBeChecked();
  });

  it("draws the preview's disc", async () => {
    renderWithProviders(<CompassPreview paused />);
    expect(await screen.findByRole("img", { name: /: 197 compass needles/ })).toBeInTheDocument();
  });
});
