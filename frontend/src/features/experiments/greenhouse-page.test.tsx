/**
 * Why the earth does not freeze, the page against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the radiation and the
 * trick's drawing, every equation explained; the ground bare at −18.6 °C with
 * its balance at 14.9 °C, 33.5 K warmer for the air; the air that absorbs
 * everything; twice the CO₂, 1.13 K, 2.29 K with the water vapour; the clock
 * run; a check case's "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its clock moves at two
 * years a second, so a status that names the ground's temperature is matched
 * by its words, not its figure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GreenhousePage, GreenhousePreview } from "./greenhouse-page";

const G = E.greenhouse;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the ground now. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** A status line with its changing figures as any number. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[−\\d.]+")}$`);
/** A figure shown somewhere on the page: in a tile, the drawing or the trick. */
const shows = (text: string) => screen.getAllByText(text).length > 0;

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

describe("why the earth does not freeze", () => {
  it("draws the radiation and the trick, every equation explained, the ground bare at −18.6 °C", async () => {
    renderWithProviders(<GreenhousePage />);
    await scene();
    expect(screen.getByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(G.play.status.ready, { t: "−18.6", target: "14.9", year: "0.0" }));
    expect(screen.getByText(G.model.ground_numbers)).toBeInTheDocument();
    expect(screen.getByText(G.sweet.numbers)).toBeInTheDocument();
    expect(shows("33.5") && shows("238.2") && shows("2.0")).toBe(true);
    expect(screen.queryByText(G.play.capped)).not.toBeInTheDocument();
  });

  it("an air that absorbs everything makes the ground 29.6 °C warm, and twice the CO₂ caps it", async () => {
    renderWithProviders(<GreenhousePage />);
    await scene();
    setSlider(G.play.absorbed, "1");
    await waitFor(() => expect(shows("29.6")).toBe(true));
    setSlider(G.play.co2, "556");
    await waitFor(() => expect(screen.getByText(G.play.capped)).toBeInTheDocument());
  });

  it("twice the CO₂ warms by 1.13 K, with the water vapour by 2.29 K", async () => {
    renderWithProviders(<GreenhousePage />);
    await scene();
    setSlider(G.play.co2, "556");
    await waitFor(() => expect(shows("1.13")).toBe(true));
    expect(shows("3.71")).toBe(true);
    act(() => fireEvent.click(screen.getByRole("radio", { name: G.play.vapour_on })));
    await waitFor(() => expect(shows("2.29")).toBe(true));
  });

  it("runs the clock: the ground warms towards its balance", async () => {
    renderWithProviders(<GreenhousePage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).toMatch(shaped(G.play.status.warming)));
  });

  it("sets up a case: its earth, the ground in its balance at 278 ppm", async () => {
    renderWithProviders(<GreenhousePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(G.play.status.balance, { t: "15.2" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toMatch(shaped(G.play.status.warming)));
  });

  it("previews the earth warming from bare, no controls", async () => {
    renderWithProviders(<GreenhousePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
