/**
 * The climbing water's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation
 * explained; the glass at its end while the paper still climbs; a narrow tube that is slow and high; a paper that dries hard and
 * stops; no climb at a right angle; the clock that runs two hours and starts over; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PapertowelPage, PapertowelPreview } from "./papertowel-page";
import { useTried } from "./tried";

const X = E.papertowel;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The status line: both heights, and how fast the paper still climbs; without a speed it hardly does. */
const line = (time: string, tube: string, paper: string, speed?: string) =>
  `${fill(S.stands, { time, tube, paper })} ${speed ? fill(S.climbs, { speed }) : S.stops}`;
/** The kit's stat tiles have status regions of their own, so all of them are read; hard spaces are kept. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Types a width into its field, whose name carries the unit: the track itself is logarithmic. */
const typeWidth = (value: string) => {
  const field = () => screen.getByRole("textbox", { name: `${P.width} (mm)` });
  act(() => void fireEvent.change(field(), { target: { value } }));
  act(() => void fireEvent.blur(field()));
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("water that climbs by itself", () => {
  it("draws the tube, the paper and the charts, every equation explained", async () => {
    renderWithProviders(<PapertowelPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_height, X.view_width]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(line("10.0", "29.7", "6.4", "2.6"));
    expect(screen.getByTestId("tube")).toBeInTheDocument();
    expect(screen.getByTestId("paper")).toBeInTheDocument();
  });

  it("climbs slowly and high in a narrow tube, at once and low in a wide one", async () => {
    renderWithProviders(<PapertowelPage />);
    await scene();
    typeWidth("0.03");
    act(() => void setSlider(P.time, 60));
    await says(line("60.0", "83.3", "11.0", "0.3"));
    typeWidth("0.9");
    await says(line("60.0", "3.3", "11.0", "0.3"));
  });

  it("stops in the paper when it has dried for two hours, and goes on without drying", async () => {
    renderWithProviders(<PapertowelPage />);
    await scene();
    act(() => void setSlider(P.time, 120));
    await says(line("120.0", "29.7", "11.8"));
    act(() => void setSlider(P.drying, 0));
    await says(line("120.0", "29.7", "17.3", "0.4"));
  });

  it("does not climb at a right angle", async () => {
    renderWithProviders(<PapertowelPage />);
    await scene();
    act(() => void setSlider(P.angle, 90));
    await says(S.never);
  });

  it("runs from the first touch to two hours, and starts over from there", async () => {
    // Frames of a twentieth of a second, handed out by the test.
    const waiting = new Map<number, FrameRequestCallback>();
    let id = 0;
    let now = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      waiting.set(++id, callback);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (gone: number) => void waiting.delete(gone));
    const frames = (count: number) => {
      for (let k = 0; k < count; k++) {
        now += 50;
        const due = [...waiting.values()];
        waiting.clear();
        act(() => due.forEach((callback) => callback(now)));
      }
    };
    renderWithProviders(<PapertowelPage />);
    await scene();
    act(() => void setSlider(P.time, 0));
    await says(S.touch);
    act(() => void setSlider(P.time, 119));
    press(PLAY.run);
    frames(20);
    await says(line("120.0", "29.7", "11.8"));
    press(PLAY.start);
    frames(10);
    const after = screen.getAllByRole("status").map((element) => element.textContent);
    expect(after).not.toContain(line("120.0", "29.7", "11.8"));
  }, 60_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<PapertowelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(line("10.0", "7.4", "6.4", "2.6"));
    act(() => fireEvent.click(buttons[5]));
    await says(line("10.0", "29.7", "6.4", "2.6"));
  });

  it("previews the climb, no controls", async () => {
    renderWithProviders(<PapertowelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
