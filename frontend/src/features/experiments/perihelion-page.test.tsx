/**
 * The page of Mercury's turning orbit against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the planets' sum that falls short; Einstein, who makes it
 * fit, and Vulcan, who does so on paper; too much of it, and nothing at all; the drawing without enlargement; the check
 * cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the orbit stands after twelve laps, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PerihelionPage, PerihelionPreview } from "./perihelion-page";

const X = E.perihelion;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_orbit });
const flip = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(`^${name}`) })));
const drawn = (value: string) => fill(X.scene.drawn, { value });

const SHORT = fill(P.status.short, { total: "532.2", left: "43.1" });
const FITS = fill(P.status.einstein, { total: "575.2", measured: "575.3" });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("Mercury's orbit turns", () => {
  it("draws orbit, bar and pulls, every equation explained, and says that the planets fall 43 short", async () => {
    renderWithProviders(<PerihelionPage />);
    const view = within(await scene());
    // Twelve laps: 15 arcseconds in truth, 50 000 times as much in the drawing.
    expect(view.getByText(fill(X.scene.lap, { value: "12" }))).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.real, { value: "15" }))).toBeInTheDocument();
    expect(view.getByText(drawn("214"))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_balance })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(SHORT)).toBeInTheDocument();
  });

  it("fits with Einstein, and is too much with Vulcan on top", async () => {
    renderWithProviders(<PerihelionPage />);
    await scene();
    flip(X.causes.einstein);
    expect(await screen.findByText(FITS)).toBeInTheDocument();
    setSlider(P.vulcan, "3.3");
    expect(await screen.findByText(fill(P.status.over, { total: "618.1", left: "42.8" }))).toBeInTheDocument();
  });

  it("fits on paper with a Vulcan of 3.3 Mercuries", async () => {
    renderWithProviders(<PerihelionPage />);
    await scene();
    setSlider(P.vulcan, "3.3");
    const paper = fill(P.status.vulcan, { total: "575.2", measured: "575.3", mass: "3.3" });
    expect(await screen.findByText(paper)).toBeInTheDocument();
  });

  it("leaves the ellipse where it is with every planet off", async () => {
    renderWithProviders(<PerihelionPage />);
    const view = within(await scene());
    for (const key of ["venus", "jupiter", "earth", "others"] as const) flip(X.causes[key]);
    expect(await screen.findByText(plain(P.status.still))).toBeInTheDocument();
    expect(view.getByText(drawn("0"))).toBeInTheDocument();
  });

  it("draws the turning ten thousand times as large, or as it is", async () => {
    renderWithProviders(<PerihelionPage />);
    const view = within(await scene());
    act(() => fireEvent.click(screen.getByRole("radio", { name: fill(P.times, { factor: "10,000" }) })));
    expect(await view.findByText(drawn("43"))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.true_zoom })));
    expect(await view.findByText(drawn("0"))).toBeInTheDocument();
  });

  it("sets up everything together, and Venus alone", async () => {
    renderWithProviders(<PerihelionPage />);
    await scene();
    setSlider(P.vulcan, "2");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(FITS)).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.vulcan)).toMatch(/^0\.0/));
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(fill(P.status.short, { total: "277.4", left: "297.9" }))).toBeInTheDocument();
  });

  it("previews the turning orbit, no controls", async () => {
    renderWithProviders(<PerihelionPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
