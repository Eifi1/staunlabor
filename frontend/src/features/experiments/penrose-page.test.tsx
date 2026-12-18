/**
 * Kites and darts against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the patch, the trick's chart and every equation
 * explained, the sun cut three times first; cut to five, 445 kites and 275
 * darts, 1.618182 a dart, and put back together; the star; the aces ringed
 * and counted; the check cases' "Set it up"; and the preview. The counts are
 * the port's (held to the engine by `simulate.test.ts`).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PenrosePage, PenrosePreview } from "./penrose-page";
import { useTried } from "./tried";

const PE = E.penrose;
const P = PE.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line under the patch. */
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.length)?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("img", { name: PE.view_patch });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const cut = (steps: number, kites: string, darts: string, ratio: string) =>
  fill(P.status.cut, { steps, kites, darts, ratio, phi: "1.6180" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("kites and darts", () => {
  it("draws the patch and the trick's chart, every equation explained, and starts with the sun cut three times", async () => {
    renderWithProviders(<PenrosePage />);
    await ready();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(cut(3, "65", "40", "1.6250"));
    expect(sliderText(P.steps)).toMatch(/^3\b/);
    expect(screen.getByText(PE.model.vertices)).toBeInTheDocument();
    expect(screen.getByText(PE.sweet.never)).toBeInTheDocument();
  });

  it("cuts to five: 445 kites and 275 darts, 1.618182 a dart; and puts the pieces together again", async () => {
    renderWithProviders(<PenrosePage />);
    await ready();
    press(P.cut);
    press(P.cut);
    await waitFor(() => expect(status()).toBe(cut(5, "445", "275", "1.6182")));
    expect(tile(P.ratio)).toContain("1.618182");
    expect(tile(P.vertices)).toContain("681");
    press(P.join);
    await waitFor(() => expect(status()).toBe(cut(4, "170", "105", "1.6190")));
  });

  it("starts from the star, and from the sun with nothing cut", async () => {
    renderWithProviders(<PenrosePage />);
    await ready();
    pick(P.starts.star);
    await waitFor(() => expect(status()).toBe(cut(3, "40", "25", "1.6000")));
    for (let i = 0; i < 3; i++) press(P.join);
    await waitFor(() => expect(status()).toBe(P.status.star));
    expect(screen.getByRole("button", { name: P.join })).toBeDisabled();
    pick(P.starts.sun);
    await waitFor(() => expect(status()).toBe(P.status.sun));
  });

  it("rings the aces and counts them: 35 inside the sun cut three times", async () => {
    renderWithProviders(<PenrosePage />);
    await ready();
    pick(P.figures.ace);
    const label = fill(P.ringed, { name: P.figures.ace });
    await waitFor(() => expect(tile(label)).toContain("35"));
    pick(P.marks_of.arcs);
    pick(P.marks_of.halves);
    expect(screen.getByText(P.caption_halves)).toBeInTheDocument();
  });

  it("sets up the cases: the star cut five times, then the sun cut seven", async () => {
    renderWithProviders(<PenrosePage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(cut(5, "275", "170", "1.6176")));
    expect(screen.getByRole("radio", { name: P.starts.star })).toBeChecked();
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(cut(7, "3,050", "1,885", "1.6180")));
    expect(screen.getByRole("button", { name: P.cut })).toBeDisabled();
  });

  it("previews the sun being cut, no controls", async () => {
    renderWithProviders(<PenrosePreview paused />);
    expect(await screen.findByRole("img", { name: PE.view_patch })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
