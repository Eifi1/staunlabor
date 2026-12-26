/**
 * The page of the stream that breaks into drops against the engine's defaults (`src/test/experiments.ts`): the three drawings, every
 * equation explained; the status of each kind of stream, left alone and pushed; the magnifier held and let go; a check case's "Set it
 * up"; the preview. The reader has asked for reduced motion, so nothing moves until told.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TapbeadsPage, TapbeadsPreview } from "./tapbeads-page";

const X = E.tapbeads;
const S = X.play.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const typeIn = (name: string, value: string) => {
  act(() => fireEvent.change(field(name), { target: { value } }));
  act(() => fireEvent.blur(field(name)));
};
const stream = () => screen.findByRole("img", { name: X.view_stream });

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

describe("the jet that breaks into drops", () => {
  it("draws the stream, the growth and the necks, every equation explained, breaking 17 cm under the tap", async () => {
    renderWithProviders(<TapbeadsPage />);
    const drawing = await stream();
    for (const name of [X.view_growth, X.view_neck]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(page()).toContain(filled(S.own, { cm: "17.4", drops: "185", mm: "2.5" }));
    // Drops lie under the stream.
    expect(drawing.querySelectorAll("circle").length).toBeGreaterThan(4);
  });

  it("tells a stream that drips and one that gets to the basin whole", async () => {
    renderWithProviders(<TapbeadsPage />);
    await stream();
    typeIn(`${X.play.speed} (m/s)`, "2");
    expect(page()).toContain(filled(S.whole, { height: "30", cm: "44.9" }));
    typeIn(`${X.play.diameter} (mm)`, "1");
    typeIn(`${X.play.speed} (m/s)`, "0.4");
    expect(page()).toContain(plain(S.drips));
  });

  it("is broken by a push, unless the water's own ripples are quicker", async () => {
    renderWithProviders(<TapbeadsPage />);
    await stream();
    expect(screen.queryByRole("textbox", { name: X.play.wave })).not.toBeInTheDocument();
    pick(X.play.mode_push);
    expect(page()).toContain(filled(S.pushed, { cm: "7.8", drops: "56", mm: "3.8" }));
    typeIn(X.play.wave, "15");
    expect(page()).toContain(filled(S.overtaken, { cm: "17.4", drops: "185", mm: "2.5" }));
    typeIn(X.play.wave, "6");
    expect(page()).toContain("5.4 cm");
  });

  it("holds the magnifier where the reader puts it and takes it back to the break", async () => {
    renderWithProviders(<TapbeadsPage />);
    await stream();
    const back = () => screen.getByRole("button", { name: X.play.to_break });
    expect(back()).toBeDisabled();
    typeIn(`${X.play.look} (cm)`, "5");
    expect(back()).toBeEnabled();
    act(() => fireEvent.click(back()));
    expect(field(`${X.play.look} (cm)`).value).toBe("17.4");
  });

  it("sets up the thin, fast stream of the length law", async () => {
    renderWithProviders(<TapbeadsPage />);
    await stream();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(page()).toContain(filled(S.own, { cm: "13.1", drops: "526", mm: "1.8" }));
  });

  it("previews the stream, no controls", async () => {
    renderWithProviders(<TapbeadsPreview paused />);
    expect(await stream()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
