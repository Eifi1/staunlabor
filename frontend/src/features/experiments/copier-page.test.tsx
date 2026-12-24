/**
 * The copier's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the first copy; every verdict at some setting; the check cases' "Set it up";
 * a copy in the making; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the copy is finished as the page opens.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CopierPage, CopierPreview } from "./copier-page";

const X = E.copier;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the pictures made of dust", () => {
  it("draws the copy, the chart and the cut, every equation explained, the first copy clean", async () => {
    renderWithProviders(<CopierPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.clean, { black: "640", covered: "79" }));
  });

  it("veils the sheet with too little light, and loses the greys with too much", async () => {
    renderWithProviders(<CopierPage />);
    await scene();
    setSlider(P.light, 4);
    expect(status()).toContain(fill(S.veil, { white: "204" }));
    setSlider(P.light, 0);
    expect(status()).toContain(S.same);
    setSlider(P.light, 16);
    expect(status()).toContain(fill(S.bright, { covered: "79" }));
  });

  it("comes out pale with little charge, and empty with less than the bias", async () => {
    renderWithProviders(<CopierPage />);
    await scene();
    setSlider(P.charge, 250);
    expect(status()).toContain(fill(S.weak, { black: "211", covered: "52" }));
    setSlider(P.charge, 0);
    expect(status()).toContain(fill(S.blank, { black: "0" }));
    expect(screen.getByText(P.clean_never)).toBeInTheDocument();
  });

  it("keeps both greys without a bias", async () => {
    renderWithProviders(<CopierPage />);
    await scene();
    setSlider(P.bias, 0);
    expect(status()).toContain(fill(S.greys, { black: "640", covered: "79" }));
  });

  it("copies the other originals", async () => {
    renderWithProviders(<CopierPage />);
    const drawing = await scene();
    const before = drawing.innerHTML;
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.picture_steps })));
    expect(drawing.innerHTML).not.toBe(before);
  });

  it("sets up the thin layer, half of whose charge the light has taken", async () => {
    renderWithProviders(<CopierPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[0]));
    expect(status()).toContain(S.same);
  });

  it("previews the copy alone", async () => {
    renderWithProviders(<CopierPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
