/**
 * The page of two bodies about their common point against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the scene, the chart and the balance, every equation explained; Pluto's point in empty space; the Moon's
 * inside the Earth and Jupiter's just outside the Sun; two equal masses on one circle and back to the real ones; the heavier body
 * standing still; the check cases' "Set it up"; the clock; and the preview.
 *
 * Read for a reader who asked for reduced motion, so that the pair stands until Run is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DancingpairPage, DancingpairPreview } from "./dancingpair-page";

const P = E.dancingpair;
const S = P.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(fill(line, values))),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A choice of a group, whichever role the kit gives it. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
/** A value typed into a slider's number field, whose name carries the unit. */
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const scene = () => screen.findByRole("img", { name: P.view_scene });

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

describe("two bodies about their common point", () => {
  it("draws the scene, the chart and the balance, every equation explained, Pluto's point in empty space", async () => {
    renderWithProviders(<DancingpairPage />);
    const view = await scene();
    expect(plain(view.textContent ?? "")).toContain("19,596 km");
    expect(plain(view.textContent ?? "")).toContain("2,132 km");
    expect(screen.getByRole("img", { name: P.view_chart })).toHaveTextContent(P.names.pluto.light);
    expect(plain(screen.getByRole("img", { name: P.view_balance }).textContent ?? "")).toContain("17,464 km");
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await said(S.outside, { pair: P.play.pairs.pluto, height: "943" });
  });

  it("has the Moon's point inside the Earth and Jupiter's just outside the Sun", async () => {
    renderWithProviders(<DancingpairPage />);
    await scene();
    choose(P.play.pairs.moon);
    await said(S.inside, { pair: P.play.pairs.moon, height: "1,700" });
    expect(plain(document.body.textContent ?? "")).toContain(plain(fill(P.play.edge, { edge: "524,000" })));
    choose(P.play.pairs.jupiter);
    await said(S.outside, { pair: P.play.pairs.jupiter, height: "46,699" });
  });

  it("puts two equal masses on one circle, and goes back to the real ones", async () => {
    renderWithProviders(<DancingpairPage />);
    await scene();
    const real = () => screen.getByRole("button", { name: P.play.real });
    expect(real()).toBeDisabled();
    type(`${P.play.ratio} (%)`, "100");
    await said(S.middle, { pair: P.play.pairs.pluto });
    press(P.play.real);
    await said(S.outside, { pair: P.play.pairs.pluto, height: "943" });
    expect(real()).toBeDisabled();
  });

  it("brings the point into the Sun when Jupiter comes nearer", async () => {
    renderWithProviders(<DancingpairPage />);
    await scene();
    choose(P.play.pairs.jupiter);
    type(`${P.play.distance} (×)`, "0.9");
    await said(S.inside, { pair: P.play.pairs.jupiter, height: "27,541" });
  });

  it("lets the heavier body stand still", async () => {
    renderWithProviders(<DancingpairPage />);
    await scene();
    expect(screen.getByText(P.play.seen_note.point)).toBeInTheDocument();
    choose(P.play.seen_from.heavy);
    expect(await screen.findByText(P.play.seen_note.heavy)).toBeInTheDocument();
  });

  it("sets up the Moon so far away that the point lies at the Earth's surface", async () => {
    renderWithProviders(<DancingpairPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await said(S.surface, { pair: P.play.pairs.moon });
  });

  it("goes round once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<DancingpairPage />);
    const view = await scene();
    const before = view.innerHTML;
    press("Run");
    await waitFor(() => expect(view.innerHTML).not.toBe(before), { timeout: 60_000 });
  });

  it("previews the pair, no controls", async () => {
    renderWithProviders(<DancingpairPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
