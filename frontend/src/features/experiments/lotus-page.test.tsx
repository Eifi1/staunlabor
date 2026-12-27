/**
 * The page of the leaf that washes itself against mocked defaults (`src/test/experiments.ts`), the figures from the browser port: the
 * drawings, every equation explained; the drop let go, its grains lifted and at the end none before it; smooth wax, the soaked leaf and
 * the drop that never runs; the wax the water creeps in at; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LotusPage, LotusPreview } from "./lotus-page";

const X = E.lotus;
const S = X.play.status;
let frames: FrameRequestCallback[] = [];
let clock = 0;

const fill = (line: string, roll: string, tilt: string) => line.replace("{{roll}}", roll).replace("{{tilt}}", tilt);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const leaf = () => screen.findByRole("img", { name: X.view_scene });
const button = (name: RegExp) => screen.getByRole("button", { name });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Runs the page's animation for so many frames of 50 ms. */
function pass(count: number) {
  for (let k = 0; k < count; k += 1) {
    const due = frames;
    frames = [];
    clock += 50;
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

describe("the leaf that washes itself", () => {
  it("lays a drop on a dusty leaf over air, every equation explained", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    expect(status()).toContain(fill(S.washes, "8.6", "15.0"));
    expect(screen.getByTestId("under-air")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByTestId("now")).toBeInTheDocument();
    // Four in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("lets the drop go at the reader's word and lifts the grains in its way", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    const before = screen.queryAllByTestId("lifted").length;
    act(() => fireEvent.click(button(/^start$/i)));
    pass(20);
    expect(screen.getAllByTestId("lifted").length).toBeGreaterThan(before);
    pass(60);
    // It has stopped by itself at the end of its way.
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
    const lifted = screen.getAllByTestId("lifted").length;
    // A new tilt puts a new drop at the top of a dusty leaf.
    setSlider(X.play.tilt, "30");
    expect(screen.queryAllByTestId("lifted").length).toBeLessThan(lifted);
  });

  it("leaves the grains on smooth wax, where the drop runs only from 20.8 degrees", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    choose(X.play.surfaces.smooth);
    expect(status()).toContain(fill(S.holds, "20.8", "15.0"));
    expect(button(/^start$/i)).toBeDisabled();
    setSlider(X.play.tilt, "30");
    expect(status()).toContain(fill(S.leaves, "20.8", "30.0"));
    expect(button(/^start$/i)).toBeEnabled();
    expect(screen.queryByTestId("lifted")).not.toBeInTheDocument();
  });

  it("holds the drop faster on the soaked leaf, and for ever on broad tips", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    choose(X.play.surfaces.wet);
    expect(status()).toContain(fill(S.holds, "37.2", "15.0"));
    expect(screen.getByTestId("under-wet")).toBeInTheDocument();
    choose(X.play.surfaces.air);
    setSlider(X.play.share, "40");
    expect(status()).toContain(S.sticks);
    expect(screen.queryByTestId("now")).not.toBeInTheDocument();
  });

  it("soaks the leaf by itself where the wax draws water in", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    setSlider(X.play.wax, "90");
    expect(status()).toContain(S.crept);
    expect(screen.getByTestId("under-wet")).toBeInTheDocument();
  });

  it("needs less tilt without dust and shows no grain", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.dirty })));
    expect(status()).toContain(fill(S.runs, "3.9", "15.0"));
    expect(screen.queryByTestId("lying")).not.toBeInTheDocument();
  });

  it("sets its check cases up", async () => {
    renderWithProviders(<LotusPage />);
    await leaf();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByTestId("under-wet")).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByTestId("under-air")).toBeInTheDocument();
    expect(sliderText(X.play.volume)).toMatch(/^(1\.9|2\.0)/);
  });

  it("previews the drop on its way, no controls", async () => {
    renderWithProviders(<LotusPreview paused />);
    await leaf();
    expect(screen.getAllByTestId("lifted").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
