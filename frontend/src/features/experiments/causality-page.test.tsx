/**
 * The page about seeing a cause against the engine's defaults (`src/test/experiments.ts`): the film and the charts, every equation explained; the
 * film's run and its stop; the model's line with a limit and without; the reader's own run of 21; the check cases' "Set it up"; and the preview.
 * Frames are stepped by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CausalityPage, CausalityPreview } from "./causality-page";

const C = E.causality;
const S = C.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string | number>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line));
const line = () => plain(screen.getByTestId("line").textContent);
const film = () => screen.findByRole("img", { name: C.view_film });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const across = (ball: "blue" | "red") => Number(screen.getByTestId(ball).getAttribute("cx"));

let frames: FrameRequestCallback[] = [];
let now = 0;
/** One frame, a twentieth of a second after the last. */
const frame = () =>
  act(() => {
    now += 50;
    const due = frames;
    frames = [];
    for (const run of due) run(now);
  });
const pass = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) frame();
};

/** The run of 21 films, film `n` answered as told. */
const judge = (answer: (n: number) => string) => {
  press(C.play.judge);
  expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  for (let n = 1; n <= 21; n += 1) {
    expect(line()).toBe(fill(S.look, { film: n, all: 21 }));
    // An answer before the film is over does not count.
    press(C.play.pushed);
    for (let i = 0; i < 80 && line() !== fill(S.ask, { film: n, all: 21 }); i += 1) frame();
    expect(line()).toBe(fill(S.ask, { film: n, all: 21 }));
    press(answer(n));
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 1e7;
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => frames.push(run));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("did it push", () => {
  it("draws the film and the charts, every equation explained, and says where the limit is", async () => {
    renderWithProviders(<CausalityPage />);
    await film();
    for (const name of [C.view_chart, C.view_groups]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, seven check cases.
    expect(legends()).toHaveLength(12);
    expect(line()).toBe(fill(S.limit, { wait: 100, share: 72, limit: 164 }));
    expect(screen.getAllByTestId("study")).toHaveLength(7);
    expect(screen.getByTestId("limit")).toBeInTheDocument();
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
  });

  it("runs the film when asked, the red ball after the blue one, and stops it", async () => {
    renderWithProviders(<CausalityPage />);
    await film();
    const [blue, red] = [across("blue"), across("red")];
    press(C.play.show);
    expect(screen.queryByTestId("path")).not.toBeInTheDocument();
    pass(0.7);
    expect(across("blue")).toBeGreaterThan(blue);
    expect(across("red")).toBe(red);
    pass(1.3);
    expect(across("red")).toBeGreaterThan(red + 100);
    // Over: the last picture stays, and the film can be shown again.
    press(C.play.show);
    expect(across("red")).toBe(red);
    press(C.play.stop);
    expect(across("blue")).toBe(blue);
    expect(screen.getByTestId("path")).toBeInTheDocument();
  });

  it("says when even no wait leaves it under one half, and shows the study only where it had a film", async () => {
    renderWithProviders(<CausalityPage />);
    await film();
    act(() => fireEvent.click(screen.getByRole("radio", { name: /^75/ })));
    setSlider(C.play.angle, 60);
    setSlider(C.play.wait, 0);
    await waitFor(() => expect(line()).toBe(fill(S.no_limit, { wait: 0, share: 13 })));
    expect(screen.queryByTestId("limit")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("study")).toHaveLength(7);
    setSlider(C.play.angle, 52.5);
    await waitFor(() => expect(screen.queryByTestId("study")).not.toBeInTheDocument());
  });

  it("lets the reader judge 21 films and tells him his limit", async () => {
    renderWithProviders(<CausalityPage />);
    await film();
    judge(() => C.play.pushed);
    expect(line()).toBe(fill(S.over, { above: 267, fitting: 21, all: 21 }));
    expect(screen.getAllByTestId("own")).toHaveLength(7);
    // His answers belong to films straight on.
    setSlider(C.play.angle, 30);
    await waitFor(() => expect(screen.queryByTestId("own")).not.toBeInTheDocument());
    expect(line()).toBe(fill(S.limit, { wait: 100, share: 49, limit: 96 }));
  }, 180_000);

  it("tells no limit when the answers fit none better than guessing", async () => {
    // The films stay in their order, the shortest waits first.
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    renderWithProviders(<CausalityPage />);
    await film();
    // A push only after the four shortest waits: the wrong way round.
    judge((n) => (n > 12 ? C.play.pushed : C.play.alone));
    expect(line()).toBe(fill(S.unclear, { fitting: 12, guessed: 90, all: 21 }));
  }, 180_000);

  it("breaks a run off without a result", async () => {
    renderWithProviders(<CausalityPage />);
    await film();
    press(C.play.judge);
    pass(0.5);
    press(C.play.stop);
    expect(line()).toBe(fill(S.limit, { wait: 100, share: 72, limit: 164 }));
    expect(screen.queryByTestId("own")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CausalityPage />);
    await film();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(7);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(line()).toBe(fill(S.limit, { wait: 100, share: 48, limit: 96 })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(line()).toBe(fill(S.limit, { wait: 0, share: 60, limit: 29 })));
  });

  it("previews the film with the red ball on its way, no controls", async () => {
    renderWithProviders(<CausalityPreview paused />);
    await film();
    expect(across("red")).toBeGreaterThan(200);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
