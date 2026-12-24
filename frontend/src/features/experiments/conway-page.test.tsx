/**
 * The Game of Life against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the field, the count's chart, the trick's chart
 * and the glider's steps, every equation explained, the R-pentomino ready with
 * five cells; a hundred generations at a time to its 1103, 116 cells, the most
 * 319 in generation 821; the glider a cell on in four, c/4; the gun five more
 * every 30; the page's soup on the torus settling at 2.87 % in a cycle from
 * generation 4253; a cell drawn by a tap and taken away again; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConwayPage, ConwayPreview } from "./conway-page";

const C = E.conway;
const P = C.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The play's line under its controls (a picker announces itself in a status of its own, a span). */
const status = () => screen.getAllByRole("status").find((s) => s.tagName === "P")?.textContent;
const press = (name: string, times = 1) => {
  for (let i = 0; i < times; i++) act(() => fireEvent.click(screen.getByRole("button", { name })));
};
const choose = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.pattern }), { target: { value } }));
const field = () => screen.findByRole("group", { name: C.view_field });
/** A figure tile's whole text, by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the Game of Life", () => {
  it("draws the field, the charts and the glider, every equation explained, the R-pentomino ready", async () => {
    renderWithProviders(<ConwayPage />);
    await field();
    expect(screen.getByRole("img", { name: C.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_glider })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.status.start, { n: 5 }));
    expect(tile(P.cells)).toContain("5");
    expect(screen.queryByText(P.density_tile)).not.toBeInTheDocument();
  });

  it("runs the R-pentomino a hundred at a time: settled from 1103 at 116 cells, 319 the most", async () => {
    renderWithProviders(<ConwayPage />);
    await field();
    press(P.hundred, 12);
    expect(status()).toBe(fill(P.status.changing, { g: "1,200", n: 116 }));
    press(P.hundred);
    expect(status()).toBe(fill(P.status.settles_one, { at: "1,103", n: 116 }));
    expect(tile(P.peak)).toContain("319");
    expect(tile(P.peak)).toContain(fill(P.peak_note, { g: 821 }));
    press(P.again);
    await waitFor(() => expect(status()).toBe(fill(P.status.start, { n: 5 })));
  });

  it("moves the glider a cell on in four generations, at c/4", async () => {
    renderWithProviders(<ConwayPage />);
    await field();
    choose("glider");
    press(P.step, 3);
    expect(status()).toBe(fill(P.status.changing, { g: 3, n: 5 }));
    press(P.step);
    expect(status()).toBe(fill(P.status.moves, { p: 4, v: "c/4" }));
  });

  it("grows the gun by five cells every 30 generations", async () => {
    renderWithProviders(<ConwayPage />);
    await field();
    choose("gun");
    press(P.hundred, 2);
    expect(status()).toBe(fill(P.status.grows, { p: 30, k: 5 }));
  });

  it("settles the page's soup on the torus at 2.87 % in a cycle from generation 4253", async () => {
    renderWithProviders(<ConwayPage />);
    await field();
    choose("soup");
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.worlds.torus })));
    expect(sliderText(P.density)).toMatch(/^30\b/);
    expect(tile(P.density_tile)).toContain(fill(P.density_note, { rho: "2.872" }));
    expect(status()).toBe(fill(P.status.start, { n: "1,928" }));
    press(P.hundred, 43);
    expect(status()).toBe(fill(P.status.oscillates, { at: "4,253", p: 2, n: 180 }));
    expect(tile(P.density_tile)).toContain("2.87");
  });

  it("draws a cell by a tap, and takes it away by another", async () => {
    renderWithProviders(<ConwayPage />);
    const svg = await field();
    vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 112, 56));
    choose("empty");
    expect(status()).toBe(P.status.empty);
    act(() => fireEvent.click(svg, { clientX: 10.5, clientY: 5.5 }));
    expect(status()).toBe(fill(P.status.start, { n: 1 }));
    expect(screen.getByRole("combobox", { name: P.pattern })).toHaveValue("drawn");
    act(() => fireEvent.click(svg, { clientX: 10.5, clientY: 5.5 }));
    expect(status()).toBe(P.status.empty);
  });

  it("sets up the cases: the glider, then the soup on the torus", async () => {
    renderWithProviders(<ConwayPage />);
    await field();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByRole("combobox", { name: P.pattern })).toHaveValue("glider"));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(screen.getByRole("radio", { name: C.worlds.torus })).toBeChecked());
    expect(screen.getByRole("combobox", { name: P.pattern })).toHaveValue("soup");
  });

  it("previews the field, no controls", async () => {
    renderWithProviders(<ConwayPreview paused />);
    expect(await screen.findByRole("img", { name: C.view_field })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
