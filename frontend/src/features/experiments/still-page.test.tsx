/**
 * The still's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the pot with its plates and the trick's drawing,
 * every equation explained; one boiling by hand, a plate each; the stop, and the
 * vapour that is the weaker beyond it; benzene and toluene without one, and
 * without the measured circles; the check cases' "Set it up"; the preview.
 *
 * The run itself is not waited for: the button and the slider do the boiling.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StillPage, StillPreview } from "./still-page";

const T = E.still;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how strong the liquid is and what one more boiling does. */
const status = () => screen.getAllByRole("status").find((element) => / %/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("two liquids boiled apart", () => {
  it("draws the pot and the trick, every equation explained, nothing boiled yet", async () => {
    renderWithProviders(<StillPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start, { w: "10.0", t: "91.6", next: "51.4" });
    expect(screen.queryAllByTestId("plate")).toHaveLength(0);
    expect(screen.getAllByTestId("measured")).toHaveLength(46);
    for (const line of [T.model.laar_numbers, T.model.again_numbers, T.computed.table, T.sweet.numbers]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("adds a plate and less strength with every boiling by hand", async () => {
    renderWithProviders(<StillPage />);
    await scene();
    press(T.play.once);
    await says(S.richer, { n: "1", w: "51.4", gain: "26.51" });
    press(T.play.once);
    await says(S.richer, { n: "2", w: "77.9", gain: "7.36" });
    expect(screen.getAllByTestId("plate")).toHaveLength(2);
    // The staircase: its foot, and two corners a boiling.
    expect(screen.getByTestId("stairs").getAttribute("points")?.split(" ")).toHaveLength(5);
  });

  it("gets stuck short of pure alcohol, and weaker from above", async () => {
    renderWithProviders(<StillPage />);
    await scene();
    setSlider(T.play.times, "20");
    await says(S.stuck, { w: "95.9", gain: "0.07", stop: "96.5" });
    expect(screen.getByRole("button", { name: T.play.once })).toBeDisabled();
    setSlider(T.play.start_spirit, "99");
    await says(S.stuck_above, { w: "97.5", gain: "0.06", stop: "96.5" });
    pick(T.play.views.end);
    expect(await scene()).toHaveTextContent("88");
  });

  it("boils benzene and toluene apart without a stop", async () => {
    renderWithProviders(<StillPage />);
    await scene();
    pick(T.play.pairs.alike);
    await says(S.alike_start, { w: "10.0", rest: "90.0", then: "79.1" });
    expect(screen.queryAllByTestId("measured")).toHaveLength(0);
    setSlider(T.play.times, "20");
    await says(S.alike, { n: "20", rest: "< 0.01", then: "< 0.01" });
    expect(screen.getByText(T.play.no_stop)).toBeInTheDocument();
  });

  it("sets up the third boiling's case and the pair that is alike", async () => {
    renderWithProviders(<StillPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.richer, { n: "3", w: "85.3", gain: "3.36" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.alike, { n: "6", rest: "3.6", then: "1.4" });
  });

  it("previews the pot, no controls", async () => {
    renderWithProviders(<StillPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
