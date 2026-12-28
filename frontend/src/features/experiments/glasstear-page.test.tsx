/**
 * The page of the drop that defies the hammer against the engine's defaults (`src/test/experiments.ts`): the drop, the chart and the trick's
 * drawing, every equation explained; the blow the head bears and the nick the tail does not; a crack deeper than the head's skin; a thick
 * tail; the quench from its start to its end; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlasstearPage, GlasstearPreview } from "./glasstear-page";

const X = E.glasstear;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const drop = () => screen.findByRole("img", { name: X.view_drop });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The crack's depth typed in: its slider runs on a logarithmic track. */
const typeDepth = (value: string) => {
  const field = screen.getByRole("textbox", { name: `${X.play.depth} (mm)` });
  act(() => fireEvent.change(field, { target: { value } }));
  act(() => fireEvent.blur(field));
};
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const COLD = { squeeze: "642", pull: "556" };

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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

describe("the drop that defies the hammer", () => {
  it("draws the drop, the chart and the trick, every equation explained, and lies there cold", async () => {
    renderWithProviders(<GlasstearPage />);
    expect(await drop()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_skin })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.cold, COLD);
  });

  it("bears the hammer on its head and bursts at a nick in its tail, by the same crack", async () => {
    renderWithProviders(<GlasstearPage />);
    await drop();
    press(X.play.strike_head);
    await says(S.head_holds, { depth: "0.30", skin: "1.41" });
    expect(screen.getByTestId("blow-head")).toBeInTheDocument();
    expect(screen.queryByTestId("pieces")).not.toBeInTheDocument();
    press(X.play.nick_tail);
    await says(S.tail_bursts, { depth: "0.30", skin: "0.15", micro: "48" });
    passSeconds(3);
    expect(screen.getByTestId("pieces")).toBeInTheDocument();
  });

  it("bursts at the head once the crack is deeper than the skin, and holds at a thick tail", async () => {
    renderWithProviders(<GlasstearPage />);
    await drop();
    typeDepth("2");
    press(X.play.strike_head);
    await says(S.head_bursts, { depth: "2.00", skin: "1.41", micro: "48" });
    typeDepth("0.3");
    setSlider(X.play.tail, "3");
    // A slider moved lays a whole drop there again.
    await says(S.cold, COLD);
    press(X.play.nick_tail);
    await says(S.tail_holds, { depth: "0.30", skin: "0.44" });
  });

  it("cools a new drop from the melt to the end", async () => {
    renderWithProviders(<GlasstearPage />);
    await drop();
    press(PLAY.restart);
    passSeconds(1);
    await waitFor(() => expect(lines().join(" ")).not.toContain(plain(fill(S.cold, COLD))));
    // However many frames the run loses at its start, after thirteen seconds it has ended.
    passSeconds(13);
    await says(S.cold, COLD);
  }, 180_000);

  it("sets up the slowly cooled drop", async () => {
    renderWithProviders(<GlasstearPage />);
    await drop();
    await setUp(2);
    await says(S.cold, { squeeze: "64", pull: "64" });
    expect(sliderText(X.play.head)).toMatch(/^5\.0/);
  });

  it("previews the drop, no controls", async () => {
    renderWithProviders(<GlasstearPreview paused />);
    expect(await drop()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
