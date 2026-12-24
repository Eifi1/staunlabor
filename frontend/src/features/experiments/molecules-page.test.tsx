/**
 * The page of the bent water against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, water at rest as the
 * page opens; the lone pairs taken away; a molecule set by its formula, one the model gets
 * wrong and pairs without an example; thrown anew; turned by a drag; the check cases' "Set it
 * up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a fall shows its end alone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoleculesPage, MoleculesPreview } from "./molecules-page";

const X = E.molecules;
const P = X.play;
const at = (line: string, shape: string) => line.replace("{{shape}}", shape);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => text.includes("At rest") || text.includes(P.status.moving)) ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const molecule = () => screen.findByRole("img", { name: X.view_molecule });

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

describe("why water is bent", () => {
  it("opens with water at rest, draws the chart, and explains every equation", async () => {
    renderWithProviders(<MoleculesPage />);
    expect(await molecule()).toHaveTextContent("104.4°");
    expect(screen.getByRole("img", { name: X.view_push })).toHaveTextContent("H₂S");
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(sliderText(P.push)).toMatch(/^1\.25/);
    expect(status()).toBe(`${at(P.status.rest, P.shape.bent)}Measured: H₂O bent, 104.5°; H₂S bent, 92.1°.`);
  });

  it("makes water straight without its lone pairs, and bent again with one", async () => {
    renderWithProviders(<MoleculesPage />);
    await molecule();
    setSlider(P.lone, 0);
    expect(status()).toContain(at(P.status.rest, P.shape.line));
    expect(await molecule()).toHaveTextContent("180.0°");
    setSlider(P.lone, 1);
    expect(status()).toContain(at(P.status.rest, P.shape.bent));
    press("Start again");
    expect(await molecule()).toHaveTextContent("104.4°");
  });

  it("sets a molecule by its formula, and keeps the pairs to six", async () => {
    renderWithProviders(<MoleculesPage />);
    await molecule();
    press("CH₄");
    expect(status()).toContain(P.shape.tetrahedron);
    expect(await molecule()).toHaveTextContent("109.5°");
    press("SF₆");
    setSlider(P.lone, 3);
    expect(sliderText(P.bonds)).toMatch(/^3/);
    expect(status()).toContain(P.status.none);
  });

  it("says where the model is wrong, once the pairs lie in its deepest valley", async () => {
    renderWithProviders(<MoleculesPage />);
    await molecule();
    press("XeF₄");
    // Thrown anew until the fall ends in the deepest valley: about three throws in four do.
    for (let k = 0; k < 20 && !status().includes(P.status.wrong); k += 1) press(P.toss);
    expect(status()).toBe(`${at(P.status.rest, P.shape.seesaw)}Measured: XeF₄ a flat square, 90.0°. ${P.status.wrong}`);
  });

  it("turns under a drag", async () => {
    renderWithProviders(<MoleculesPage />);
    const drawing = await molecule();
    const before = drawing.innerHTML;
    act(() => {
      fireEvent.pointerDown(drawing, { pointerId: 1, pointerType: "mouse", clientX: 100, clientY: 100 });
      fireEvent.pointerMove(drawing, { pointerId: 1, pointerType: "mouse", clientX: 160, clientY: 130 });
    });
    act(() => {
      fireEvent.pointerUp(drawing, { pointerId: 1 });
    });
    expect(drawing.innerHTML).not.toBe(before);
    expect(drawing).toHaveTextContent("104.4°");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<MoleculesPage />);
    await molecule();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(P.shape.pyramid));
    expect(await molecule()).toHaveTextContent("106.7°");
  });

  it("previews the molecule, no controls", async () => {
    renderWithProviders(<MoleculesPreview paused />);
    expect(await molecule()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
