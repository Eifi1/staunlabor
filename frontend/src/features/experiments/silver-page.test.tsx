/**
 * The page of the silver spoon, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the layer gone on the foil and its 12.60 mg of silver back; nothing without touching; the same silver lost to the
 * cloth; the thinnest layer's colour; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SilverPage, SilverPreview } from "./silver-page";

const W = E.silver;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string) => expect(screen.getByText(line)).toHaveAttribute("role", "status");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });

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

describe("the sulphur leaves, the silver stays", () => {
  it("draws the bath, the layer and the balance, every equation explained, the spoon black at first", async () => {
    renderWithProviders(<SilverPage />);
    await scene();
    expect(screen.getByRole("img", { name: W.view_layer })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_balance })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    said(fill(S.foil, { left: "200", look: W.looks.black, silver: "0.00" }));
    expect(screen.getByText(fill(W.balance.foil, { mg: "12.6" }))).toBeInTheDocument();
  });

  it("gives the silver back on the foil, and starts again with a black spoon", async () => {
    renderWithProviders(<SilverPage />);
    const drawing = await scene();
    expect(drawing).toHaveTextContent("0.0 min · 200 nm");
    press(W.play.end);
    said(fill(S.foil_done, { silver: "12.60" }));
    expect(drawing).toHaveTextContent("5.0 min · 0 nm");
    expect(screen.getByRole("button", { name: W.play.end })).toBeDisabled();
    press("Start again");
    expect(drawing).toHaveTextContent("0.0 min · 200 nm");
  });

  it("does nothing without touching, and takes the silver away with the cloth", async () => {
    renderWithProviders(<SilverPage />);
    await scene();
    pick(W.play.way_apart);
    press(W.play.end);
    said(fill(S.apart, { left: "200", look: W.looks.black }));
    pick(W.play.way_polish);
    said(fill(S.polish, { left: "200", look: W.looks.black, lost: "0.00" }));
    press(W.play.end);
    said(fill(S.polish_done, { lost: "12.60" }));
  });

  it("shows the thinnest layer yellow", async () => {
    renderWithProviders(<SilverPage />);
    await scene();
    setSlider(W.play.layer, 10);
    said(fill(S.foil, { left: "10", look: W.looks.yellow, silver: "0.00" }));
  });

  it("sets up the laboratory's layer of 220 nm", async () => {
    renderWithProviders(<SilverPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[5]));
    said(fill(S.foil_done, { silver: "13.86" }));
  });

  it("shows only the bath in the preview", async () => {
    renderWithProviders(<SilverPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
