/**
 * What ruler and compass cannot do, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * halvings, their chart and the dial drawn, every equation explained; the angle and the halvings set; the marked ruler and the paper
 * sliding to where they fit, and stopping under the reader's hand; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a run takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RulercompassPage, RulercompassPreview } from "./rulercompass-page";

const S = E.rulercompass;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line among the `status` regions: the way's sentence and the angle's. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (status: keyof typeof P.status, exact: boolean, values: Record<string, string>) =>
  `${fill(P.status[status], values)} ${fill(exact ? P.status.can : P.status.cannot, values)}`;
const halvings = () => screen.findByRole("img", { name: S.view_halve });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const value = (name: string) => Number((screen.getByRole("slider", { name }) as HTMLInputElement).value);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets a run go on for so many frames; the loop takes a twentieth of a second at most for each. */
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

describe("what ruler and compass cannot do", () => {
  it("draws the halvings, their chart and the dial, every equation explained", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    expect(lines()).toContain(
      says("halve", false, { angle: "60", steps: "2", found: "15.00", third: "20.00", off: "4.36" }),
    );
    expect(screen.getAllByTestId("earlier")).toHaveLength(1);
    expect(screen.getAllByTestId("reached")).toHaveLength(2);
    expect(screen.getAllByTestId("ahead")).toHaveLength(6);
    // Of the 90 whole degrees, ten.
    expect(screen.getAllByTestId("can")).toHaveLength(10);
    // Six in the model, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("says of every angle whether there is an exact way", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    setSlider(P.angle, "90");
    setSlider(P.steps, "8");
    expect(lines()).toContain(
      says("halve", true, { angle: "90", steps: "8", found: "29.88", third: "30.00", off: "0.10" }),
    );
    setSlider(P.angle, "30");
    expect(lines()).toContain(
      says("halve", false, { angle: "30", steps: "8", found: "9.96", third: "10.00", off: "0.03" }),
    );
  });

  it("halves on by itself to the last step, and begins again", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    run(20);
    expect(value(P.steps)).toBe(2);
    press(P.start_halve);
    run(130);
    expect(value(P.steps)).toBe(8);
    press(P.start_halve);
    expect(value(P.steps)).toBe(1);
  });

  it("slides the ruler until both marks fit, and draws the thirds", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    choose(P.ways.ruler);
    expect(screen.getByRole("img", { name: S.view_ruler })).toBeInTheDocument();
    expect(lines()).toContain(says("ruler_misses", false, { angle: "60", between: "8.95" }));
    expect(screen.queryByTestId("thirds")).not.toBeInTheDocument();
    press(P.start_ruler);
    run(80);
    expect(lines()).toContain(says("ruler_fits", false, { angle: "60", found: "20.0" }));
    expect(screen.getByTestId("thirds")).toBeInTheDocument();
    const place = (id: string) => ["cx", "cy"].map((name) => screen.getByTestId(id).getAttribute(name));
    expect(place("second-mark")).toEqual(place("crossing"));
  });

  it("folds the paper until both points lie on their lines", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    choose(P.ways.paper);
    expect(screen.getByRole("img", { name: S.view_paper })).toBeInTheDocument();
    expect(screen.queryByTestId("thirds")).not.toBeInTheDocument();
    press(P.start_paper);
    run(40);
    expect(lines()).toContain(says("paper_fits", false, { angle: "60", found: "20.0" }));
    expect(screen.getByTestId("thirds")).toBeInTheDocument();
  });

  it("stops where the reader sets the mark", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    choose(P.ways.ruler);
    press(P.start_ruler);
    run(5);
    expect(value(P.mark)).toBeLessThan(13);
    setSlider(P.mark, "14");
    run(10);
    expect(value(P.mark)).toBe(14);
  });

  it("sets up a case", async () => {
    renderWithProviders(<RulercompassPage />);
    await halvings();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(lines()).toContain(says("ruler_fits", false, { angle: "60", found: "20.0" })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(lines()).toContain(says("paper_fits", false, { angle: "75", found: "25.0" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(lines()).toContain(
        says("halve", false, { angle: "60", steps: "4", found: "18.75", third: "20.00", off: "1.09" }),
      ),
    );
  });

  it("previews the ruler, no controls", async () => {
    renderWithProviders(<RulercompassPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_ruler })).toBeInTheDocument();
    expect(screen.getByTestId("crossing")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
