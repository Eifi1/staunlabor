/**
 * The page of the pins that are music against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drum, its comb and the grid, every equation explained; a pin set and pulled; the spare teeth taken away; a slower drum; the empty
 * drum; the arrow keys; the check cases' "Set it up"; the run; the sound greyed out where there is none; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MusicboxPage, MusicboxPreview } from "./musicbox-page";
import { useTried } from "./tried";

const G = E.musicbox;
const { status: STATUS } = G.play;
const drum = () => screen.findByRole("img", { name: G.view_drum });
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((status) => plain(status.textContent))).toContain(plain(line)),
  );
const caught = (n: number, pins: number) =>
  STATUS.caught.replace("{{caught}}", String(n)).replace("{{pins}}", String(pins));
const spare = (n: number) => STATUS.spare.replace("{{spare}}", String(n));
/** The button of a place in the grid. */
const place = (note: string, step: number) =>
  screen.getByRole("button", {
    name: G.play.place.replace("{{note}}", note).replace("{{place}}", String(step)),
  });
const teeth = () => screen.getAllByTestId("tooth").length;

function reduceMotion(reduced: boolean) {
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
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the pins that are music", () => {
  it("draws the drum over a comb of 14 teeth, every equation explained", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    expect(teeth()).toBe(14);
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(spare(6));
  });

  it("chokes six notes when the spare teeth are taken away, none on a drum of 16 s", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    act(() => fireEvent.click(screen.getByRole("switch", { name: G.play.spare })));
    await says(caught(6, 14));
    expect(teeth()).toBe(8);
    setSlider(G.play.turn, "16");
    await says(STATUS.clean);
  });

  it("takes a pin where the reader presses, and gives it back", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    act(() => fireEvent.click(screen.getByRole("button", { name: G.play.clear })));
    await says(STATUS.empty);
    act(() => fireEvent.click(place(G.notes.n4, 3)));
    await says(STATUS.clean);
    expect(place(G.notes.n4, 3)).toHaveAttribute("aria-pressed", "true");
    act(() => fireEvent.click(place(G.notes.n4, 4)));
    await says(spare(1));
    act(() => fireEvent.click(place(G.notes.n4, 4)));
    act(() => fireEvent.click(place(G.notes.n4, 3)));
    await says(STATUS.empty);
  });

  it("goes from place to place with the arrow keys, round the drum", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    const first = place(G.notes.n0, 1);
    act(() => first.focus());
    act(() => void fireEvent.keyDown(first, { key: "ArrowRight" }));
    expect(place(G.notes.n1, 1)).toHaveFocus();
    act(() => void fireEvent.keyDown(place(G.notes.n1, 1), { key: "ArrowUp" }));
    expect(place(G.notes.n1, 16)).toHaveFocus();
  });

  it("plays another tune", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    act(() => fireEvent.click(screen.getByRole("radio", { name: G.play.tunes.scale })));
    await says(STATUS.clean);
  });

  it("sets up the slow drum and the crowded one", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(G.play.turn)).toMatch(/^17/));
    await says(STATUS.clean);
    act(() => fireEvent.click(buttons[5]));
    await says(spare(3));
    expect(teeth()).toBe(11);
  });

  it("turns the drum where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<MusicboxPage />);
    const scene = await drum();
    const pins = () => [...scene.querySelectorAll("ellipse")].map((pin) => pin.getAttribute("cy")).join();
    const first = pins();
    await waitFor(() => expect(pins()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<MusicboxPage />);
    await drum();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the drum and its comb, no controls", async () => {
    renderWithProviders(<MusicboxPreview paused />);
    expect(await drum()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
