/**
 * Where did the earth shake?'s page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the map, the seismograms and the
 * trick's chart, every equation explained; the whole record of the page's
 * quake at the start, found 8 km deep with magnitude 4; read to whole seconds,
 * found 1.7 km off and 20.5 km deep; the quake moved by the arrow keys; a
 * random quake; a new quake's waves on their way for a reader who did not ask
 * for reduced motion; the check cases' "Set it up"; and the preview.
 *
 * Mostly read for a reader who asked for reduced motion, for whom a new quake
 * goes straight to its whole record, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QuakePage, QuakePreview } from "./quake-page";
import { useTried } from "./tried";

const Q = E.quake;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: what the waves and the stations do. */
const status = () =>
  screen
    .getAllByRole("status")
    .find(
      (element) =>
        [Q.play.status.waiting, Q.play.status.two].includes(element.textContent ?? "") ||
        element.textContent?.includes(" km"),
    )?.textContent;
const map = () => screen.findByRole("group", { name: Q.view_map });
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("where did the earth shake?", () => {
  it("draws the map, the seismograms and the trick, every equation explained, the whole record at first", async () => {
    renderWithProviders(<QuakePage />);
    await map();
    expect(screen.getByRole("img", { name: Q.view_records })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: Q.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(fill(Q.play.status.found, { depth: "8.0", ml: "4.0" }));
    expect(screen.getByText("8.77")).toBeInTheDocument();
    expect(screen.getByText(fill(Q.play.station_note, { km: "70.1", swing: "8.11 µm" }))).toBeInTheDocument();
    expect(screen.getByText(Q.model.lag_numbers)).toBeInTheDocument();
    expect(screen.getByText(Q.sweet.numbers)).toBeInTheDocument();
  });

  it("read to whole seconds, finds the quake 1.7 km off and 20.5 km deep", async () => {
    renderWithProviders(<QuakePage />);
    await map();
    act(() => fireEvent.click(screen.getByRole("radio", { name: Q.play.seconds })));
    await waitFor(() => expect(status()).toBe(fill(Q.play.status.read, { miss: "1.7", depth: "20.5", ml: "4.0" })));
    expect(screen.getByText("9.00")).toBeInTheDocument();
  });

  it("moves the quake 5 km east with an arrow key, and the lags follow", async () => {
    renderWithProviders(<QuakePage />);
    const view = await map();
    act(() => fireEvent.keyDown(view, { key: "ArrowRight" }));
    await waitFor(() => expect(screen.getByText("8.53")).toBeInTheDocument());
    expect(screen.getByText("15.42")).toBeInTheDocument();
    expect(status()).toBe(fill(Q.play.status.found, { depth: "8.0", ml: "4.0" }));
  });

  it("strikes a random quake, found at its depth with its magnitude", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<QuakePage />);
    await map();
    act(() => fireEvent.click(screen.getByRole("button", { name: Q.play.random })));
    await waitFor(() => expect(status()).toBe(fill(Q.play.status.found, { depth: "13.0", ml: "3.5" })));
  });

  it("sends a new quake's waves on their way for a reader who did not ask for reduced motion", async () => {
    motion(false);
    renderWithProviders(<QuakePage />);
    const view = await map();
    act(() => fireEvent.keyDown(view, { key: "ArrowUp" }));
    await waitFor(() => expect(status()).toBe(Q.play.status.waiting));
  });

  it("sets up the three circles and the quake straight under Lac de Senin", async () => {
    renderWithProviders(<QuakePage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(Q.play.status.found, { depth: "0.0", ml: "4.0" })));
    expect(screen.getByText("9.59")).toBeInTheDocument();
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(Q.play.status.found, { depth: "33.0", ml: "4.0" })));
    expect(screen.getByText("4.13")).toBeInTheDocument();
  });

  it("previews the waves running out, no controls", async () => {
    renderWithProviders(<QuakePreview paused />);
    expect(await screen.findByRole("img", { name: Q.view_map })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
