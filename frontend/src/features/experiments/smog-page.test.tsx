/**
 * The summer smog's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the day
 * that runs on faked frames and stops for a reader who sets the hour; the traffic, the clouds and the night; the check cases' "Set it
 * up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SmogPage, SmogPreview } from "./smog-page";

const X = E.smog;
const S = X.play.status;
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (words: string, park: string, street = "") =>
  words.replace("{{park}}", park).replace("{{street}}", street);
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const field = (name: string) => screen.getByRole("textbox", { name });
const typeIn = (name: string, value: string) => {
  const box = field(name);
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const clock = async () => (await scene()).textContent;

/** Frames taken by hand: each lets 50 ms pass. */
function fakeFrames() {
  let now = 0;
  let id = 0;
  let waiting = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => {
    waiting.set(++id, call);
    return id;
  });
  // A frame called off must not come: the day would run on after its stop.
  vi.stubGlobal("cancelAnimationFrame", (gone: number) => void waiting.delete(gone));
  return (frames: number) => {
    for (let k = 0; k < frames; k += 1) {
      const calls = [...waiting.values()];
      waiting = new Map();
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the smog that needs the Sun", () => {
  it("draws the park and the street at noon and both charts, every equation explained", async () => {
    renderWithProviders(<SmogPage />);
    expect(await clock()).toContain("12:00");
    for (const name of [X.view_day, X.view_nox]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(says(S.less, "57", "25"));
    expect(screen.getByRole("button", { name: X.play.much })).toHaveAttribute("aria-pressed", "true");
  });

  it("lets the day run, stops for a reader who sets the hour, and starts again at midnight", async () => {
    const pass = fakeFrames();
    renderWithProviders(<SmogPage />);
    await scene();
    press("Start");
    // Four seconds of the run are four hours; the first frame only starts the clock.
    pass(81);
    expect(await clock()).toContain("16:00");
    const hour = field(`${X.play.hour} (h)`);
    act(() => fireEvent.focus(hour));
    pass(20);
    expect(await clock()).toContain("16:00");
    press("Start again");
    expect(await clock()).toContain("00:00");
    expect(status()).toContain(says(S.dark, "56", "0"));
    expect(screen.queryByTestId("sun")).not.toBeInTheDocument();
  }, 60_000);

  it("has less ozone at the street the more traffic there is", async () => {
    renderWithProviders(<SmogPage />);
    await scene();
    press(X.play.little);
    expect(status()).toContain(says(S.less, "57", "48"));
    press(X.play.jam);
    expect(status()).toContain(says(S.less, "57", "12"));
    typeIn(`${X.play.nox} (ppb)`, "5");
    expect(status()).toContain(says(S.even, "57"));
  });

  it("loses the street's ozone behind clouds that let nothing through", async () => {
    renderWithProviders(<SmogPage />);
    await scene();
    typeIn(`${X.play.sun} (%)`, "0");
    expect(status()).toContain(says(S.dark, "56", "0"));
    typeIn(`${X.play.sun} (%)`, "10");
    expect(status()).toContain(says(S.less, "56", "9"));
  });

  it("sets up London's year and the night from their check cases", async () => {
    renderWithProviders(<SmogPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(says(S.less, "32", "12"));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(says(S.dark, "56", "24"));
    expect(await clock()).toContain("00:00");
  });

  it("previews the morning, no controls", async () => {
    renderWithProviders(<SmogPreview paused />);
    expect(await clock()).toContain("08:00");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
