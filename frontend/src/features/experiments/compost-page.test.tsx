/**
 * The compost heap's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the heap and the trick's drawing,
 * every equation explained; the heap built at 15 °C, its figures 68.4 °C on
 * day 4.7; a quarter of a cubic metre at 28.3 °C, air at 5 °C too cold; the
 * clock run and the heap turned; the check cases' "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its clock moves at three
 * days a second, so a status that names the heap's temperature is matched by
 * its words, not its figure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CompostPage, CompostPreview } from "./compost-page";

const C = E.compost;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the heap's state now. */
const status = () =>
  screen.getAllByRole("status").find((element) => /°C|%/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: C.view_scene });
/** A status line with its changing figures as any number. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[\\d.]+")}$`);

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

describe("the compost heap", () => {
  it("draws the heap and the trick, every equation explained, built at 15 °C", async () => {
    renderWithProviders(<CompostPage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(C.play.status.built, { t: "15.0" }));
    expect(screen.getByText(C.model.heat_numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText("68.4")).toBeInTheDocument();
    expect(screen.getByText("4.7")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: C.play.turn })).toBeDisabled();
  });

  it("a quarter of a cubic metre stays cool, and at 5 °C nothing eats", async () => {
    renderWithProviders(<CompostPage />);
    await scene();
    setSlider(C.play.volume, "0.25");
    await waitFor(() => expect(screen.getByText("28.3")).toBeInTheDocument());
    setSlider(C.play.air, "5");
    await waitFor(() => expect(status()).toBe(fill(C.play.status.cold, { air: "5", least: "5" })));
  });

  it("runs the clock, and a turn mixes the rim into the core", async () => {
    renderWithProviders(<CompostPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).not.toBe(fill(C.play.status.built, { t: "15.0" })));
    await waitFor(() => expect(screen.getByRole("button", { name: C.play.turn })).toBeEnabled());
    press(C.play.turn);
    await waitFor(() => expect(status()).toMatch(shaped(C.play.status.turned)));
  });

  it("sets up a case: the page's heap built afresh, the clock running", async () => {
    renderWithProviders(<CompostPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).not.toBe(fill(C.play.status.built, { t: "15.0" })));
  });

  it("previews the heap warming and cooling, no controls", async () => {
    renderWithProviders(<CompostPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
