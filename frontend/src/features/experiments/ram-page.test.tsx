/**
 * The pump without a motor's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the ram, its beat and the trick
 * drawn, every equation explained; at rest until started, then rising; a tank
 * above the hammer's 168.5 m lifts nothing; a valve set above the water's top
 * speed of 2.17 m/s never shuts; the check cases' "Set it up"; and the preview.
 *
 * Once it runs, the twin's clock moves at a quarter of real time, so a status
 * that names the speed is matched by its words, not its figure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RamPage, RamPreview } from "./ram-page";

const R = E.ram;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: at rest, rising, lifting, shut, too weak or never shutting. */
const status = () =>
  screen.getAllByRole("status").find((element) => /m\/s|ram|m:|nothing|still/.test(element.textContent ?? ""))
    ?.textContent;
const scene = () => screen.findByRole("img", { name: R.view_scene });
/** A status line with its changing speed as any figure. */
const shaped = (line: string, values: Record<string, string>) =>
  new RegExp(
    `^${fill(line, values)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace("\\{\\{v\\}\\}", "-?[\\d.]+")}$`,
  );
const start = () => act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
const sliderValue = (name: string) => Number((screen.getByRole("slider", { name }) as HTMLInputElement).value);

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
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

describe("the pump without a motor", () => {
  it("draws the ram, its beat and the trick, every equation explained, the water at rest", async () => {
    renderWithProviders(<RamPage />);
    await scene();
    expect(screen.getByRole("img", { name: R.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(R.play.status.rest);
    expect(screen.getByText(R.model.lifted_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.computed.numbers)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(R.trick.ceiling, { m: "168.5" }))).toBeInTheDocument();
    expect(screen.getByText(fill(R.trick.here, { p: "7.25" }))).toBeInTheDocument();
  });

  it("started, the water speeds up towards the valve's 1.2 m/s", async () => {
    renderWithProviders(<RamPage />);
    await scene();
    start();
    await waitFor(() => expect(status()).toMatch(shaped(R.play.status.open, { vc: "1.20" })));
  });

  it("a tank above 168.5 m: the hammer's 165 m lift nothing", async () => {
    renderWithProviders(<RamPage />);
    await scene();
    setSlider(R.play.delivery, "170");
    start();
    await waitFor(() => expect(status()).toBe(fill(R.play.status.weak, { hammer: "165", hd: "170" })));
  });

  it("a valve set at 2.2 m/s never shuts: the water tops out at 2.17 m/s", async () => {
    renderWithProviders(<RamPage />);
    await scene();
    setSlider(R.play.closing, "2.2");
    start();
    await waitFor(() => expect(status()).toBe(fill(R.play.status.run, { top: "2.17", vc: "2.20" })));
  });

  it("sets up Montgolfier's ram and Wikipedia's, started from rest", async () => {
    renderWithProviders(<RamPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderValue(R.play.diameter)).toBeCloseTo(108.3, 1));
    await waitFor(() => expect(status()).toMatch(shaped(R.play.status.open, { vc: "1.22" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderValue(R.play.delivery)).toBe(10));
  });

  it("previews the ram beating, no controls", async () => {
    renderWithProviders(<RamPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
