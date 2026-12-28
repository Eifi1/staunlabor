/**
 * The page of the bacteria that wait for company against the engine's defaults (`src/test/experiments.ts`): one alone in the dark, every
 * equation explained; the run until all of them glow; the number between the two at which both are possible; nine in ten thrown out; water that
 * never changes; one alone in still water; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuorumPage, QuorumPreview } from "./quorum-page";

const X = E.quorum;
const P = X.play;
/** Hard spaces as plain ones, and no separators in the thousands. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ").replace(/(\d)[,’'](?=\d{3})/g, "$1");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const cube = () => screen.findByRole("img", { name: X.view_cube });
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const RUN = /^(run|resume|start)$/i;
/** The page's own line: the kit's tiles have status regions of their own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((region) => plain(region.textContent ?? ""))
    .find((text) => text.includes("nmol/l")) ?? "";
/** How a status sentence begins, up to its light: the number and the signal filled in. */
const begins = (which: "dark" | "dim" | "bright", cells: string, signal: string) =>
  plain(fill(P.status[which], { cells, signal })).split("{{light}}")[0];

/** Types a number into the bacteria's field: its slider runs on a logarithmic track. */
const count = (cells: number) =>
  act(() => {
    const field = screen.getByRole("textbox", { name: P.cells });
    fireEvent.change(field, { target: { value: String(cells) } });
    fireEvent.blur(field);
  });

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, twenty frames each. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (seconds: number) => {
    for (let i = 0; i < Math.round(20 * seconds); i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("bacteria that wait for company", () => {
  it("shows one alone in the dark, every equation explained", async () => {
    renderWithProviders(<QuorumPage />);
    await cube();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(plain(fill(P.status.dark, { cells: "1.0", signal: "0.0", light: "0.0" })));
    expect(screen.getAllByTestId("kept")).toHaveLength(2);
    expect(screen.getByTestId("between")).toBeInTheDocument();
  });

  it("runs until all of them glow, stands while paused, and starts over", async () => {
    const run = frames();
    renderWithProviders(<QuorumPage />);
    await cube();
    press(RUN);
    run(6);
    expect(status()).toContain("It is dark");
    run(7);
    expect(status()).toContain("It glows");
    press(/pause/i);
    const stood = sliderText(P.cells);
    run(1);
    expect(sliderText(P.cells)).toBe(stood);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    expect(status()).toContain("It is dark");
  }, 60_000);

  it("keeps eleven dark that come from the dark, and eleven bright that were glowing", async () => {
    renderWithProviders(<QuorumPage />);
    await cube();
    count(11);
    press(P.settle);
    expect(status()).toContain(begins("dark", "11.0", "2.5"));
    expect(status()).toContain(P.status.either);
    count(20);
    expect(status()).toContain(P.status.will_light);
    press(P.settle);
    expect(status()).toContain(begins("bright", "20.0", "34.1"));
    count(11);
    press(P.settle);
    expect(status()).toContain(begins("bright", "11.0", "14.7"));
    expect(status()).toContain(P.status.either);
  });

  it("goes dark again when nine in ten are thrown out", async () => {
    renderWithProviders(<QuorumPage />);
    await cube();
    count(20);
    press(P.settle);
    press(P.out);
    expect(status()).toContain(begins("bright", "2.0", "34.1"));
    expect(status()).toContain(P.status.will_dark);
    press(P.settle);
    expect(status()).toContain("It is dark");
  });

  it("lets one alone glow in still water, and has no rest where it never changes", async () => {
    renderWithProviders(<QuorumPage />);
    await cube();
    setSlider(P.loss, 0.05);
    press(P.settle);
    expect(status()).toContain("It glows");
    setSlider(P.loss, 0);
    expect(status()).toContain(P.status.closed);
    expect(screen.getByRole("button", { name: P.settle })).toBeDisabled();
    expect(screen.queryByTestId("kept")).not.toBeInTheDocument();
  });

  it("has no jump without amplification", async () => {
    renderWithProviders(<QuorumPage />);
    await cube();
    setSlider(P.feedback, 0);
    expect(screen.getAllByTestId("kept")).toHaveLength(1);
    expect(screen.queryByTestId("between")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<QuorumPage />);
    await cube();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(begins("dim", "18.0", "9.8"));
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(begins("bright", "11.0", "14.7"));
    expect(screen.getByRole("radio", { name: P.stay })).toBeChecked();
    pick(P.grow);
    expect(screen.getByRole("radio", { name: P.grow })).toBeChecked();
  });

  it("previews the bacteria, no controls", async () => {
    renderWithProviders(<QuorumPreview paused />);
    expect(await cube()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
