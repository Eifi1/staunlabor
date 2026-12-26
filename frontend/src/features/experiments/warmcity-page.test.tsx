/**
 * The warm city's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; midnight and
 * noon; a green town at its cooler hours; the day running out on faked frames; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WarmcityPage, WarmcityPreview } from "./warmcity-page";

const X = E.warmcity;
const S = X.play.status;
const HOUR = `${X.play.hour} (h)`;
/** The page's hard spaces read as plain ones, on both sides of a comparison. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const drawn = async () => plain((await scene()).textContent);

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the city gives its heat back at night", () => {
  it("draws town and meadow at midnight, their day and the causes, every equation explained", async () => {
    renderWithProviders(<WarmcityPage />);
    const words = await drawn();
    for (const celsius of ["20.9 °C", "16.0 °C", "0:00"]) expect(words).toContain(celsius);
    for (const name of [X.view_day, X.view_causes]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.warmer, { clock: "0:00", gap: "4.9" }));
    expect(status()).toContain(fill(S.gives, { watts: "194" }));
    expect(screen.getAllByTestId("out")).toHaveLength(2);
    expect(screen.queryByTestId("sun")).not.toBeInTheDocument();
  });

  it("takes heat up at noon, when the gap is small", async () => {
    renderWithProviders(<WarmcityPage />);
    await scene();
    typeIn(HOUR, "12");
    expect(status()).toContain(fill(S.warmer, { clock: "12:00", gap: "1.6" }));
    expect(status()).toContain(fill(S.takes, { watts: "380" }));
    expect(screen.getAllByTestId("in")).toHaveLength(2);
    expect(screen.getByTestId("sun")).toBeInTheDocument();
  });

  it("is cooler than the meadow at noon when much water evaporates, and has no houses at a height of naught", async () => {
    renderWithProviders(<WarmcityPage />);
    await scene();
    typeIn(`${X.play.green} (%)`, "60");
    typeIn(HOUR, "12");
    expect(status()).toContain(fill(S.cooler, { clock: "12:00", gap: "0.8" }));
    typeIn(HOUR, "8");
    expect(status()).toContain(fill(S.same, { clock: "8:00" }));
    expect(screen.getAllByTestId("house")).toHaveLength(2);
    typeIn(X.play.walls, "0");
    expect(screen.queryByTestId("house")).not.toBeInTheDocument();
  });

  it("runs from midnight to midnight and stops there", async () => {
    // The frames are taken by hand: each call lets 100 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 100;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<WarmcityPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    // A day in 16 seconds; a frame may count for less than its time.
    pass(400);
    expect(await drawn()).toContain("24:00");
    expect(status()).toContain(fill(S.warmer, { clock: "24:00", gap: "4.9" }));
  }, 120_000);

  it("sets up the calm night from its check case", async () => {
    renderWithProviders(<WarmcityPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(fill(S.warmer, { clock: "1:30", gap: "5.9" }));
    const wind = screen.getByRole<HTMLInputElement>("textbox", { name: `${X.play.wind_m_s} (m/s)` });
    expect(Number(wind.value)).toBe(0);
  });

  it("previews town and meadow at midnight, no controls", async () => {
    renderWithProviders(<WarmcityPreview paused />);
    expect(await drawn()).toContain("0:00");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
