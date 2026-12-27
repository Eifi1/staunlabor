/**
 * The balloon's page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation explained; the
 * balloon rolling with time and fallen; sliding on a slippery wall; a wall that never holds it; the clock that runs to the fall
 * and stops for a change; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ClingballoonPage, ClingballoonPreview } from "./clingballoon-page";
import { useTried } from "./tried";

const X = E.clingballoon;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read; hard spaces are kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pickWall = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the balloon on the wall", () => {
  it("hangs the balloon, draws the charts and the forces, every equation explained", async () => {
    renderWithProviders(<ClingballoonPage />);
    expect(await scene()).toBeInTheDocument();
    // The forces stand in the folded background, so by label.
    for (const name of [X.view_angle, X.view_forces, X.view_gap])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.fresh, { angle: "9.1", lasts: "12.2" }));
    expect(screen.getByTestId("hanging")).toBeInTheDocument();
    expect(screen.getByTestId("wall-charge")).toBeInTheDocument();
  });

  it("rolls the balloon down with time, and drops it with most of its charge", async () => {
    renderWithProviders(<ClingballoonPage />);
    await scene();
    act(() => void setSlider(P.time, 10));
    await says(fill(S.hangs, { time: "10.0", angle: "17.5", lasts: "12.2" }));
    act(() => void setSlider(P.time, 20));
    await says(fill(S.fell_rolls, { lasts: "12.2", left: "75" }));
    expect(screen.getByTestId("fallen")).toBeInTheDocument();
    expect(screen.queryByTestId("wall-charge")).not.toBeInTheDocument();
  });

  it("slides off a slippery wall before it rolls off", async () => {
    renderWithProviders(<ClingballoonPage />);
    await scene();
    act(() => void setSlider(P.friction, 0.2));
    act(() => void setSlider(P.time, 10));
    await says(fill(S.fell_slides, { lasts: "4.1", left: "91" }));
  });

  it("does not hold on paper, and has no curve and nothing to run then", async () => {
    renderWithProviders(<ClingballoonPage />);
    await scene();
    expect(screen.getByTestId("angles")).toBeInTheDocument();
    pickWall(P.walls.paper);
    await says(S.never_rolls);
    expect(screen.queryByTestId("angles")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: PLAY.start })).toBeDisabled();
    pickWall(P.walls.metal);
    await says(fill(S.fresh, { angle: "5.5", lasts: "22.0" }));
  });

  it("runs the clock up to the fall, and starts over from there", async () => {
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
    renderWithProviders(<ClingballoonPage />);
    await scene();
    press(PLAY.start);
    frames(20);
    expect(screen.getByTestId("hanging")).toBeInTheDocument();
    frames(200);
    await says(fill(S.fell_rolls, { lasts: "12.2", left: "75" }));
    press(PLAY.start);
    frames(5);
    expect(screen.getByTestId("hanging")).toBeInTheDocument();
  }, 60_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<ClingballoonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.fresh, { angle: "5.5", lasts: "22.0" }));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.fresh, { angle: "9.1", lasts: "4.1" }));
  });

  it("previews the balloon on the wall, no controls", async () => {
    renderWithProviders(<ClingballoonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("hanging")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
