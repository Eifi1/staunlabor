/**
 * The invisible ink's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; a
 * blank sheet on which the writing comes out on faked frames while the paper stays pale; water, which writes nothing; a sheet
 * heated too long; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { InvisibleinkPage, InvisibleinkPreview } from "./invisibleink-page";

const X = E.invisibleink;
const S = X.play.status;
const NBSP = "\u00a0";
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const TIME = `${X.play.time} (s)`;
const sheet = () => screen.findByRole("img", { name: X.view_sheet });
const ink = () => screen.getByTestId("ink").getAttribute("stroke");
const paper = () => screen.getByTestId("paper").getAttribute("fill");

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("writing that shows when warmed", () => {
  it("draws a blank sheet, the browning and the window, every equation explained", async () => {
    renderWithProviders(<InvisibleinkPage />);
    expect((await sheet()).textContent).toContain(`180${NBSP}°C`);
    for (const name of [X.view_pace, X.view_window]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(S.blank);
  });

  it("brings the writing out on a sheet that stays pale, and starts afresh", async () => {
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<InvisibleinkPage />);
    await sheet();
    press("Start");
    // Six seconds of the run: some 250 s for the sheet.
    pass(121);
    expect(status()).toContain(S.clear);
    expect(ink()).not.toBe(paper());
    press("Start again");
    expect(status()).toContain(S.blank);
  }, 60_000);

  it("writes nothing with plain water, however brown the paper gets", async () => {
    renderWithProviders(<InvisibleinkPage />);
    await sheet();
    press(X.play.water);
    typeIn(TIME, "1000000");
    expect(status()).toContain(S.lost);
    expect(ink()).toBe(paper());
    press(X.play.juice);
    expect(ink()).not.toBe(paper());
  });

  it("says when the paper browns too, and when the writing is lost in it", async () => {
    renderWithProviders(<InvisibleinkPage />);
    await sheet();
    typeIn(TIME, "36000");
    expect(status()).toContain(S.browned);
    expect((await sheet()).textContent).toContain(`10${NBSP}h`);
    typeIn(TIME, "10000000");
    expect(status()).toContain(S.lost);
  });

  it("sets up the cooler oven and the cloth from their check cases", async () => {
    renderWithProviders(<InvisibleinkPage />);
    await sheet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect((await sheet()).textContent).toContain(`150${NBSP}°C`);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(S.clear);
  });

  it("previews the sheet with its writing, no controls", async () => {
    renderWithProviders(<InvisibleinkPreview paused />);
    expect(await sheet()).toBeInTheDocument();
    expect(ink()).not.toBe(paper());
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
