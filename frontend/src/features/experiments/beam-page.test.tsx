/**
 * The bent electron beam's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the bulb with its closed circle,
 * every equation explained, the circle growing with the voltage and leaving
 * the bulb at a low current, the time once round held back until the reader
 * has tried a low and a high voltage, the magnet held to the glass and turned
 * round, the turned bulb's helix, a check case's "Set it up", and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BeamPage, BeamPreview } from "./beam-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, trace, type Tube } from "./simulate/beam";

const W = E.beam;
const TUBE = (fixtures.defaults.beam as { tube: Tube }).tube;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the bent electron beam", () => {
  it("draws the bulb with its closed circle at 200 V and 1.5 A, every equation explained", async () => {
    renderWithProviders(<BeamPage />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(sliderText(W.play.voltage)).toMatch(/^200\b/);
    expect(sliderText(W.play.current)).toMatch(/^1\.50\b/);
    expect(screen.getByText(W.play.status_circle.replace("{{d}}", "8.2"))).toBeInTheDocument();
    for (const value of ["8,388", "1.169", "4.08"]) expect(screen.getByText(value)).toBeInTheDocument();
    // Six in what happens, one in how it is computed, two in the trick, one for each of the six checks.
    expect(legends()).toHaveLength(15);
    expect(screen.getByRole("switch", { name: W.play.magnet })).not.toBeChecked();
  });

  it("draws the beam the port traces: into the gun's back after 220 steps", async () => {
    renderWithProviders(<BeamPage />);
    const view = await screen.findByRole("img", { name: W.view });
    const path = trace(TUBE);
    expect(path.end).toBe("gun");
    expect(path.x_m).toHaveLength(221);
    const lines = view.querySelectorAll("polyline");
    expect(lines.length).toBe(2);
    expect(lines[1].getAttribute("points")?.split(" ")).toHaveLength(221);
  });

  it("grows the circle with the voltage and lets it strike the glass at a low current", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    setSlider(W.play.voltage, "300");
    await waitFor(() => expect(sliderText(W.play.voltage)).toMatch(/^300\b/));
    expect(screen.getByText(W.play.status_circle.replace("{{d}}", "10.0"))).toBeInTheDocument();
    setSlider(W.play.voltage, "200");
    setSlider(W.play.current, "0.5");
    await waitFor(() => expect(sliderText(W.play.current)).toMatch(/^0\.50\b/));
    expect(screen.getByText(W.play.status_open.replace("{{d}}", "24.5"))).toBeInTheDocument();
    setSlider(W.play.current, "0");
    expect(await screen.findByText(W.play.status_straight)).toBeInTheDocument();
  });

  it("holds back the time once round until a circle has been seen at 150 V and at 250 V", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    const verdict = (low: string, high: string) =>
      W.play.verdict.replace("{{low}}", low).replace("{{high}}", high).replace("{{time}}", "30.6");
    expect(screen.queryByText(verdict("150", "250"))).not.toBeInTheDocument();
    expect(screen.queryByText("30.6")).not.toBeInTheDocument();
    setSlider(W.play.voltage, "150");
    await waitFor(() => expect(sliderText(W.play.voltage)).toMatch(/^150\b/));
    expect(screen.queryByText(verdict("150", "250"))).not.toBeInTheDocument();
    setSlider(W.play.voltage, "250");
    expect(await screen.findByText(verdict("150", "250"))).toBeInTheDocument();
    expect(screen.getByText("30.6")).toBeInTheDocument();
    expect(figures({ ...TUBE, voltage_v: 150 }).period_s).toBeCloseTo(
      figures({ ...TUBE, voltage_v: 250 }).period_s!,
      20,
    );
  });

  it("holds the magnet to the glass, north pole first, and turns it round", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    fireEvent.click(screen.getByRole("switch", { name: W.play.magnet }));
    const status = (pole: string) =>
      W.play.status_magnet.replace("{{pole}}", pole).replace("{{gap}}", "1.0").replace("{{mt}}", "1.49");
    expect(await screen.findByText(status(W.play.north_in))).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: W.play.grip })).toHaveAttribute(
      "aria-valuetext",
      W.play.grip_at.replace("{{x}}", "2.0").replace("{{y}}", "\u22125.0"),
    );
    fireEvent.click(screen.getByRole("button", { name: W.play.flip }));
    expect(await screen.findByText(status(W.play.south_in))).toBeInTheDocument();
  });

  it("moves the magnet by the arrow keys, half a centimetre a press, and keeps it in front of the bulb", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    fireEvent.click(screen.getByRole("switch", { name: W.play.magnet }));
    const grip = await screen.findByRole("slider", { name: W.play.grip });
    fireEvent.keyDown(grip, { key: "ArrowUp" });
    await waitFor(() =>
      expect(grip).toHaveAttribute(
        "aria-valuetext",
        W.play.grip_at.replace("{{x}}", "2.0").replace("{{y}}", "\u22124.5"),
      ),
    );
    for (let k = 0; k < 10; k++) fireEvent.keyDown(grip, { key: "ArrowRight", shiftKey: true });
    await waitFor(() => {
      const text = (grip.getAttribute("aria-valuetext") ?? "").replace(/\u2212/g, "-");
      const [x, y] = text.match(/-?\d+(\.\d+)?/g)!.map(Number);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(7.6 + 0.05);
    });
  });

  it("turns the bulb into a helix 4.45 cm a turn at 10°", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    setSlider(W.play.tilt, "10");
    expect(
      await screen.findByText(W.play.status_helix.replace("{{d}}", "8.0").replace("{{p}}", "4.45")),
    ).toBeInTheDocument();
    expect(screen.getByText("4.45")).toBeInTheDocument();
  });

  it("sets the helix's case up: the bulb turned 10°, seen at a slant", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(W.play.tilt)).toMatch(/^10\b/));
    expect(screen.getByRole("radio", { name: W.play.view_side })).toBeChecked();
  });

  it("sets the far magnet's case up: the coils off, the north pole 30 cm off the glass", async () => {
    renderWithProviders(<BeamPage />);
    await screen.findByRole("img", { name: W.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(W.play.current)).toMatch(/^0\.00\b/));
    expect(screen.getByRole("switch", { name: W.play.magnet })).toBeChecked();
    expect(sliderText(W.play.gap)).toMatch(/^30\.0\b/);
  });

  it("draws the preview with its beam and no controls", async () => {
    renderWithProviders(<BeamPreview paused />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
