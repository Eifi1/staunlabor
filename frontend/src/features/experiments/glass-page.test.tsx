/**
 * The singing glass's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the glass drawn from the side and its
 * rim from above, the tone from the port as the water is poured, the answer
 * held back until the glass has been rubbed nearly empty and nearly full, the
 * check cases' "Set it up", the bounds the build keeps, and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GlassPage, GlassPreview } from "./glass-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, type Glass } from "./simulate/glass";

const G = fixtures.defaults.glass as Glass;
const W = E.glass;

const verdict = (full: string, empty: string, cents: string) =>
  W.play.verdict.replace("{{full}}", full).replace("{{empty}}", empty).replace("{{cents}}", cents);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the singing glass", () => {
  it("draws the glass empty from the side and its rim from above, every equation explained", async () => {
    renderWithProviders(<GlassPage />);
    expect(await screen.findByRole("group", { name: W.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_top })).toBeInTheDocument();
    expect(sliderText(W.play.fill)).toMatch(/^0\b/);
    expect(screen.getByRole("switch", { name: W.play.rub })).not.toBeChecked();
    // Three in what happens, two in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
    expect(screen.getAllByText("655.3").length).toBeGreaterThan(0);
  });

  it("lowers the tone as the water is poured: half full only to 603.0 Hz, full to 332.1 Hz", async () => {
    renderWithProviders(<GlassPage />);
    await screen.findByRole("group", { name: W.view_side });
    setSlider(W.play.fill, "50");
    await waitFor(() => expect(sliderText(W.play.fill)).toMatch(/^50\b/));
    expect(screen.getByText("603.0")).toBeInTheDocument();
    expect(screen.getByText("4.5")).toBeInTheDocument();
    setSlider(W.play.fill, "100");
    // The tone now, and the build card's full glass.
    await waitFor(() => expect(screen.getAllByText("332.1")).toHaveLength(2));
  });

  it("holds back the answer until the glass has been rubbed nearly empty and nearly full", async () => {
    renderWithProviders(<GlassPage />);
    await screen.findByRole("group", { name: W.view_side });
    const answer = verdict("332", "655", "1,177");
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    // Full without rubbing tells nothing yet.
    setSlider(W.play.fill, "100");
    setSlider(W.play.fill, "0");
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: W.play.rub }));
    await waitFor(() => expect(screen.getByRole("switch", { name: W.play.rub })).toBeChecked());
    setSlider(W.play.fill, "90");
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(screen.getByText(W.chart.caption)).toBeInTheDocument();
    const full = figures(G, 1);
    expect(Math.round(full.full_cents)).toBe(1177);
  });

  it("sets up the isopropanol case: the glass full of the lighter liquid, the finger on the rim", async () => {
    renderWithProviders(<GlassPage />);
    await screen.findByRole("group", { name: W.view_side });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[5]);
    await waitFor(() => expect(screen.getByRole("switch", { name: W.play.rub })).toBeChecked());
    await waitFor(() => expect(sliderText(W.change.liquid)).toMatch(/^790\b/));
    expect(sliderText(W.play.fill)).toMatch(/^100\b/);
    expect(figures({ ...G, liquid_kg_m3: 790 }, 1).tone_hz).toBeGreaterThan(figures(G, 1).tone_hz);
  });

  it("keeps the wall at most an eighth of a narrowed rim's radius", async () => {
    renderWithProviders(<GlassPage />);
    await screen.findByRole("group", { name: W.view_side });
    setSlider(W.change.radius, "2");
    await waitFor(() => expect(sliderText(W.change.radius)).toMatch(/^2\.0\b/));
    setSlider(W.change.wall, "4");
    await waitFor(() => expect(sliderText(W.change.wall)).toMatch(/^2\.5\b/));
  });

  it("previews the glass being filled, the finger on the rim, with no controls", async () => {
    renderWithProviders(<GlassPreview paused />);
    expect(await screen.findByRole("img", { name: W.view_top })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_side })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
