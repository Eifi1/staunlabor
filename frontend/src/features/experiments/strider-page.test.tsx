/**
 * The walking crank's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the views and every equation explained;
 * six legs at the start, then one; the rod k too long, where the crank sticks,
 * and Jansen's lengths put back; the crank by hand; the check cases' "Set it
 * up"; the preview.
 *
 * Read for a reader who asked for reduced motion: the crank starts at rest, so
 * no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StriderPage, StriderPreview } from "./strider-page";
import { useTried } from "./tried";

const P = E.strider;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const view = () => screen.findByRole("img", { name: P.view_walker });
const said = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());
const SIX = fill(P.play.status.walks, { legs: "6", advance: "142", wobble: "0.08" });
const lengthOf = (part: string) => fill(P.play.length, { part });
const legs = (count: string) =>
  act(() =>
    fireEvent.click(within(screen.getByRole("radiogroup", { name: P.play.legs })).getByRole("radio", { name: count })),
  );

beforeEach(() => {
  useTried.getState().forget();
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

describe("the crank that walks", () => {
  it("draws the walker, the feet's heights and the foot's path, every equation explained, on six legs", async () => {
    renderWithProviders(<StriderPage />);
    await view();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    await said(SIX);
  });

  it("goes nowhere on one leg, and sways by more than a centimetre on four", async () => {
    renderWithProviders(<StriderPage />);
    await view();
    legs("1");
    await said(fill(P.play.status.alone, { wobble: "22.46" }));
    legs("4");
    await said(fill(P.play.status.walks, { legs: "4", advance: "136", wobble: "1.44" }));
  });

  it("sticks with the rod k at 63.1 cm, and walks again with Jansen's lengths", async () => {
    renderWithProviders(<StriderPage />);
    await view();
    const holy = screen.getByRole("button", { name: P.play.holy });
    expect(holy).toBeDisabled();
    setSlider(lengthOf("k"), 63.1);
    await said(fill(P.play.status.sticks, { deg: "186.5" }));
    expect(screen.getByText(P.chart.sticks)).toBeInTheDocument();
    setSlider(P.play.crank, 300);
    await waitFor(() => expect(sliderText(P.play.crank)).toMatch(/^186/));
    act(() => fireEvent.click(holy));
    await said(SIX);
    expect(holy).toBeDisabled();
  });

  it("offers another part's length once that part is chosen", async () => {
    renderWithProviders(<StriderPage />);
    await view();
    act(() => fireEvent.change(screen.getByRole("combobox", { name: P.play.part }), { target: { value: "h" } }));
    await waitFor(() => expect(sliderText(lengthOf("h"))).toMatch(/^65\.7/));
    expect(screen.queryByRole("slider", { name: lengthOf("k") })).not.toBeInTheDocument();
  });

  it("sets up the printed position and the quiet hip from the examples", async () => {
    renderWithProviders(<StriderPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.play.crank)).toMatch(/^272/));
    expect(screen.getByRole("button", { name: P.play.holy })).toBeEnabled();
    act(() => fireEvent.click(buttons[4]));
    await said(SIX);
  });

  it("previews the walker, no controls", async () => {
    renderWithProviders(<StriderPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
