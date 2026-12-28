/**
 * The page about matter out of light against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; what a photon
 * turns into, at the threshold, below it and with all the motion for one of the two; the flight and what ends it; the metals; a check case's "Set it
 * up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PairmakingPage, PairmakingPreview } from "./pairmaking-page";

const X = E.pairmaking;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(text);
const chamber = () => screen.findByRole("img", { name: X.view_chamber_pair });
const words = (name: string) => plain(screen.getByRole("img", { name }).textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const photon = (value: string) => {
  const field = screen.getByRole("textbox", { name: `${X.play.photon} (MeV)` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};

/** Frames by hand, each a tenth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const frame = () =>
  act(() => {
    now += 100;
    const due = frames;
    frames = [];
    due.forEach((call) => call(now));
  });

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => frames.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("matter out of light", () => {
  it("opens with both tracks, the account and the chart, every equation explained", async () => {
    renderWithProviders(<PairmakingPage />);
    expect(await chamber()).toBeInTheDocument();
    for (const name of [X.view_account, X.view_chart, X.view_push]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // One in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(X.play.status.pair, { photon: "2.614 MeV", motion: "1.592 MeV" }));
    expect(words(X.view_chamber_pair)).toContain(fill(X.scene.positron, { radius: "4.6 cm" }));
    expect(words(X.view_chamber_pair)).toContain(fill(X.scene.electron, { radius: "3.4 cm" }));
    expect(words(X.view_account)).toContain("0.955 MeV");
    expect(words(X.view_push)).toMatch(/37\.0 %.*92\.0 %.*99\.5 %/);
  });

  it("makes nothing of a photon with too little energy, and a pair at rest of one with just enough", async () => {
    renderWithProviders(<PairmakingPage />);
    await chamber();
    photon("0.8");
    says(fill(X.play.status.none, { photon: "0.800 MeV", motion: "0.222 MeV" }));
    expect(words(X.view_chamber_none)).toContain(X.scene.none);
    expect(words(X.view_account)).toContain(X.account.needs);
    photon("1.022");
    says(fill(X.play.status.pair, { photon: "1.022 MeV", motion: "2 eV" }));
  });

  it("gives all the motion to one of the two", async () => {
    renderWithProviders(<PairmakingPage />);
    await chamber();
    act(() => void setSlider(X.play.share, 0));
    expect(words(X.view_chamber_pair)).toContain(fill(X.scene.positron, { radius: "0.0 mm" }));
    expect(words(X.view_account)).toContain("1.592 MeV");
  });

  it("flies when started, stands whole again at the end, and another field ends the flight", async () => {
    renderWithProviders(<PairmakingPage />);
    const view = await chamber();
    const tracks = () => view.querySelectorAll("polyline").length;
    expect(tracks()).toBe(2);
    press(PLAY.start);
    // The photon first, alone.
    frame();
    frame();
    expect(tracks()).toBe(0);
    for (let i = 0; i < 120; i += 1) frame();
    expect(tracks()).toBe(2);
    expect(screen.getByRole("button", { name: PLAY.start })).toBeInTheDocument();
    press(PLAY.start);
    frame();
    expect(tracks()).toBe(0);
    act(() => void setSlider(X.play.field, 0.2));
    expect(tracks()).toBe(2);
  });

  it("names the metal chosen", async () => {
    renderWithProviders(<PairmakingPage />);
    await chamber();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.metals.copper })));
    expect(words(X.view_chamber_pair)).toContain(X.metals.copper);
  });

  it("sets up Anderson's positron", async () => {
    renderWithProviders(<PairmakingPage />);
    await chamber();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.field)).toMatch(/^0\.043/);
    expect(words(X.view_chamber_pair)).toContain(fill(X.scene.positron, { radius: "9.5 cm" }));
  });

  it("previews the chamber, no controls", async () => {
    renderWithProviders(<PairmakingPreview paused />);
    expect(await chamber()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
