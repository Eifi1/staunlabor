/**
 * The page "The lock that only says yes or no" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; the wheels turned by hand until the bolt sinks in; the lock
 * that tells on each wheel; the machine at work, on faked frames; the housing shut; another lock; the check cases' "Set it up"; and
 * the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NumberlockPage, NumberlockPreview } from "./numberlock-page";
import { useTried } from "./tried";

const X = E.numberlock;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(plain(line));
const lock = () => screen.findByRole("img", { name: X.view_lock });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const turn = (wheel: number, times: number) => {
  for (let k = 0; k < times; k++) press(fill(P.up, { wheel: String(wheel) }));
};
const FRAME_MS = 16;
/** Plays the frames of `ms`, each in an `act` of its own: the page draws between two frames, as in a browser. */
const frames = async (ms: number) => {
  for (let done = 0; done < ms; done += FRAME_MS) {
    await act(async () => {
      vi.advanceTimersByTime(FRAME_MS);
    });
  }
};
const fakeFrames = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the combination lock", () => {
  it("begins shut, draws its views and explains every equation", async () => {
    renderWithProviders(<NumberlockPage />);
    await lock();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(S.no);
    expect(screen.getByTestId("bolt-up")).toBeInTheDocument();
    expect(screen.queryByTestId("told")).not.toBeInTheDocument();
    expect(sliderText(P.wheels)).toMatch(/^4\b/);
  });

  it("opens when the reader has turned all four wheels to 5, 3, 6, 4, and not before", async () => {
    renderWithProviders(<NumberlockPage />);
    await lock();
    turn(1, 5);
    turn(2, 3);
    turn(3, 6);
    turn(4, 3);
    says(S.no);
    turn(4, 1);
    says(fill(S.open, { all: "4" }));
    expect(screen.getByTestId("bolt-down")).toBeInTheDocument();
    press(fill(P.down, { wheel: "1" }));
    says(S.no);
  });

  it("tells on each wheel when asked to, and shows only that with the housing shut", async () => {
    renderWithProviders(<NumberlockPage />);
    await lock();
    choose(P.ways.wheels);
    says(fill(S.told, { right: "0", all: "4" }));
    turn(2, 3);
    says(fill(S.told, { right: "1", all: "4" }));
    choose(P.housings.shut);
    expect(screen.getByTestId("cover")).toBeInTheDocument();
    expect(screen.getAllByTestId("told")).toHaveLength(1);
  });

  it("is opened by the machine at try 22 wheel by wheel", async () => {
    fakeFrames();
    renderWithProviders(<NumberlockPage />);
    await lock();
    choose(P.ways.wheels);
    press("Start");
    await frames(1500);
    expect(screen.getByTestId("bolt-up")).toBeInTheDocument();
    expect(screen.getByTestId("now")).toBeInTheDocument();
    await frames(9000);
    says(fill(S.found, { tries: "22", mean: "22", most: "40" }));
    expect(screen.getByTestId("bolt-down")).toBeInTheDocument();
  }, 180_000);

  it("is opened by the machine at try 5,365 when it answers for all at once", async () => {
    fakeFrames();
    renderWithProviders(<NumberlockPage />);
    await lock();
    press("Start");
    await frames(14_000);
    says(fill(S.found, { tries: "5,365", mean: "5,000.5", most: "10,000" }));
  }, 180_000);

  it("begins again with another lock, and draws another number", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<NumberlockPage />);
    await lock();
    turn(1, 2);
    act(() => void setSlider(P.wheels, 6));
    expect(screen.getAllByRole("button", { name: /forward$/ })).toHaveLength(6);
    act(() => void setSlider(P.positions, 100));
    expect(screen.getByText(new RegExp(P.caption_wide))).toBeInTheDocument();
    press(P.draw);
    says(S.no);
  });

  it("sets up the check cases", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<NumberlockPage />);
    await lock();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    says(fill(S.told, { right: "0", all: "3" }));
    expect(sliderText(P.positions)).toMatch(/^66\b/);
  });

  it("previews the lock, no controls", async () => {
    renderWithProviders(<NumberlockPreview paused />);
    expect(await lock()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
