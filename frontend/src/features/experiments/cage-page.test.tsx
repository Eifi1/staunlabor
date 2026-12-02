/**
 * The Faraday cage, its page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): twelve bars letting a quarter in, the
 * closed shell letting nothing in, more bars letting less in, the probe on
 * the arrow keys, the relaxation shown sweep by sweep, the check cases' "Set
 * it up", and every equation explained.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CagePage } from "./cage-page";
import { BARS } from "./simulate/cage";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

const status = (count: number, share: string) =>
  E.cage.play.status_bars.replace("{{count}}", String(count)).replace("{{share}}", share);
const reads = (field: string, share: string) =>
  E.cage.play.probe_reads.replace("{{field}}", field).replace("{{share}}", share);

describe("the Faraday cage", () => {
  it("starts with twelve bars letting a quarter of the field into the middle, every equation explained", async () => {
    renderWithProviders(<CagePage />);
    expect(await screen.findByRole("img", { name: E.cage.view })).toBeInTheDocument();
    expect(screen.getByText(status(12, "25.9"))).toBeInTheDocument();
    // The probe in the middle, at 100 kV/m outside.
    expect(screen.getByText(reads("25.9", "25.9"))).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("lets no field into the closed shell", async () => {
    renderWithProviders(<CagePage />);
    await screen.findByRole("img", { name: E.cage.view });
    fireEvent.click(screen.getByRole("switch", { name: E.cage.play.shell }));
    expect(await screen.findByText(E.cage.play.status_shell)).toBeInTheDocument();
    expect(screen.getByText(reads("0.0", "0.0"))).toBeInTheDocument();
  });

  it("lets in less with more bars, but only about half as much with twice as many", async () => {
    renderWithProviders(<CagePage />);
    await screen.findByRole("img", { name: E.cage.view });
    setSlider(E.cage.play.bars, BARS.indexOf(24));
    expect(await screen.findByText(status(24, "10.5"))).toBeInTheDocument();
    setSlider(E.cage.play.bars, BARS.indexOf(60));
    expect(await screen.findByText(status(60, "1.8"))).toBeInTheDocument();
    expect(sliderText(E.cage.play.bars)).toBe(E.cage.play.bars_value.replace("{{count}}", "60"));
  });

  it("moves the probe out through the bars on the arrow keys, into twice the field", async () => {
    renderWithProviders(<CagePage />);
    await screen.findByRole("img", { name: E.cage.view });
    const probe = screen.getByRole("slider", { name: E.cage.probe });
    fireEvent.click(screen.getByRole("switch", { name: E.cage.play.shell }));
    // To the shell's side facing the field and a little past it: 1.2 m from the middle.
    for (let i = 0; i < 6; i++) fireEvent.keyDown(probe, { key: "ArrowLeft", shiftKey: true });
    expect(await screen.findByText(reads("169.8", "169.8"))).toBeInTheDocument();
  });

  it("shows the relaxation from the outside field everywhere, sweep by sweep", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<CagePage />);
    await screen.findByRole("img", { name: E.cage.view });
    fireEvent.click(screen.getByRole("button", { name: E.cage.play.relax }));
    expect(
      screen.getByText(E.cage.play.sweeping.replace("{{done}}", "0").replace("{{sweeps}}", "500")),
    ).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByText(/^Relaxation: sweep/)).not.toBeInTheDocument();
    expect(screen.getByText(status(12, "25.9"))).toBeInTheDocument();
  });

  it("sets up the closed shell's case and the doubled bars' case", async () => {
    renderWithProviders(<CagePage />);
    await screen.findByRole("img", { name: E.cage.view });
    const setUp = async (index: number) => {
      const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
      expect(buttons).toHaveLength(6);
      fireEvent.click(buttons[index]);
    };
    await setUp(0);
    await waitFor(() => expect(screen.getByRole("switch", { name: E.cage.play.shell })).toBeChecked());
    await setUp(3);
    await waitFor(() => expect(screen.getByRole("switch", { name: E.cage.play.shell })).not.toBeChecked());
    expect(await screen.findByText(status(24, "10.5"))).toBeInTheDocument();
  });
});
