/**
 * The oil drop's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three views, every equation explained; the first drop sinking, rising,
 * held and let fall; the second; all ten, with both viscosities; the check cases' "Set it up"; and the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MillikanPage, MillikanPreview } from "./millikan-page";
import { useTried } from "./tried";

const M = E.millikan;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const chamber = () => screen.findByRole("img", { name: M.view_chamber });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself, and a fall is timed at once: what is read here does not wait for a frame.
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

describe("drops that carry whole helpings only", () => {
  it("draws the chamber, the charges and the two steps, every equation explained, the first drop sinking", async () => {
    renderWithProviders(<MillikanPage />);
    expect(await chamber()).toBeInTheDocument();
    for (const name of [M.view_charges, M.view_forces]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    await says(S.sinking);
    expect(screen.getByRole("button", { name: M.play.fall })).toBeDisabled();
  });

  it("holds the first drop at 3440 V, times it, and says that one alone tells no helping", async () => {
    renderWithProviders(<MillikanPage />);
    await chamber();
    setSlider(M.play.volts, "4000");
    await says(S.rising);
    setSlider(M.play.volts, "3440");
    await says(fill(S.still, { u: "3,440" }));
    press(M.play.fall);
    await says(fill(S.one, { q: "6.41" }));
    expect(screen.getByText(fill(M.scene.clock, { s: "37.5" }))).toBeInTheDocument();
  });

  it("finds a double helping after the second drop", async () => {
    renderWithProviders(<MillikanPage />);
    await chamber();
    setSlider(M.play.volts, "3440");
    press(M.play.fall);
    press(M.play.next);
    setSlider(M.play.volts, "2720");
    press(M.play.fall);
    await says(fill(S.shared, { q: "3.19", n: "2", e: "3.20" }));
  });

  it("finds 1.60 in ten drops, 1.59 with Millikan's viscosity, and starts a new series", async () => {
    renderWithProviders(<MillikanPage />);
    await chamber();
    press(M.play.ten);
    await says(fill(S.shared, { q: "6.41", n: "10", e: "1.60" }));
    expect(screen.getByRole("button", { name: M.play.next })).toBeDisabled();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.air_1913 })));
    await says(fill(S.shared, { q: "6.35", n: "10", e: "1.59" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MillikanPage />);
    await chamber();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.one, { q: "25.61" }));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.shared, { q: "6.35", n: "10", e: "1.59" }));
  });

  it("previews the chamber, no controls", async () => {
    renderWithProviders(<MillikanPreview paused />);
    expect(await chamber()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
