/**
 * The page of the bang round the world against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the globe, the passages and the trick, every equation explained; the wave coming back after a
 * day and past for the seventh time after six; the speed and the wind read off London's barometer; the volcano of 2022, which
 * brings a barometer that read it; a place without a record; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KrakatoaPage, KrakatoaPreview } from "./krakatoa-page";

const X = E.krakatoa;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const km = (value: number) => formatNumber(value, 0, "en");
const world = () => screen.findByRole("img", { name: X.view_world });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("the bang round the world", () => {
  it("draws the globe, the passages and the trick, every equation explained, and waits for the eruption", async () => {
    renderWithProviders(<KrakatoaPage />);
    const view = within(await world());
    expect(view.getByText(X.stations.kew)).toBeInTheDocument();
    expect(view.getByText(fill(X.world.ear, { km: km(4800) }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(fill(P.status.ready, { place: X.stations.kew }))).toBeInTheDocument();
  });

  it("is on its way back after a day, and past for the seventh time after six", async () => {
    renderWithProviders(<KrakatoaPage />);
    const view = within(await world());
    setSlider(P.clock, "24");
    const home = { place: X.stations.kew, passed: "1", all: "7", km: km(27_043), rounds: "0.7" };
    expect(await screen.findByText(fill(P.status.home, home))).toBeInTheDocument();
    expect(view.getByText(fill(X.world.clock, { h: "24.0" }))).toBeInTheDocument();
    setSlider(P.clock, "144");
    const done = { place: X.stations.kew, all: "7", last: "116.9" };
    expect(await screen.findByText(fill(P.status.done, done))).toBeInTheDocument();
  });

  it("reads the speed and the headwind off London's barometer", async () => {
    renderWithProviders(<KrakatoaPage />);
    await world();
    act(() => fireEvent.click(screen.getByRole("button", { name: P.fit })));
    await waitFor(() => expect(sliderText(P.speed)).toMatch(/^311\.9\b/));
    expect(sliderText(P.wind)).toMatch(/7\.8\b/);
  });

  it("goes to Hohenpeissenberg with the volcano of 2022, and has no reading in Zurich", async () => {
    renderWithProviders(<KrakatoaPage />);
    const view = within(await world());
    pick(P.volcanoes.hunga);
    expect(await view.findByText(X.stations.hohenpeissenberg)).toBeInTheDocument();
    expect(view.getByText(fill(X.world.ear, { km: km(10_000) }))).toBeInTheDocument();
    pick(X.stations.zurich);
    expect(await screen.findByText(X.chart.none)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.fit })).toBeDisabled();
  });

  it("sets up the example of the round against the wind", async () => {
    renderWithProviders(<KrakatoaPage />);
    const view = within(await world());
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.speed)).toMatch(/^312\.6\b/));
    expect(view.getByText(fill(X.world.clock, { h: "36.4" }))).toBeInTheDocument();
  });

  it("previews the ring, no controls", async () => {
    renderWithProviders(<KrakatoaPreview paused />);
    expect(await world()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
