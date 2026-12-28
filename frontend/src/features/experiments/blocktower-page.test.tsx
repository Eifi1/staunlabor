/**
 * The block tower's page against the engine's defaults (`src/test/experiments.ts`): the night and the chart, every equation explained; the
 * night run to its end; every sentence of the status line at a setting that gives it; just enough blocks, and too many; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlocktowerPage, BlocktowerPreview } from "./blocktower-page";
import { useTried } from "./tried";

const B = E.blocktower;
const S = B.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const night = () => screen.findByRole("img", { name: B.view_night });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const squares = (stack: string) => screen.getByTestId(stack).children.length;
const lit = () => screen.getAllByTestId("window").map((window) => window.getAttribute("data-lit"));

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  useTried.getState().forget();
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

describe("the crane that stores power", () => {
  it("draws the night and the chart, every equation explained, and waits in the evening", async () => {
    renderWithProviders(<BlocktowerPage />);
    expect(await night()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.evening, { blocks: "20" });
    // One hangs on the rope, the others lie on the platform.
    expect([squares("up"), squares("down")]).toEqual([19, 0]);
  });

  it("runs the night to its end: the lights go out before the morning", async () => {
    renderWithProviders(<BlocktowerPage />);
    await night();
    press(PLAY.restart);
    // However many frames the run loses at its start, after 23 seconds it has ended.
    passSeconds(23);
    await says(S.dark, { hour: "10.0", lasts: "6.1 h" });
    expect([squares("up"), squares("down")]).toEqual([0, 20]);
    expect(screen.queryByTestId("sinking")).not.toBeInTheDocument();
    expect(new Set(lit())).toEqual(new Set(["false"]));
  }, 180_000);

  it("counts the blocks that are down at an hour set by hand", async () => {
    renderWithProviders(<BlocktowerPage />);
    await night();
    setSlider(B.play.hour, "3.7");
    await says(S.lit, { hour: "3.7", down: "12", blocks: "20" });
    expect([squares("up"), squares("down")]).toEqual([7, 12]);
    expect(new Set(lit())).toEqual(new Set(["true"]));
  });

  it("gets through the night with just enough blocks", async () => {
    renderWithProviders(<BlocktowerPage />);
    await night();
    expect(screen.getByTestId("out")).toBeInTheDocument();
    press(B.play.enough);
    await waitFor(() => expect(sliderText(B.play.blocks)).toMatch(/^33/));
    expect(screen.getByRole("button", { name: B.play.enough })).toBeDisabled();
    expect(screen.queryByTestId("out")).not.toBeInTheDocument();
    setSlider(B.play.hour, "10");
    await says(S.morning, { down: "32", blocks: "33" });
  });

  it("says so when more blocks would be needed than can be stacked", async () => {
    renderWithProviders(<BlocktowerPage />);
    await night();
    expect(screen.queryByText(plain(B.play.too_many))).not.toBeInTheDocument();
    setSlider(B.play.homes, "300");
    // This track is logarithmic: its input holds the way along it, and 0 is the lightest block, 1 t.
    setSlider(B.play.block_t, "0");
    expect(await screen.findByText(plain(B.play.too_many))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: B.play.enough })).toBeDisabled();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BlocktowerPage />);
    await night();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.evening, { blocks: "1" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.evening, { blocks: "33" });
  });

  it("stops for a number typed while it runs, and leaves it as it is typed", async () => {
    renderWithProviders(<BlocktowerPage />);
    await night();
    press(PLAY.restart);
    passSeconds(1);
    const field = screen.getByRole("textbox", { name: new RegExp(`^${B.play.hour}`) });
    act(() => field.focus());
    act(() => fireEvent.change(field, { target: { value: "9" } }));
    passSeconds(1);
    expect(field).toHaveValue("9");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("previews the night, no controls", async () => {
    renderWithProviders(<BlocktowerPreview paused />);
    expect(await night()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
