/**
 * The page of the beat of the ice ages against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the two curves and the
 * beats, every equation explained; the start 240,000 years ago; the cold and the
 * warm button; 1950 and the time ahead, of which the mud knows nothing; one
 * movement alone; the check cases' "Set it up"; time running; and the preview.
 *
 * The page starts still, as for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IceagePage, IceagePreview } from "./iceage-page";

const M = E.iceage;
const S = M.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const past = (years: string) => fill(M.play.when.past, { years });
/** The page's line: when, how much light, and what the mud says, with the note that one movement runs between. */
const said = (line: string, values: Record<string, string>, ...then: string[]) =>
  waitFor(() => expect(screen.getByText([fill(line, values), ...then].join(" "))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
/** The scene's cap of ice: the one white shape. */
const caps = (view: HTMLElement) => view.querySelectorAll('path[fill="white"]');
const START = { when: past("240,000"), light: "513", lat: "65", pct: "7.3" };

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

describe("the beat of the ice ages", () => {
  it("draws path, curves and beats, every equation explained, 240,000 years ago at first", async () => {
    renderWithProviders(<IceagePage />);
    const view = await scene();
    for (const word of [M.scene.june, M.scene.december, M.scene.nearest]) expect(view).toHaveTextContent(word);
    expect(view).toHaveTextContent("513 W/m²");
    expect(caps(view)).toHaveLength(1);
    expect(screen.getByRole("img", { name: M.view_time }).querySelectorAll("polyline")).toHaveLength(2);
    expect(screen.getByRole("img", { name: M.view_beats }).querySelectorAll("polyline")).toHaveLength(2);
    // Three in the background, four in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await said(S.more, START, M.play.ice.little);
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(M.model.open)).toBeInTheDocument();
  });

  it("goes to the last ice age and to the warm age before it", async () => {
    renderWithProviders(<IceagePage />);
    await scene();
    press(M.play.cold);
    await said(S.less, { when: past("22,000"), light: "465", lat: "65", pct: "2.7" }, M.play.ice.much);
    press(M.play.warm);
    await said(S.more, { when: past("126,000"), light: "542", lat: "65", pct: "13.4" }, M.play.ice.little);
  });

  it("compares with 1950, and knows no ice ahead", async () => {
    renderWithProviders(<IceagePage />);
    const view = await scene();
    setSlider(M.play.time, "0");
    await said(S.same, { when: M.play.when.now, light: "478", lat: "65" }, M.play.ice.little);
    setSlider(M.play.time, "67");
    const ahead = fill(M.play.when.ahead, { years: "67,000" });
    await said(S.more, { when: ahead, light: "518", lat: "65", pct: "8.5" }, M.play.ice.none);
    expect(caps(view)).toHaveLength(0);
    expect(screen.getByText(M.play.mud_none)).toBeInTheDocument();
  });

  it("lets one movement run alone and says so", async () => {
    renderWithProviders(<IceagePage />);
    await scene();
    press(M.play.cold);
    pick(M.play.options.tilt);
    await waitFor(() => expect(screen.getByText(new RegExp(M.play.alone))).toBeInTheDocument());
    pick(M.play.options.all);
    await waitFor(() => expect(screen.queryByText(new RegExp(M.play.alone))).toBeNull());
  });

  it("sets up the check cases of the cool summer and of the tilt's beat", async () => {
    renderWithProviders(<IceagePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await said(S.less, { when: past("116,000"), light: "442", lat: "60", pct: "7.2" }, M.play.ice.little);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(screen.getByRole("radio", { name: M.play.options.tilt })).toBeChecked());
  });

  it("lets the millennia run once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<IceagePage />);
    await scene();
    await said(S.more, START, M.play.ice.little);
    press("Run");
    const line = `${fill(S.more, START)} ${M.play.ice.little}`;
    await waitFor(() => expect(screen.queryByText(line)).toBeNull(), { timeout: 60_000 });
  });

  it("previews the last ice age coming and going, no controls", async () => {
    renderWithProviders(<IceagePreview paused />);
    expect(await scene()).toHaveTextContent(past("130,000"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
