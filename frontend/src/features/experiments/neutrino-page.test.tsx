/**
 * The page of the particle that goes through the earth against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; a day and a second day of hits; the whole thirty
 * days; another tank, which begins anew; the check cases' "Set it up"; the hours that pass by themselves; and the
 * preview. The visitor asks for reduced motion, so the hours stand still until a button moves them.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NeutrinoPage, NeutrinoPreview } from "./neutrino-page";

const M = E.neutrino;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, not the empty one the kit keeps for its own announcements. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find(Boolean) ?? "";
/** The status up to the neutrinos that flew through, a power of ten. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toContain(fill(line, values).split("{{through}}")[0]));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

/** Whether the visitor asked for reduced motion: then no hour passes by itself. */
function reducedMotion(asked: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: asked && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  mockExperiments();
  reducedMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the particle that goes through the earth", () => {
  it("draws the tank, the hours and the lead, every equation explained", async () => {
    renderWithProviders(<NeutrinoPage />);
    await scene();
    for (const view of [M.view_hours, M.view_lead]) expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(P.status.none, { day: "44" });
    expect(screen.getByText(M.model.real)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.sun)).toBeInTheDocument();
  });

  it("goes on by days: 58 hits, then 95", async () => {
    renderWithProviders(<NeutrinoPage />);
    await scene();
    press(P.day);
    await says(P.status.going, { hour: "24", hits: "58", due: "44" });
    expect(screen.getByText(fill(M.scene.hits, { hits: "58" }))).toBeInTheDocument();
    press(P.day);
    await says(P.status.going, { hour: "48", hits: "95", due: "87" });
  });

  it("ends after thirty days", async () => {
    renderWithProviders(<NeutrinoPage />);
    await scene();
    for (let day = 0; day < 30; day += 1) press(P.day);
    await waitFor(() => expect(status()).toContain(P.status.done.split("{{hits}}")[0]));
    expect(screen.getByRole("button", { name: P.day })).toBeDisabled();
  });

  it("begins anew with another tank, and catches 98 a day if none changes", async () => {
    renderWithProviders(<NeutrinoPage />);
    await scene();
    press(P.day);
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.changes.none })));
    await says(P.status.none, { day: "98" });
    setSlider(P.least, "14");
    await waitFor(() => expect(status()).not.toContain(fill(P.status.none, { day: "98" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<NeutrinoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The whole inner tank, none changing.
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.least)).toMatch(/^0/));
    expect(screen.getByRole("radio", { name: P.changes.none })).toBeChecked();
    // What Super-Kamiokande measured.
    act(() => fireEvent.click(buttons[3]));
    await says(P.status.none, { day: "44" });
    expect(sliderText(P.least)).toMatch(/^3[.,]49/);
  });

  it("lets the hours pass once asked", async () => {
    renderWithProviders(<NeutrinoPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).toContain(P.status.going.split("{{hour}}")[0]), { timeout: 10_000 });
  }, 20_000);

  it("previews the scene alone, no controls", async () => {
    renderWithProviders(<NeutrinoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
