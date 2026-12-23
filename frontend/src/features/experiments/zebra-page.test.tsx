/**
 * How the zebra gets its stripes against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the skin, Turing's ring and the
 * trick's drawing, every equation explained; the zebra waiting, its pattern
 * to grow 4.8 cells apart above the threshold of 16.66, its ring's rule
 * 4.14; the cheetah at a press, 6.0 cells and 7.63, spotted once it has run;
 * equal speeds' "Set it up" leaving the skin even; and the preview.
 *
 * The twin waits for its first action; once it runs, its time units go at
 * the chosen pace, the fastest sixty a second, so the cheetah's spots are
 * read soon after.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ZebraPage, ZebraPreview } from "./zebra-page";

const P = E.zebra;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the controls: waiting, no pattern, growing, what the skin shows. */
const status = () =>
  screen.getAllByRole("status").find((element) => /D_v\/D_u|time units/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const skin = () => screen.findByRole("img", { name: P.view_skin });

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

describe("how the zebra gets its stripes", () => {
  it("draws the skin, the ring and the trick, every equation explained, the zebra waiting", async () => {
    renderWithProviders(<ZebraPage />);
    await skin();
    expect(screen.getByRole("img", { name: P.view_ring })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.play.status.start, { r: "20.0", c: "16.66", l: "4.8" }));
    expect(screen.getByText(fill(P.ring.rule, { x: "4.14" }))).toBeInTheDocument();
    expect(screen.getByText(P.model.wave_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.tail_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    expect(sliderText(P.play.supply)).toMatch(/^1\.55/);
  });

  it("sets the cheetah at a press, 6.0 cells above 7.63, and grows its spots", async () => {
    renderWithProviders(<ZebraPage />);
    await skin();
    press(P.play.coats.cheetah);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { r: "20.0", c: "7.63", l: "6.0" })));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.speeds.fast })));
    press("Start");
    const spotted = new RegExp(`${fill(P.play.status.spots, { t: "\\d+", n: "\\d+" }).replace(".", "\\.")}`);
    await waitFor(() => expect(status()).toMatch(spotted), { timeout: 60_000 });
  }, 180_000);

  it("leaves the skin even with equal speeds, the first case's setup", async () => {
    renderWithProviders(<ZebraPage />);
    await skin();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(P.play.status.none, { r: "1.0", c: "16.66" })));
    expect(screen.getByText(P.ring.none)).toBeInTheDocument();
  });

  it("previews the zebra's skin, no controls", async () => {
    renderWithProviders(<ZebraPreview paused />);
    expect(await skin()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
