/**
 * The satellite's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the three drawings, every equation
 * explained; Explorer I at 1° with all its energy; the three bodies to set at
 * once and the shape that hardly tips; the check cases' "Set it up", lying and
 * half way; and the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the play stands
 * still until it is started, so the first moment can be read.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ExplorerPage, ExplorerPreview } from "./explorer-page";
import { timeText, turnedOn } from "./explorer-views";
import { figures } from "./simulate/explorer";
import { useTried } from "./tried";

const X = E.explorer;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line: how far the body has tipped. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.startsWith("After "))?.textContent;
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the satellite that lay down", () => {
  it("draws the body, the chart and the trick, every equation explained, upright by one degree at first", async () => {
    renderWithProviders(<ExplorerPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(X.play.status.lies, { time: "0 min", tilt: "1.0", energy: "100" }));
    expect(sliderText(X.play.slender)).toMatch(/^10\.57/);
    expect(screen.getByText(X.model.drift_numbers)).toBeInTheDocument();
    expect(screen.getByText(X.sweet.numbers)).toBeInTheDocument();
  });

  it("sets Explorer III and the flat can, which rights itself", async () => {
    renderWithProviders(<ExplorerPage />);
    await scene();
    press(X.play.bodies.third);
    await waitFor(() =>
      expect(status()).toBe(fill(X.play.status.lies, { time: "0 min", tilt: "10.0", energy: "100" })),
    );
    press(X.play.bodies.can);
    await waitFor(() =>
      expect(status()).toBe(fill(X.play.status.stands, { time: "0 min", tilt: "40.0", energy: "100" })),
    );
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
  });

  it("says of a body 0.87 times as long as wide that it hardly tips", async () => {
    renderWithProviders(<ExplorerPage />);
    await scene();
    typeIn(X.play.slender, "0.87");
    await waitFor(() => expect(status()).toBe(fill(X.play.status.even, { time: "0 min", tilt: "1.0" })));
  });

  it("sets up the check cases: lying after 150 minutes, and half way at 45°", async () => {
    renderWithProviders(<ExplorerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    const lain = { time: "2.5 h", tilt: "88.4", period: "6.8", energy: "1.4" };
    await waitFor(() => expect(status()).toBe(fill(X.play.status.lain, lain)));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(X.play.status.lies, { time: "2.1 h", tilt: "45.0", energy: "51" })));
  });

  it("previews the body alone", async () => {
    renderWithProviders(<ExplorerPreview paused />);
    await scene();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: X.view_chart })).not.toBeInTheDocument();
  });
});

describe("the satellite's drawing", () => {
  it("turns a long body and a flat one opposite ways about their length, and one lying across not at all", () => {
    const start = { round: 0, turn: 0 };
    const body = { slender: 10.57, spin_hz: 11, tilt_deg: 1, doubles_min: 13.4, minutes: 0 };
    expect(turnedOn(start, figures(body), 0.1).turn).toBeGreaterThan(0);
    expect(turnedOn(start, figures({ ...body, slender: 0.5 }), 0.1).turn).toBeLessThan(0);
    expect(turnedOn(start, figures({ ...body, minutes: 43_200 }), 0.1).turn).toBeCloseTo(0, 9);
  });

  it("writes minutes, then hours, then days", () => {
    expect(timeText(90, "en")).toBe("90 min");
    expect(timeText(150, "en")).toBe("2.5 h");
    expect(timeText(4320, "en")).toBe("3.0 d");
  });
});
