/**
 * The page of the thread from two liquids against the engine's defaults (`src/test/experiments.ts`): the beaker, the chains and the chart,
 * every equation explained; each of the status line's sentences, the pull that rests half-way and goes on to its end; soda, the other
 * nylon and the drawing; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NylonropePage, NylonropePreview } from "./nylonrope-page";

const X = E.nylonrope;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
/** One of the clock's sentences, whatever its numbers: by its words after the last of them. */
const tail = (line: string) => plain(line.split("}}").at(-1));
const beaker = () => screen.findByRole("img", { name: X.view_rope });
const choose = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("radio", { name: (found) => plain(found) === plain(name) })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the thread from two liquids", () => {
  it("draws the beaker, the chains and the chart, every equation explained, and waits for the pull", async () => {
    renderWithProviders(<NylonropePage />);
    expect(await beaker()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chains })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready);
    expect(screen.getByTestId("skin")).toBeInTheDocument();
    expect(screen.getAllByTestId("measured")).toHaveLength(25);
    // Three molecules of diamine for each of acid chloride.
    expect(screen.getAllByTestId("acid")).toHaveLength(12);
    expect(screen.getAllByTestId("amine")).toHaveLength(36);
  });

  it("rests half-way with the skin closed again, and goes on until the acid chloride is used up", async () => {
    renderWithProviders(<NylonropePage />);
    await beaker();
    press(PLAY.start);
    passSeconds(5);
    await waitFor(() => expect(lines().join(" ")).toContain(tail(S.pulling)));
    press(PLAY.pause);
    await waitFor(() => expect(lines().join(" ")).toContain(tail(S.paused)));
    expect(screen.getByTestId("skin")).toBeInTheDocument();
    press(PLAY.run);
    passSeconds(9);
    await says(S.acid, { length: "17.7", time: "35 s", left: "0.07" });
    expect(screen.queryByTestId("skin")).not.toBeInTheDocument();
    expect(screen.queryByTestId("acid")).not.toBeInTheDocument();
  }, 180_000);

  it("runs out of diamine where there is little, unless soda takes up the acid", async () => {
    renderWithProviders(<NylonropePage />);
    await beaker();
    setSlider(X.play.amine, "0.1");
    await says(S.amine, { length: "12.2", time: "24 s", left: "0.05" });
    choose(X.play.takers.soda);
    await says(S.acid, { length: "17.7", time: "35 s", left: "0.03" });
  });

  it("says so where both run out together", async () => {
    renderWithProviders(<NylonropePage />);
    await beaker();
    setSlider(X.play.acid, "0.2");
    setSlider(X.play.amine, "0.19");
    await waitFor(() => expect(lines().join(" ")).toContain(tail(S.both)));
  });

  it("draws the thread without touching the pull, and has no strength for nylon 6,6", async () => {
    renderWithProviders(<NylonropePage />);
    await beaker();
    setSlider(X.play.stretch, "4");
    await says(S.ready);
    expect(
      screen.getByText(
        (_, element) => plain(element?.textContent) === fill(plain(X.chains.aligned), { percent: "75" }),
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("yours")).toBeInTheDocument();
    choose(X.play.kinds.six_six);
    expect(screen.queryByTestId("yours")).not.toBeInTheDocument();
  });

  it("sets up the patent's thread", async () => {
    renderWithProviders(<NylonropePage />);
    await beaker();
    await setUp(0);
    await says(S.acid, { length: "371", time: "12 min", left: "1.87" });
    expect(sliderText(X.play.acid)).toMatch(/^0\.10/);
    expect(sliderText(X.play.speed)).toMatch(/^0\.51/);
  });

  it("previews the thread, no controls", async () => {
    renderWithProviders(<NylonropePreview paused />);
    expect(await beaker()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
