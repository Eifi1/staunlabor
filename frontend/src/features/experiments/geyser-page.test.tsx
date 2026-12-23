/**
 * Why a geyser takes breaks, the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the shaft, the wait and the
 * trick drawn, every equation explained; the shaft filling as the page opens, 92
 * minutes from eruption to eruption and a jet of 40 m; to the eruption, where the
 * top is about to boil; heated too weakly it stays a spring without a jet; short
 * eruptions come after 66 minutes; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GeyserPage, GeyserPreview } from "./geyser-page";

const G = E.geyser;
const S = G.play.status;
/** The line under the sliders: what the water does. */
const status = () =>
  screen.getAllByRole("status").find((element) => /shaft|top|splash|Eruption/.test(element.textContent ?? ""));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: G.view_shaft });
/** A status line with its changing figures as any number. */
const shaped = (line: string) =>
  new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\\\{\w+\\\}\\\}/g, "[\\d.,]+")}$`);
/** A figure shown somewhere on the page: in a tile or a drawing. */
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

describe("why a geyser takes breaks", () => {
  it("draws the shaft, the wait and the trick, every equation explained, the shaft filling", async () => {
    renderWithProviders(<GeyserPage />);
    await scene();
    expect(screen.getByRole("img", { name: G.view_wait })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()?.textContent).toBe(S.filling.replace("{{level}}", "8.9").replace("{{depth}}", "15.0"));
    expect(shows("92") && shows("40") && shows("22.5") && shows("101")).toBe(true);
    expect(screen.getByText(G.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(G.model.jet_numbers)).toBeInTheDocument();
  });

  it("goes to the eruption: the shaft is full and about to boil at the top", async () => {
    renderWithProviders(<GeyserPage />);
    await scene();
    press(G.play.jump);
    await waitFor(() => expect(status()?.textContent).toMatch(shaped(S.heating)));
  });

  it("heated too weakly it has no eruption: no wait, no jet, no button to it", async () => {
    renderWithProviders(<GeyserPage />);
    await scene();
    press(G.play.weak);
    await waitFor(() => expect(screen.queryByText(G.play.height_tile)).not.toBeInTheDocument());
    expect(screen.queryByText(G.play.interval_tile)).not.toBeInTheDocument();
    expect(screen.getByText(G.play.bottom_tile)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: G.play.jump })).toBeDisabled();
    press(G.play.faithful);
    await waitFor(() => expect(screen.getByRole("button", { name: G.play.jump })).toBeEnabled());
  });

  it("after a short eruption the next comes in 66 minutes, and a deeper shaft throws higher", async () => {
    renderWithProviders(<GeyserPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: G.play.short })));
    await waitFor(() => expect(shows("66")).toBe(true));
    setSlider(G.play.depth, "20");
    await waitFor(() => expect(shows("58")).toBe(true));
  });

  it("sets up a case: the short eruptions, up to the next one", async () => {
    renderWithProviders(<GeyserPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(shows("66")).toBe(true));
    expect(status()?.textContent).toMatch(shaped(S.heating));
  });

  it("previews the shaft, no controls", async () => {
    renderWithProviders(<GeyserPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
