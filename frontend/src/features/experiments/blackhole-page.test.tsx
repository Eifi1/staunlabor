/**
 * The black hole's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the ray, the dark disc, the lines of
 * sight and the chart, every equation explained; what becomes of the ray by
 * its aim; the two buttons; the other hole; the check cases' "Set it up"; and
 * the preview.
 *
 * The twin starts paused here (the test asks for reduced motion), its ray
 * drawn whole.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlackholePage, BlackholePreview } from "./blackhole-page";

const P = E.blackhole;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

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

describe("light past a black hole", () => {
  it("draws the ray whole, the dark disc, the lines of sight and the chart, every equation explained", async () => {
    renderWithProviders(<BlackholePage />);
    const [whole, covered] = (await scene()).querySelectorAll("polyline");
    expect(covered.getAttribute("points")).toBe(whole.getAttribute("points"));
    expect(screen.getByRole("img", { name: P.view_sky })).toHaveTextContent("53 µas");
    expect(screen.getByRole("img", { name: P.view_sights }).querySelectorAll("polyline")).toHaveLength(26);
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(2);
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.away, { turn: "65", nearest: "2.81" });
  });

  it("says what becomes of the ray by how far beside the middle it is aimed", async () => {
    renderWithProviders(<BlackholePage />);
    await scene();
    setSlider(P.play.aim, "2.65");
    await said(S.back, { turn: "204", nearest: "1.70" });
    setSlider(P.play.aim, "2.5");
    await said(S.in);
    expect(screen.getAllByText(P.play.gone).length).toBeGreaterThan(0);
    setSlider(P.play.aim, "0");
    await said(S.straight);
  });

  it("sends the light once round, and onto the circle", async () => {
    renderWithProviders(<BlackholePage />);
    await scene();
    press(P.play.once);
    await said(S.once, { turn: "390", nearest: "1.53" });
    press(P.play.circle);
    await said(S.round);
    expect(screen.getByText(P.play.endless)).toBeInTheDocument();
  });

  it("shows the other hole's disc and ring", async () => {
    renderWithProviders(<BlackholePage />);
    await scene();
    expect(screen.getByText(fill(P.play.ring_note, { ring: "51.8", error: "2.3" }))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.hole_m87 })));
    await waitFor(() => expect(screen.getByRole("img", { name: P.view_sky })).toHaveTextContent("38 µas"));
    expect(screen.getByText(fill(P.play.ring_note, { ring: "42", error: "3" }))).toBeInTheDocument();
  });

  it("sets up the light in a circle and the second hole", async () => {
    renderWithProviders(<BlackholePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await said(S.round);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("img", { name: P.view_sky })).toHaveTextContent("38 µas"));
  });

  it("previews the ray that goes once round, no controls", async () => {
    renderWithProviders(<BlackholePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
