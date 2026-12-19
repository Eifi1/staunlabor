/**
 * When does the spark jump?'s page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the tube, the curve and the trick,
 * every equation explained; a centimetre of air at normal pressure needing
 * 35.64 kV, too dense for 1 kV; "Minimum" lighting it at 114.6 Pa with 314 V;
 * too thin below 48.1 Pa and nothing below the wall at 42.1 Pa; a supply under
 * the least voltage; helium; "Let air in"; the check cases' "Set it up"; and the
 * preview.
 *
 * The pump waits for its Start, and jsdom runs no frame, so the pressure moves
 * only as the reader sets it.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SparkPage, SparkPreview } from "./spark-page";

const S = E.spark;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: whether the gas breaks down, and which way to go if not. */
const status = () =>
  screen.getAllByRole("status").find((element) => / kPa| Pa\b/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number box, as a reader does on a logarithmic track, whose own input holds a
 *  position, not the value. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};
const scene = () => screen.findByRole("img", { name: S.view_scene });
const dense = { p: "101.3 kPa", vb: "35.64 kV", supply: "1.00 kV", high: "1.23 kPa" };

beforeEach(() => {
  mockExperiments();
});

describe("when does the spark jump?", () => {
  it("draws the tube, the curve and the trick, every equation explained, a centimetre of air too dense for 1 kV", async () => {
    renderWithProviders(<SparkPage />);
    await scene();
    expect(screen.getByRole("img", { name: S.view_curve })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.play.status.dense, dense));
    expect(screen.getByText(S.model.law_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.model.least_numbers)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.play.tiles.outside_fit)).toBeInTheDocument();
  });

  it("lights the gap at the minimum, 314 V at 114.6 Pa, and fills the tube again", async () => {
    renderWithProviders(<SparkPage />);
    await scene();
    press(S.play.minimum);
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.lit, { p: "114.6 Pa", vb: "314 V", supply: "1.00 kV" })),
    );
    press(S.play.vent);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.dense, dense)));
  });

  it("is too thin below 48.1 Pa, and below the wall at 42.1 Pa no voltage will do", async () => {
    renderWithProviders(<SparkPage />);
    await scene();
    typeIn(S.play.pressure, "Pa", "45");
    await waitFor(() =>
      expect(status()).toBe(
        fill(S.play.status.thin, { p: "45.0 Pa", vb: "1.88 kV", supply: "1.00 kV", low: "48.1 Pa" }),
      ),
    );
    typeIn(S.play.pressure, "Pa", "40");
    await waitFor(() => expect(status()).toBe(fill(S.play.status.wall, { wall: "42.1 Pa", k: "4.6" })));
    expect(screen.getByText(S.play.tiles.never)).toBeInTheDocument();
  });

  it("says a supply under the least voltage is too weak, and helium breaks down at 4.17 kV", async () => {
    renderWithProviders(<SparkPage />);
    await scene();
    typeIn(S.play.supply, "V", "250");
    await waitFor(() =>
      expect(status()).toBe(
        fill(S.play.status.weak, { supply: "250 V", least: "314 V", at: "114.6 Pa", p: "101.3 kPa", vb: "35.64 kV" }),
      ),
    );
    expect(screen.getAllByText(S.play.tiles.too_weak)).toHaveLength(2);
    typeIn(S.play.supply, "V", "1000");
    act(() => fireEvent.change(screen.getByRole("combobox", { name: S.play.gas }), { target: { value: "helium" } }));
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.dense, { ...dense, vb: "4.17 kV", high: "17.42 kPa" })),
    );
  });

  it("sets up the glow's and Paschen's cases", async () => {
    renderWithProviders(<SparkPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.lit, { p: "1.20 kPa", vb: "981 V", supply: "1.00 kV" })),
    );
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(status()).toBe(
        fill(S.play.status.dense, { p: "13.33 kPa", vb: "5.01 kV", supply: "1.00 kV", high: "1.64 kPa" }),
      ),
    );
  });

  it("previews the pump at work, no controls", async () => {
    renderWithProviders(<SparkPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
