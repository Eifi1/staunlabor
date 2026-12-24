/**
 * Why thunder rolls, the page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the flash, the thunder and the trick
 * drawn, every equation explained; 3 km away the first sound after 8.8 s, the
 * thunder 8.6 s long; dragged by hand through the silence, the thunder and its
 * end; "To the thunder"; on through the cloud 27 s; over the listener's head
 * nearest above; 25 km away nothing; a new flash; the sound switch; a check
 * case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThunderPage, ThunderPreview } from "./thunder-page";

const T = E.thunder;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
/** Whether a status line says exactly this. */
const says = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
const shows = (text: string) => screen.queryAllByText(text).length > 0;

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

describe("why thunder rolls", () => {
  it("draws the flash, its thunder and the trick, every equation explained, the flash still to come", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(says(fill(T.play.status.ready, { d: "3.0" }))).toBe(true);
    expect(shows("8.8") && shows("8.6") && shows("3.02")).toBe(true);
    expect(screen.getByText(T.model.warning)).toBeInTheDocument();
  });

  it("dragged by hand it waits in silence, cracks, rumbles and is over", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    setSlider(T.play.clock, "5");
    await waitFor(() => expect(says(fill(T.play.status.waiting, { near: "3.0", s: "8.8" }))).toBe(true));
    setSlider(T.play.clock, "9.3");
    await waitFor(() => expect(says(T.play.status.clap)).toBe(true));
    setSlider(T.play.clock, "15");
    await waitFor(() => expect(says(T.play.status.rumble)).toBe(true));
    setSlider(T.play.clock, "18");
    await waitFor(() => expect(says(fill(T.play.status.over, { s: "8.6", near: "3.0", far: "6.0" }))).toBe(true));
  });

  it("goes on to the thunder, a second before its first sound", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    press(T.play.skip);
    await waitFor(() => expect(says(fill(T.play.status.waiting, { near: "3.0", s: "8.8" }))).toBe(true));
    expect(Number(screen.getByRole<HTMLInputElement>("slider", { name: T.play.clock }).value)).toBeGreaterThan(7);
  });

  it("on through the cloud it lasts 27 seconds, over the head the nearest piece is above", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    press(T.play.flashes.cloud);
    await waitFor(() => expect(shows("27.2")).toBe(true));
    press(T.play.flashes.over);
    await waitFor(() =>
      expect(says(fill(T.play.status.waiting_above, { d: "10.0", near: "4.8", s: "14.1" }))).toBe(true),
    );
  });

  it("says it is silent where a far thunder pauses", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    setSlider(T.play.distance, "15");
    setSlider(T.play.run, "12");
    setSlider(T.play.clock, "72.65");
    await waitFor(() => expect(says(T.play.status.gap)).toBe(true));
  });

  it("does not call a nearby jag a piece up in the cloud", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    setSlider(T.play.distance, "0.2");
    setSlider(T.play.clock, "0.2");
    const above = T.play.status.waiting_above.split(".")[1];
    expect(screen.getAllByRole("status").some((line) => line.textContent?.includes(above))).toBe(false);
  });

  it("25 km away nothing is heard, and there is no thunder to go on to", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    press(T.play.flashes.far);
    await waitFor(() => expect(says(fill(T.play.status.silent, { d: "25.0" }))).toBe(true));
    expect(screen.getByText(T.chart.nothing)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.play.skip })).toBeDisabled();
  });

  it("a new flash has another zigzag and another thunder", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    press(T.play.new);
    await waitFor(() => expect(shows("3.02")).toBe(false));
  });

  it("keeps its sound off, and says so where the browser has none", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    const sound = screen.getByRole("switch");
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
  });

  it("sets up a case: the bolt 10 km away", async () => {
    renderWithProviders(<ThunderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(shows("29.4") && shows("4.1")).toBe(true));
  });

  it("previews the flash in mid-thunder, no controls", async () => {
    renderWithProviders(<ThunderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
