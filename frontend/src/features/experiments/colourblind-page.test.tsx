/**
 * The page of what others do not see against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the number gone for the eye without its cones and
 * there for the others; no difference, no number; the ring and its digit; a new plate; the shares of men and women; the
 * check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ColourblindPage, ColourblindPreview } from "./colourblind-page";

const X = E.colourblind;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const told = (line: string) => screen.findByText(line);
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const plate = () => screen.findByRole("img", { name: X.view_plate });
/** The fills of the number's dots, or of the ground's, each once. */
const inks = (view: Element, number: boolean) =>
  new Set([...view.querySelectorAll(number ? "[data-number]" : "circle[stroke]:not([data-number])")].map(fillOf));
const fillOf = (dot: Element) => dot.getAttribute("fill");
const people = (kind: string) =>
  [...screen.getByRole("img", { name: X.view_people }).querySelectorAll(`[data-kind="${kind}"]`)].map((path) =>
    Number(path.getAttribute("data-count")),
  );

beforeEach(() => mockExperiments());
afterEach(() => {
  vi.restoreAllMocks();
});

describe("what others do not see", () => {
  it("draws the plate, the cones, the colours, the people and the lines, every equation explained", async () => {
    renderWithProviders(<ColourblindPage />);
    await plate();
    for (const name of [X.view_cones, X.view_colours, X.view_people, X.view_lines]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await told(fill(P.status.all, { cone: "L", apart: "20.0" }))).toBeInTheDocument();
  });

  it("loses the number to an eye without its cones, and to no other", async () => {
    renderWithProviders(<ColourblindPage />);
    const view = await plate();
    // All dots equally bright: what is left of a difference is the colour's.
    setSlider(P.spread, "0");
    expect(inks(view, true)).not.toEqual(inks(view, false));
    choose(P.eyes.no_l);
    expect(await told(fill(P.status.gone, { cone: "L" }))).toBeInTheDocument();
    expect(inks(view, true)).toEqual(inks(view, false));
    choose(P.cones.M);
    expect(await told(fill(P.status.other, { lost: "L", cone: "M", apart: "20.0" }))).toBeInTheDocument();
    expect(inks(view, true)).not.toEqual(inks(view, false));
  });

  it("has nothing to read where number and ground are one colour", async () => {
    renderWithProviders(<ColourblindPage />);
    await plate();
    setSlider(P.strength, "0");
    expect(await told(P.status.none)).toBeInTheDocument();
  });

  it("rings the number and names it, until there is a new plate", async () => {
    renderWithProviders(<ColourblindPage />);
    await plate();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.ringed })));
    expect(await told(fill(P.is, { digit: "5" }))).toBeInTheDocument();
    vi.spyOn(Math, "random").mockReturnValue(0);
    act(() => fireEvent.click(screen.getByRole("button", { name: P.new })));
    // Seed 0: a three, and not told before the ring is asked for again.
    expect(screen.getByText(P.ringed_hint)).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.ringed })));
    expect(await told(fill(P.is, { digit: "3" }))).toBeInTheDocument();
  });

  it("counts a thousand men and a thousand women", async () => {
    renderWithProviders(<ColourblindPage />);
    await plate();
    expect(people("affected")).toEqual([79, 4]);
    expect(people("carrier")).toEqual([146]);
    setSlider(P.l_share, "0");
    setSlider(P.m_share, "10");
    expect(people("affected")).toEqual([100, 10]);
    expect(people("crossed")).toEqual([0]);
  });

  it("sets a check case up, its eye and its shares", async () => {
    renderWithProviders(<ColourblindPage />);
    await plate();
    setSlider(P.m_share, "10");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.eyes.no_m })).toBeChecked());
    expect(sliderText(P.m_share)).toMatch(/^5\.7/);
  });

  it("previews one plate for two eyes, without a control", async () => {
    renderWithProviders(<ColourblindPreview />);
    const view = await plate();
    expect(view.querySelectorAll("[data-eye]")).toHaveLength(2);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
