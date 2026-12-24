/**
 * The page of the star that shifts against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the sky of 1919 with its seven
 * stars, the chart and the rays, every equation explained; the star's shift by
 * Einstein and by Newton; a star behind the sun; no mass; "Ring" and the way
 * there from too near; the check cases' "Set it up"; and the preview.
 *
 * The twin starts paused here (the test asks for reduced motion), so the star
 * stands where the page puts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LensingPage, LensingPreview } from "./lensing-page";

const P = E.lensing;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const sky = () => screen.findByRole("img", { name: P.view_eclipse });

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

describe("the star that shifts", () => {
  it("draws the sky of 1919, the chart and the rays, every equation explained", async () => {
    renderWithProviders(<LensingPage />);
    const drawn = await sky();
    for (const star of ["2", "3", "4", "5", "6", "10", "11"]) expect(drawn).toHaveTextContent(star);
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(2);
    expect(screen.getByRole("img", { name: P.view_rays }).querySelectorAll("path")).toHaveLength(6);
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.shifted, { r: "1.72", shift: "1.02" });
    expect(screen.getByText(P.model.results)).toBeInTheDocument();
  });

  it("shifts the star by half with Newton, and not at all without a mass", async () => {
    renderWithProviders(<LensingPage />);
    await sky();
    choose(P.play.law_newton);
    await said(S.shifted, { r: "1.72", shift: "0.51" });
    setSlider(P.play.mass, "0");
    await said(S.straight);
    expect(screen.getByText(P.play.never)).toBeInTheDocument();
  });

  it("hides a star behind the sun from the earth", async () => {
    renderWithProviders(<LensingPage />);
    await sky();
    setSlider(P.play.x, "0.5");
    setSlider(P.play.y, "0");
    await said(S.hidden);
    expect(screen.getByText(P.play.hidden_note)).toBeInTheDocument();
  });

  it("shows the ring from 1000 AU, two pictures, one, and nothing from too near", async () => {
    renderWithProviders(<LensingPage />);
    await sky();
    press(P.play.ring);
    await said(S.ring, { away: "1,000", ring: "1.30" });
    expect(screen.getByRole("img", { name: P.view_rays_here })).toBeInTheDocument();
    setSlider(P.play.x, "0.6");
    await said(S.two);
    setSlider(P.play.x, "2");
    await said(S.one, { shift: "0.65" });
    setSlider(P.play.x, "0");
    setSlider(P.play.away, "300");
    await said(S.too_near, { away: "300", focus: "548" });
    // The disc's edge comes round the sun before its middle does, and the page says so.
    setSlider(P.play.away, "450");
    await said(S.edge, { away: "450", focus: "548" });
    expect(screen.getByText(P.play.edge_note)).toBeInTheDocument();
    setSlider(P.play.mass, "0");
    await said(S.hidden_straight);
    setSlider(P.play.x, "0.8");
    await said(S.edge_straight);
  });

  it("sets up Newton's half and the ring", async () => {
    renderWithProviders(<LensingPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await said(S.shifted, { r: "1.72", shift: "0.51" });
    act(() => fireEvent.click(buttons[5]));
    await said(S.ring, { away: "1,000", ring: "1.30" });
  });

  it("previews what passes behind the sun, no controls", async () => {
    renderWithProviders(<LensingPreview paused />);
    expect(await screen.findByRole("img", { name: P.view_far })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
