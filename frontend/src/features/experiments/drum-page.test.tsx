/**
 * The vibrating drumhead's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the membrane from above and at a
 * slant, its ladder and the trick's chart, every equation explained; the start
 * creeping at 0.96 Hz, frozen in time and a hertz off; four times the tension
 * an octave up; a tap that strikes it, and under the lowest note's lamp only
 * the lowest note standing; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DrumPage, DrumPreview } from "./drum-page";
import { useTried } from "./tried";

const D = E.drum;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: what the lamp shows. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("Hz"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** The membrane from above, its box laid over its view box so a click's place
 *  is a place in the drawing (jsdom lays nothing out). */
async function membrane() {
  const view = await screen.findByRole("group", { name: D.view_top });
  const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
  const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
  return view;
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the vibrating drumhead", () => {
  it("draws the membrane from above and at a slant, its ladder and the trick, every equation explained", async () => {
    renderWithProviders(<DrumPage />);
    await membrane();
    expect(screen.getByRole("img", { name: D.view_mesh })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_ladder })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // The (2, 1) mode at 217.96 Hz under 217 flashes: it seems to swing 0.96 times a second.
    expect(status()).toBe(fill(D.play.status.mode, { m: "2", n: "1", hz: "217.96", lamp: "217", seen: "0.96" }));
    expect(sliderText(D.play.lamp)).toMatch(/^217\.00\b/);
    expect(screen.getByText(D.model.zeros)).toBeInTheDocument();
    expect(screen.getByText(D.sweet.numbers)).toBeInTheDocument();
  });

  it("freezes the mode when the lamp flashes in time, and swings it once a second a hertz under", async () => {
    renderWithProviders(<DrumPage />);
    await membrane();
    press(D.play.in_time);
    await waitFor(() =>
      expect(status()).toBe(fill(D.play.status.still, { m: "2", n: "1", hz: "217.96", lamp: "217.96" })),
    );
    expect(screen.getByText(D.play.still)).toBeInTheDocument();
    press(D.play.slower);
    await waitFor(() =>
      expect(status()).toBe(fill(D.play.status.mode, { m: "2", n: "1", hz: "217.96", lamp: "216.96", seen: "1.00" })),
    );
  });

  it("four times the tension doubles the note", async () => {
    renderWithProviders(<DrumPage />);
    await membrane();
    setSlider(D.play.tension, "1600");
    await waitFor(() => expect(status()).toContain("435.93 Hz"));
    expect(screen.getByText("80.0")).toBeInTheDocument();
  });

  it("struck by a tap, keeps trembling under the lowest note's lamp: only (0, 1) stands", async () => {
    renderWithProviders(<DrumPage />);
    const view = await membrane();
    // Halfway out to the right: x = 120 + 0.5 · 104.
    act(() => fireEvent.click(view, { clientX: 172, clientY: 120 }));
    // Under 217 flashes nothing stands: the lowest three seem to swing at 102.1, 54.4 and 1.0 Hz.
    await waitFor(() =>
      expect(status()).toBe(fill(D.play.status.struck, { at: "50", still: D.play.none, others: "102.1, 54.4, 1.0" })),
    );
    expect(screen.getByRole("slider", { name: D.play.strike_at })).toBeInTheDocument();
    pick("0,1");
    press(D.play.in_time);
    await waitFor(() =>
      expect(status()).toBe(fill(D.play.status.struck, { at: "50", still: "(0, 1)", others: "41.5, 13.8, 30.2" })),
    );
    pick(D.play.excitations.mode);
    await waitFor(() => expect(screen.queryByRole("slider", { name: D.play.strike_at })).not.toBeInTheDocument());
  });

  it("sets up the ring's case: the (0, 2) mode at 234.28 Hz", async () => {
    renderWithProviders(<DrumPage />);
    await membrane();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(status()).toBe(fill(D.play.status.mode, { m: "0", n: "2", hz: "234.28", lamp: "217", seen: "17.28" })),
    );
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toBe(fill(D.play.status.mode, { m: "2", n: "1", hz: "217.96", lamp: "217", seen: "0.96" })),
    );
  });

  it("previews the membrane under the lamp, no controls", async () => {
    renderWithProviders(<DrumPreview paused />);
    expect(await screen.findByRole("img", { name: D.view_top })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
