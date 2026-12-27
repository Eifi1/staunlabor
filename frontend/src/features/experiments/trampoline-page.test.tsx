/**
 * The trampoline's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained, open on the last jump with the mat at its deepest; the jumps by hand and by Run; legs that stretch at touchdown
 * instead; the row that ends at the floor; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrampolinePage, TrampolinePreview } from "./trampoline-page";

const X = E.trampoline;
const P = X.play;
/** A line of the catalogue with its values in. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const LAST = fill(P.status.jump, { number: "20", from: "3.23", peak: "9.7", lift: "66", lost: "58", next: "3.30" });
const START = fill(P.status.start, { from: "0.30" });

beforeEach(() => {
  mockExperiments();
});

describe("higher with every jump", () => {
  it("opens on the last jump, three drawings, every equation explained", async () => {
    renderWithProviders(<TrampolinePage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(LAST);
    // The arrow at the deepest point: the hardest push there is in this jump.
    expect(screen.getByText("9.7×")).toBeInTheDocument();
  });

  it("goes through the jumps by hand, from the first highest point to the last", async () => {
    renderWithProviders(<TrampolinePage />);
    await scene();
    setSlider(P.at, 0);
    expect(status()).toContain(START);
    setSlider(P.at, 0.5);
    expect(status()).toContain(
      fill(P.status.jump, { number: "1", from: "0.30", peak: "4.5", lift: "29", lost: "9", next: "0.50" }),
    );
    setSlider(P.at, 20);
    expect(status()).toContain(fill(P.status.end, { number: "20", next: "3.30" }));
  });

  it("loses its height when the legs stretch at touchdown", async () => {
    renderWithProviders(<TrampolinePage />);
    await scene();
    setSlider(P.moment, 0);
    expect(status()).toContain(
      fill(P.status.jump, { number: "20", from: "0.14", peak: "3.0", lift: "2", lost: "2", next: "0.14" }),
    );
  });

  it("ends the row where the mat would touch the floor", async () => {
    renderWithProviders(<TrampolinePage />);
    await scene();
    setSlider(P.stretch, 15);
    expect(status()).toContain(fill(P.status.floor, { number: "6", deep: "1.16" }));
    expect(screen.getByRole("slider", { name: P.at })).toHaveAttribute("max", "6");
  });

  it("runs from the first fall, and goes back to it", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<TrampolinePage />);
      await scene();
      press("Start");
      // Some 1.6 seconds: the first jump takes one.
      for (let k = 0; k < 100; k += 1) act(() => void vi.advanceTimersByTime(16));
      expect(status()).toContain("Jump 2,");
      press(PLAY.restart);
      expect(status()).toContain(START);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the fall from 2 m up, in its first jump", async () => {
    renderWithProviders(<TrampolinePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.first)).toMatch(/^2\.0/);
    expect(status()).toContain(
      fill(P.status.jump, { number: "1", from: "2.00", peak: "8.1", lift: "54", lost: "38", next: "2.16" }),
    );
  });

  it("previews the jumps, no controls", async () => {
    renderWithProviders(<TrampolinePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
