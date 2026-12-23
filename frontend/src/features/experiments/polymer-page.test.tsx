/**
 * The page of a thread out of a beaker against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the beaker, the lengths and the trick drawn, every
 * equation explained; too short, a thread, a mixture that never makes one, a net, one single
 * chain; the mixtures' buttons and a new draw; the film run to its end for a reader without
 * motion; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PolymerPage, PolymerPreview } from "./polymer-page";

const P = E.polymer;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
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

describe("a thread out of a beaker", () => {
  it("draws the beaker, the lengths and the trick, every equation explained", async () => {
    renderWithProviders(<PolymerPage />);
    expect(await scene()).toHaveTextContent(P.scene.short);
    expect(screen.getByRole("img", { name: P.view_lengths })).toHaveTextContent(P.chart.flory);
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.short, { start: "1,200", left: "120", mean: "10.0" });
    expect(screen.getByText(P.sweet.wax)).toBeInTheDocument();
  });

  it("lets the rod draw a thread only near the end", async () => {
    renderWithProviders(<PolymerPage />);
    await scene();
    setSlider(P.play.progress, "0");
    await says(S.none);
    setSlider(P.play.progress, "98.8");
    expect(await scene()).toHaveTextContent(P.scene.short);
    setSlider(P.play.progress, "98.9");
    expect(await scene()).toHaveTextContent(P.scene.thread);
    setSlider(P.play.progress, "99");
    await says(S.thread, { start: "1,200", left: "12", mean: "100.0" });
  });

  it("runs to one single chain, and starts again from nothing", async () => {
    renderWithProviders(<PolymerPage />);
    await scene();
    press("Run");
    await says(S.one, { start: "1,200" });
    press("Start again");
    await says(S.none);
  });

  it("never makes a thread of a mixture that lacks one red hand in twenty", async () => {
    renderWithProviders(<PolymerPage />);
    await scene();
    press(P.play.few);
    setSlider(P.play.progress, "99.9");
    expect(await scene()).toHaveTextContent(P.scene.thread);
    setSlider(P.play.balance, "95");
    await says(S.stuck, { most: "39", mean: "37.7" });
    press(P.play.even);
    await says(S.one, { start: "1,200" });
  });

  it("grows a net from three-handed molecules, without Flory's dots", async () => {
    renderWithProviders(<PolymerPage />);
    await scene();
    press(P.play.three);
    setSlider(P.play.progress, "97");
    await says(S.net, { gel: "95.3", share: "47" });
    expect(await scene()).toHaveTextContent(P.scene.net);
    expect(screen.getByRole("img", { name: P.view_lengths })).not.toHaveTextContent(P.chart.flory);
  });

  it("mixes again: another draw, the same count", async () => {
    renderWithProviders(<PolymerPage />);
    const before = (await scene()).innerHTML;
    press(P.play.again);
    await waitFor(async () => expect((await scene()).innerHTML).not.toBe(before));
    await says(S.short, { start: "1,200", left: "120", mean: "10.0" });
  });

  it("sets the check cases' beakers", async () => {
    renderWithProviders(<PolymerPage />);
    await scene();
    const buttons = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.thread, { start: "1,200", left: "12", mean: "100.0" });
    act(() => fireEvent.click(buttons[4]));
    expect(await scene()).toHaveTextContent(P.scene.short);
  });

  it("shows the soup of its preview before a hand is taken", async () => {
    renderWithProviders(<PolymerPreview paused />);
    expect(await scene()).toHaveTextContent(P.scene.short);
    expect(screen.queryByText(P.play.title)).not.toBeInTheDocument();
  });
});
