/**
 * The hollow ball from a 3D printer, the page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the empty bed, every equation explained; every line of the status with a setting that gives it; the
 * supports in and out of the drawing; a run that ends with the whole ball; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so sixteen seconds of printing take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LayerprintPage, LayerprintPreview } from "./layerprint-page";

const G = E.layerprint;
const P = G.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const section = () => screen.findByRole("img", { name: G.view_section });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const outline = (id: string) => screen.getAllByTestId(id)[0].getAttribute("d");

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets so many frames of a tenth of a second go by. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the hollow ball from a 3D printer", () => {
  it("shows an empty bed, the table of three layer heights, every equation explained", async () => {
    renderWithProviders(<LayerprintPage />);
    await section();
    expect(outline("wall")).toBe("");
    expect(screen.getAllByTestId("height").map((row) => row.textContent)).toEqual([
      "0.1661.567",
      "0.2483.842",
      "0.3375.633",
    ]);
    // Five in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    says(fill(P.status.start, { all: "200" }));
  });

  it("says of the last layer whether it holds, and shows in red what does not", async () => {
    renderWithProviders(<LayerprintPage />);
    await section();
    setSlider(P.done, "0.5");
    says(fill(P.status.first, { n: "1", all: "200" }));
    setSlider(P.done, "6");
    says(fill(P.status.carried, { n: "12", all: "200", step: "0.39" }));
    expect(screen.getAllByTestId("thread-in-air").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("in-air")).not.toBeInTheDocument();
    choose(P.supports.off);
    says(fill(P.status.sags, { n: "12", all: "200", step: "0.39" }));
    expect(screen.getByTestId("in-air")).toBeInTheDocument();
    expect(outline("support-outside")).toBe("");
    setSlider(P.done, "30");
    says(fill(P.status.holds, { n: "60", all: "200", step: "0.09" }));
    expect(screen.queryByTestId("thread-in-air")).not.toBeInTheDocument();
    setSlider(P.done, "50.5");
    says(fill(P.status.resting, { n: "101", all: "200" }));
    setSlider(P.done, "100");
    says(fill(P.status.done_off, { hung: "48" }));
  });

  it("locks the support into the whole ball and leaves the halves open", async () => {
    renderWithProviders(<LayerprintPage />);
    await section();
    setSlider(P.done, "100");
    says(fill(P.status.done_whole, { inside: "3.50" }));
    expect(outline("support-inside")).not.toBe("");
    expect(screen.queryByTestId("nozzle")).not.toBeInTheDocument();
    choose(P.ways.domes);
    says(fill(P.status.done_domes, {}));
    expect(screen.getAllByTestId("piece")).toHaveLength(2);
    expect(outline("support-outside")).toBe("");
    choose(P.ways.bowls);
    says(fill(P.status.done_bowls, {}));
    expect(outline("support-inside")).toBe("");
    expect(outline("support-outside")).not.toBe("");
  });

  it("prints to the last layer, and starts over", async () => {
    renderWithProviders(<LayerprintPage />);
    await section();
    press(PLAY.start);
    run(10);
    expect(outline("wall")).not.toBe("");
    setSlider(P.done, "99");
    press(PLAY.run);
    run(6);
    says(fill(P.status.done_whole, { inside: "3.50" }));
    press(PLAY.restart);
    expect(screen.getByTestId("nozzle")).toBeInTheDocument();
  }, 60_000);

  it("holds the print once the reader is in the field of its progress", async () => {
    renderWithProviders(<LayerprintPage />);
    await screen.findByRole("button", { name: PLAY.start });
    press(PLAY.start);
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: `${P.done} (%)` })));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up a case", async () => {
    renderWithProviders(<LayerprintPage />);
    await section();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => says(fill(P.status.carried, { n: "171", all: "200", step: "0.25" })));
  }, 60_000);

  it("previews the ball half done, no controls", async () => {
    renderWithProviders(<LayerprintPreview paused />);
    await section();
    expect(outline("wall")).not.toBe("");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
