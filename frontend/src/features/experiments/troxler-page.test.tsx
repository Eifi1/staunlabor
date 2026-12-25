/**
 * The vanishing ring's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * field and the charts, every equation explained; two times taken with the one button and their average, forgotten with another
 * edge; what the model says of a soft, a sharp and a very soft edge; another drawn minute; the check cases' "Set it up"; and
 * the preview.
 *
 * The stopwatch reads `performance.now()`, which is set by hand here, so no test waits.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TroxlerPage, TroxlerPreview } from "./troxler-page";

const T = E.troxler;
const P = T.play;
/** Hard and plain spaces alike: the testing library reads both as one. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(plain(line)),
  );
const reads = (line: string) => expect(screen.getByText(line)).toBeInTheDocument();
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const field = () => screen.findByRole("img", { name: T.view_field });

/** One stare of so many milliseconds on the page's stopwatch. */
function stare(ms: number) {
  const now = vi.spyOn(performance, "now");
  now.mockReturnValue(1000);
  press(P.start);
  now.mockReturnValue(1000 + ms);
  press(P.gone);
  now.mockRestore();
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("stare until it is gone", () => {
  it("draws the ring and the charts, every equation explained", async () => {
    renderWithProviders(<TroxlerPage />);
    await field();
    for (const name of [T.view_run, T.view_edge, T.view_wait]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(P.status.ready);
  });

  it("takes the visitor's times with one button and averages them, until the ring is another", async () => {
    renderWithProviders(<TroxlerPage />);
    await field();
    stare(8000);
    const first = fill(P.status.done, { seconds: "8.0" });
    await says(first);
    stare(12000);
    const both = fill(P.status.mean, { tries: "2", mean: "10.0" });
    await says(`${fill(P.status.done, { seconds: "12.0" })} ${both}`);
    choose(P.edge_names.sharp);
    await says(P.status.ready);
  });

  it("stops the watch and forgets the times at a restart", async () => {
    renderWithProviders(<TroxlerPage />);
    await field();
    press(P.start);
    await says(P.status.running);
    press(PLAY.restart);
    await says(P.status.ready);
    expect(screen.getByRole("button", { name: P.start })).toBeInTheDocument();
  });

  it("expects ten seconds of the soft edge, minutes of the sharp one, and no help from a jump at a very soft one", async () => {
    renderWithProviders(<TroxlerPage />);
    await field();
    const seconds = fill(P.wait.seconds, { value: "10.4" });
    reads(fill(P.expects.pause, { pause: "2.0", percent: "16", wait: seconds }));
    choose(P.edge_names.sharp);
    const minutes = fill(P.wait.minutes, { value: "7" });
    reads(fill(P.expects.pause, { pause: "6.6", percent: "0.27", wait: minutes }));
    choose(P.edge_names.softest);
    reads(fill(P.expects.at_once, { still: "6.6" }));
  });

  it("says when the wait is longer than two hours", async () => {
    renderWithProviders(<TroxlerPage />);
    await field();
    choose(P.edge_names.sharp);
    setSlider(P.jumps, "3");
    await waitFor(() => expect(screen.getByText((text) => text.includes(P.wait.hours))).toBeInTheDocument());
  });

  it("draws one minute and another", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.25);
    renderWithProviders(<TroxlerPage />);
    await field();
    const shown = () => screen.getByRole("img", { name: T.view_run }).querySelector("polyline")?.getAttribute("points");
    const before = shown();
    press(T.run.again);
    await waitFor(() => expect(shown()).not.toBe(before));
  });

  it("sets up the study's edge", async () => {
    renderWithProviders(<TroxlerPage />);
    await field();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.edge)).toMatch(/^0\.48\b/));
    expect(sliderText(P.strength)).toMatch(/^1\.8/);
  });

  it("previews the cross and its ring", async () => {
    renderWithProviders(<TroxlerPreview />);
    expect(await screen.findByRole("img", { name: T.view_preview })).toBeInTheDocument();
  });
});
