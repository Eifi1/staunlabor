/**
 * The shadow of the earth's core, the page against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the earth, the times and the
 * trick drawn, every equation explained; the station 120° away in the shadow of
 * a liquid core, reached with the inner core in it, and without a core; the S
 * wave stopped; Lehmann's sketch without S waves; a hand on the clock and on the
 * globe; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CorePage, CorePreview } from "./core-page";

const T = E.core;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const earth = () => screen.findByRole("img", { name: T.view_earth });
/** Whether a status line says exactly this. */
const says = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
const station = () => screen.getByRole<HTMLInputElement>("slider", { name: T.play.station });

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

describe("the shadow of the earth's core", () => {
  it("draws the earth, the times and the trick, every equation explained, the quake still to come", async () => {
    renderWithProviders(<CorePage />);
    const view = await earth();
    expect(screen.getByRole("img", { name: T.view_times })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_depth })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(says(fill(T.play.status.ready, { d: "120", km: "13,343" }))).toBe(true);
    expect(view).toHaveTextContent(T.scene.core);
    expect(view).not.toHaveTextContent(T.scene.inner);
    expect(view).not.toHaveTextContent(T.scene.shadow);
  });

  it("leaves the station at 120° in the shadow of a liquid core, and says so only when every wave is up", async () => {
    renderWithProviders(<CorePage />);
    const view = await earth();
    setSlider(T.play.clock, "18");
    await waitFor(() => expect(says(T.play.status.waiting)).toBe(true));
    press(T.play.all);
    await waitFor(() => expect(says(fill(T.play.status.p_dark, { from: "98", to: "144" }))).toBe(true));
    expect(view).toHaveTextContent(T.scene.shadow);
    expect(screen.getByRole("button", { name: T.play.all })).toBeDisabled();
  });

  it("reaches the same station through the inner core, and without any core", async () => {
    renderWithProviders(<CorePage />);
    const view = await earth();
    press(T.play.all);
    choose(T.play.earths.inner);
    await waitFor(() => expect(says(fill(T.play.status.p_inner, { min: "18.9", km: "5,156" }))).toBe(true));
    expect(view).toHaveTextContent(T.scene.inner);
    choose(T.play.earths.none);
    await waitFor(() => expect(says(fill(T.play.status.p_mantle, { min: "15.1", km: "3,549" }))).toBe(true));
    expect(view).not.toHaveTextContent(T.scene.core);
    expect(view).not.toHaveTextContent(T.scene.shadow);
  });

  it("stops the S wave at the liquid core", async () => {
    renderWithProviders(<CorePage />);
    await earth();
    choose(T.play.waves.s);
    press(T.play.all);
    await waitFor(() => expect(says(fill(T.play.status.s_dark, { from: "99" }))).toBe(true));
    setSlider(T.play.station, "90");
    await waitFor(() => expect(says(fill(T.play.status.s_mantle, { min: "23.9", km: "2,583" }))).toBe(true));
  });

  it("has no S wave in Lehmann's sketch, whose shadow lies from 113 to 154 degrees", async () => {
    renderWithProviders(<CorePage />);
    await earth();
    choose(T.play.waves.s);
    choose(T.play.earths.sketch);
    await waitFor(() => expect(screen.getByRole("radio", { name: T.play.waves.p })).toBeChecked());
    expect(screen.getByRole("radio", { name: T.play.waves.s })).toBeDisabled();
    press(T.play.all);
    await waitFor(() => expect(says(fill(T.play.status.p_dark, { from: "113", to: "154" }))).toBe(true));
  });

  it("starts the waves over when another earth is chosen before they are all up", async () => {
    renderWithProviders(<CorePage />);
    await earth();
    setSlider(T.play.clock, "10");
    choose(T.play.earths.inner);
    await waitFor(() => expect(says(fill(T.play.status.ready, { d: "120", km: "13,343" }))).toBe(true));
  });

  it("sets up a case: Lehmann's far edge", async () => {
    renderWithProviders(<CorePage />);
    await earth();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(station().value).toBe("154"));
    expect(screen.getByRole("radio", { name: T.play.earths.sketch })).toBeChecked();
    expect(screen.getByText(T.play.notes.sketch)).toBeInTheDocument();
  });

  it("previews the waves under way, no controls", async () => {
    renderWithProviders(<CorePreview paused />);
    expect(await earth()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
