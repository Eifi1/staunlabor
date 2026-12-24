/**
 * When a slope lets go, the page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the slope, the chart and the
 * trick's drawing, every equation explained; the page's slab waiting, held 2.4
 * times over; at 29 degrees the layer cracks and the slab stays, at 31 it goes;
 * the large avalanche's figures; a slab too heavy for its layer; two angles that
 * a tenth would not tell apart; a check case's "Set it up"; and the preview.
 *
 * The film runs on once started, so a status that names a speed is matched by
 * its words, not its figures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AvalanchePage, AvalanchePreview } from "./avalanche-page";

const A = E.avalanche;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the slab does. */
const status = () =>
  screen.getAllByRole("status").find((element) => /pull|crack|slab|avalanche/i.test(element.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: A.view_scene });
/** A status line with its changing figures as any number. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[\\d.,]+")}$`);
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

describe("when a slope lets go", () => {
  it("draws the slope, the chart and the trick, every equation explained, the slab held", async () => {
    renderWithProviders(<AvalanchePage />);
    await scene();
    expect(screen.getByRole("img", { name: A.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: A.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toHaveTextContent(fill(A.play.status.ready, { n: "2.4" }));
    expect(shows("29.7") && shows("1.63") && shows("2.39")).toBe(true);
    expect(shows(fill(A.scene.glue, { kpa: "1.00" }))).toBe(true);
    expect(screen.getByRole("link", { name: "slf.ch" })).toHaveAttribute("href", "https://www.slf.ch");
  });

  it("at 29 degrees the layer cracks and the slab stays, its bond gone", async () => {
    renderWithProviders(<AvalanchePage />);
    await scene();
    press(A.play.gentle);
    await waitFor(() => expect(status()).toHaveTextContent(fill(A.play.status.stays, { slope: "29", rest: "29.7" })));
    expect(shows(fill(A.scene.glue, { kpa: "0.00" })) && shows(A.chart.stays)).toBe(true);
  });

  it("at 31 degrees it goes", async () => {
    renderWithProviders(<AvalanchePage />);
    await scene();
    press(A.play.steep);
    await waitFor(() => expect(status()?.textContent).toMatch(shaped(A.play.status.slides)));
    expect(shows(A.chart.end)).toBe(true);
  });

  it("gives the large avalanche's 104 km/h, and tells a slab too heavy for its layer", async () => {
    renderWithProviders(<AvalanchePage />);
    await scene();
    press(A.play.big);
    await waitFor(() => expect(shows("104")).toBe(true));
    setSlider(A.play.slope, "45");
    await waitFor(() => expect(status()).toHaveTextContent(A.play.status.weak));
  });

  it("says 30.96 where 31.0 would name the slope's own angle", async () => {
    renderWithProviders(<AvalanchePage />);
    await scene();
    setSlider(A.play.friction, "0.6");
    press(A.play.steep);
    await waitFor(() => expect(status()).toHaveTextContent("30.96°"));
  });

  it("sets up a case: the roughest layer at 34 degrees, where the slab stays", async () => {
    renderWithProviders(<AvalanchePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toHaveTextContent(fill(A.play.status.stays, { slope: "34", rest: "34.2" })));
  });

  it("previews the slope, no controls", async () => {
    renderWithProviders(<AvalanchePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
