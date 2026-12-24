/**
 * The slow clock's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three views, every equation explained; the hundred at the start,
 * half way and on the ground; from 15 km; a slower flight; the check cases' "Set it up"; and the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MuonPage, MuonPreview } from "./muon-page";
import { useTried } from "./tried";

const M = E.muon;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const flight = () => screen.findByRole("img", { name: M.view_flight });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("the clock that runs slow in flight", () => {
  it("draws the flight, the chart and the light clocks, every equation explained, a hundred at the start", async () => {
    renderWithProviders(<MuonPage />);
    expect(await flight()).toBeInTheDocument();
    for (const name of [M.view_chart, M.view_clock]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.start, { height: "1,917", percent: "99.52", times: "10.2" }));
    expect(screen.getAllByText(fill(M.scene.left, { n: "100" }))).toHaveLength(3);
  });

  it("has 75 arrive where 5 would if all clocks ran alike, the same 75 seen by the muons", async () => {
    renderWithProviders(<MuonPage />);
    await flight();
    setSlider(M.play.flown, "50");
    await says(fill(S.flying, { ours: "3.2", theirs: "0.31", left: "87", alike: "23" }));
    setSlider(M.play.flown, "100");
    await says(fill(S.arrived, { ours: "6.4", theirs: "0.63", left: "75", alike: "5" }));
    expect(screen.getAllByText(fill(M.scene.left, { n: "75" }))).toHaveLength(2);
    expect(screen.getByText(fill(M.scene.left, { n: "5" }))).toBeInTheDocument();
    expect(screen.getByText(fill(M.scene.way, { m: "188" }))).toBeInTheDocument();
  });

  it("shows those from 15 km arrived to whoever wants no motion: 11, and none if all clocks ran alike", async () => {
    renderWithProviders(<MuonPage />);
    await flight();
    expect(screen.queryByText(M.play.tiny)).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: M.play.top })));
    await says(fill(S.arrived, { ours: "50.3", theirs: "4.9", left: "11", alike: "0" }));
    expect(screen.getByText(M.play.tiny)).toBeInTheDocument();
  });

  it("slows the clock less at 98 % of the speed of light", async () => {
    renderWithProviders(<MuonPage />);
    await flight();
    setSlider(M.play.speed, "98");
    await says(fill(S.start, { height: "1,917", percent: "98.00", times: "5.0" }));
  });

  it("sets up the check cases, the muons arrived", async () => {
    renderWithProviders(<MuonPage />);
    await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(M.play.speed)).toMatch(/^80\.00/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(M.play.height)).toMatch(/^456\b/));
    expect(screen.getByText(fill(M.scene.left, { n: "50" }))).toBeInTheDocument();
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<MuonPreview paused />);
    expect(await flight()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
