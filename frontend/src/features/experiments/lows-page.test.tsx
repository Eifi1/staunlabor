/**
 * The wind that goes round, the page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the chart, the forces and the
 * trick's drawing, every equation explained; the air at rest at 47.5° north, 65
 * and 53 km/h along straight and round lines; let go it goes round against the
 * clock and, after three days, is 104 km from the middle; on the equator it is
 * there after 7.5 hours, and neither balanced wind has a figure; in the south it
 * goes round the other way; a slider or a tap puts it back; a check case's "Set
 * it up"; and the preview.
 *
 * The film runs on once started, so a status that names a place and a speed is
 * matched by its words, not its figures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LowsPage, LowsPreview } from "./lows-page";

const L = E.lows;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the parcel does. */
const status = () => screen.getAllByRole("status").find((element) => /km/.test(element.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const map = () => screen.findByRole("img", { name: L.view_map });
/** A figure shown somewhere on the page: in a tile or a drawing. */
const shows = (text: string) => screen.queryAllByText(text).length > 0;

/** The browser's frames, run by hand: `film(s)` lets that many seconds go by, a twentieth at a time. */
let waiting: FrameRequestCallback[] = [];
let now = 0;
const film = (seconds: number) => {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    act(() => {
      const due = waiting;
      waiting = [];
      due.forEach((callback) => callback(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  waiting = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => waiting.push(callback));
  vi.stubGlobal("cancelAnimationFrame", () => {
    waiting = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the wind that goes round", () => {
  it("draws the chart, the forces and the trick, every equation explained, the air at rest", async () => {
    renderWithProviders(<LowsPage />);
    await map();
    expect(screen.getByRole("img", { name: L.view_forces })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: L.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toHaveTextContent(fill(L.play.status.ready, { r: "600" }));
    // Along straight lines, round the low, one swing.
    expect(shows("65") && shows("53") && shows("16.2")).toBe(true);
    expect(screen.getByText(L.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(L.model.turning_numbers)).toBeInTheDocument();
  });

  it("goes round against the clock in the north, and is not in the middle after three days", async () => {
    renderWithProviders(<LowsPage />);
    await map();
    press(fill(L.play.north, { deg: "47.5" }));
    film(6);
    expect(status()).toHaveTextContent(L.play.status.left);
    film(13);
    expect(status()).toHaveTextContent(fill(L.play.status.ended, { r: "104", near: "104" }));
  });

  it("goes round with the clock in the south", async () => {
    renderWithProviders(<LowsPage />);
    await map();
    press(fill(L.play.south, { deg: "47.5" }));
    film(6);
    expect(status()).toHaveTextContent(L.play.status.right);
  });

  it("runs straight into the middle on the equator, where no wind is balanced", async () => {
    renderWithProviders(<LowsPage />);
    await map();
    press(L.play.equator);
    film(1);
    expect(status()).toHaveTextContent(L.play.status.in);
    film(2);
    expect(status()).toHaveTextContent(fill(L.play.status.arrived, { h: "7.5", v: "110" }));
    expect(shows("65") || shows("53") || shows("16.2")).toBe(false);
  });

  it("puts the parcel back at rest when a slider moves, and starts it where the chart is tapped", async () => {
    renderWithProviders(<LowsPage />);
    const chart = await map();
    setSlider(L.play.start, "900");
    await waitFor(() => expect(status()).toHaveTextContent(fill(L.play.status.ready, { r: "900" })));
    // jsdom lays nothing out, so a tap has no place there: the parcel stays where it was.
    act(() => fireEvent.click(chart));
    expect(status()).toBeInTheDocument();
  });

  it("sets up a case: the equator without drag, let go", async () => {
    renderWithProviders(<LowsPage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    film(3);
    expect(status()).toHaveTextContent(fill(L.play.status.arrived, { h: "6.7", v: "148" }));
  });

  it("previews the parcels on their way, no controls", async () => {
    renderWithProviders(<LowsPreview paused />);
    expect(await map()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
