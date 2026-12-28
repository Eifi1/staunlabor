/**
 * The page of the hand that stands still against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the reader's clock, which stands until he starts it,
 * ticks evenly and takes its cross away before a step; the first step set until it seems as long as the next; an eye that rests
 * and a clock that is moved; the look in slow motion; the check cases' "Set it up"; the preview. Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EyejumpPage, EyejumpPreview } from "./eyejump-page";

const T = E.eyejump;
const S = T.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's one line of its own. */
const status = () => plain(document.querySelector("p[role=status]")?.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const look = () => screen.findByRole("img", { name: T.view_look });
/** The reader's clock is drawn first, the model's after it. */
const turn = (index: number) => screen.getAllByTestId("hand")[index].getAttribute("transform");
const jumps = (angle: string, jump: string) => fill(S.jump, { angle, jump });

/** Steps the browser's frames by hand: `run(n, ms)` plays `n` frames, `ms` apart. */
function frames() {
  const waiting = new Map<number, FrameRequestCallback>();
  let id = 0;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    id += 1;
    waiting.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (gone: number) => waiting.delete(gone));
  return (count: number, ms: number) => {
    for (let i = 0; i < count; i += 1) {
      act(() => {
        const due = [...waiting.values()];
        waiting.clear();
        now += ms;
        for (const callback of due) callback(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the hand that stands still", () => {
  it("draws the clock, the look and the two explanations, every equation explained, and moves nothing by itself", async () => {
    renderWithProviders(<EyejumpPage />);
    await look();
    for (const name of [T.view_clock, T.view_rival]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getAllByTestId("measured")).toHaveLength(4);
    expect(screen.queryByTestId("now")).not.toBeInTheDocument();
    // One in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(`${jumps("22", "69")} ${fill(S.longer, { felt: "1,119", off: "119" })}`);
  });

  it("ticks once a second and takes the cross away 200 ms before a step", async () => {
    renderWithProviders(<EyejumpPage />);
    await look();
    const run = frames();
    expect(turn(0)).toBe("rotate(0)");
    press(T.clock.start);
    // The first frame is the clock's start.
    run(1, 100);
    run(27, 100);
    expect(turn(0)).toBe("rotate(12)");
    expect(screen.getByTestId("cross")).toBeInTheDocument();
    run(2, 100);
    expect(turn(0)).toBe("rotate(12)");
    expect(screen.queryByTestId("cross")).not.toBeInTheDocument();
    run(2, 100);
    expect(turn(0)).toBe("rotate(18)");
    press(T.clock.stop);
    expect(turn(0)).toBe("rotate(0)");
    expect(screen.getByTestId("cross")).toBeInTheDocument();
  });

  it("makes the first step seem as long as the next, and says when it is too short", async () => {
    renderWithProviders(<EyejumpPage />);
    await look();
    press(T.play.equal);
    await waitFor(() => expect(status()).toBe(`${jumps("22", "69")} ${fill(S.same, { felt: "1,000" })}`));
    setSlider(T.play.first_ms, 800);
    await waitFor(() => expect(status()).toBe(`${jumps("22", "69")} ${fill(S.shorter, { felt: "919", off: "81" })}`));
    setSlider(T.play.angle_deg, 55);
    await waitFor(() => expect(status()).toBe(`${jumps("55", "142")} ${fill(S.shorter, { felt: "992", off: "8" })}`));
  });

  it("fills in nothing for an eye that rests, nor for a clock seen to move", async () => {
    renderWithProviders(<EyejumpPage />);
    await look();
    expect(screen.getByTestId("filled-part")).toBeInTheDocument();
    pick(T.play.ways.still);
    const same = fill(S.same, { felt: "1,000" });
    await waitFor(() => expect(status()).toBe(`${plain(S.still)} ${same}`));
    expect(screen.queryByTestId("filled-part")).not.toBeInTheDocument();
    expect(screen.queryByTestId("jump-part")).not.toBeInTheDocument();
    expect(screen.getByRole("slider", { name: T.play.angle_deg })).toBeDisabled();
    pick(T.play.ways.moved);
    await waitFor(() => expect(status()).toBe(`${fill(S.moved, { angle: "22", jump: "69" })} ${same}`));
    expect(screen.queryByTestId("filled-part")).not.toBeInTheDocument();
    // The jump stays a gap, on the clock and as it seems.
    expect(screen.getAllByTestId("jump-part")).toHaveLength(2);
    expect(screen.getByRole("slider", { name: T.play.lead_ms })).toBeDisabled();
  });

  it("plays the look in slow motion, and stops at any change", async () => {
    renderWithProviders(<EyejumpPage />);
    await look();
    const run = frames();
    const at = () => Number(screen.getByTestId("gaze").getAttribute("cx"));
    const landed = at();
    // The run's own button has the kit's word; the clock's has its own.
    press("Start");
    run(3, 20);
    expect(screen.getByTestId("now")).toBeInTheDocument();
    expect(at()).toBeLessThan(landed);
    setSlider(T.play.next_ms, 900);
    await waitFor(() => expect(screen.queryByTestId("now")).not.toBeInTheDocument());
    expect(at()).toBe(landed);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<EyejumpPage />);
    await look();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(`${jumps("55", "142")} ${fill(S.longer, { felt: "1,003", off: "3" })}`));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(`${jumps("22", "69")} ${fill(S.shorter, { felt: "999", off: "1" })}`));
  });

  it("previews the look, without controls", async () => {
    renderWithProviders(<EyejumpPreview paused />);
    await look();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
