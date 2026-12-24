/**
 * The page of paper, sheet metal or lead against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the plate made
 * thicker and of another material, and who is stopped by it; the bursts, counted, cleared and
 * begun anew for another plate; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing is sent but by the button.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShieldingPage, ShieldingPreview } from "./shielding-page";

const X = E.shielding;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const S = X.play.status;
const plate = (material: keyof typeof X.materials, thickness: string) =>
  fill(S.plate, { material: X.materials[material], thickness });
const percent = (value: string) => fill(S.percent, { value });
const said = (key: "all" | "alpha" | "both", of: string, beta: string, gamma: string) =>
  fill(S[key], { plate: of, beta, gamma });
const texts = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The slider is logarithmic: its own position is the kit's affair, so the thickness is typed. */
const thick = (mm: string) => {
  const typed = screen
    .getAllByRole("textbox")
    .find((box) => box.getAttribute("aria-label")?.includes(X.play.thickness)) as HTMLInputElement;
  act(() => {
    fireEvent.change(typed, { target: { value: mm } });
    fireEvent.blur(typed);
  });
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const BURST = fill(X.play.burst, { count: "1,000" });
const FIRST = said("alpha", plate("paper", "0.10 mm"), percent("97"), fill(S.over, { value: "99.9" }));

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

describe("paper, sheet metal or lead", () => {
  it("draws the three rays, the shares and the reaches, every equation explained", async () => {
    renderWithProviders(<ShieldingPage />);
    await scene();
    for (const name of [X.view_share, X.view_reach]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(texts()).toContain(FIRST);
  });

  it("says who is stopped as the plate grows and changes its material", async () => {
    renderWithProviders(<ShieldingPage />);
    await scene();
    thick("0.05");
    await waitFor(() =>
      expect(texts()).toContain(
        said("all", plate("paper", "0.050 mm"), percent("98"), fill(S.over, { value: "99.9" })),
      ),
    );
    thick("5");
    pick(X.materials.aluminium);
    await waitFor(() => expect(texts()).toContain(said("both", plate("aluminium", "5.0 mm"), "", percent("90"))));
    pick(X.materials.lead);
    await waitFor(() => expect(texts()).toContain(said("both", plate("lead", "5.0 mm"), "", percent("53"))));
    thick("1000");
    await waitFor(() =>
      expect(texts()).toContain(said("both", plate("lead", "1.0 m"), "", fill(S.under, { value: "0.1" }))),
    );
    expect(screen.getByText(X.play.rare)).toBeInTheDocument();
  });

  it("counts a thousand of each at a press, and begins anew for another plate", async () => {
    renderWithProviders(<ShieldingPage />);
    const view = await scene();
    press(BURST);
    await waitFor(() => expect(view).toHaveTextContent("970"));
    expect(view).toHaveTextContent("999");
    press(BURST);
    await waitFor(() => expect(view).toHaveTextContent("2,000"));
    press(X.play.clear);
    await waitFor(() => expect(view).not.toHaveTextContent("2,000"));
    pick(X.materials.lead);
    thick("5");
    press(BURST);
    await waitFor(() => expect(view).toHaveTextContent("554"));
    thick("6");
    await waitFor(() => expect(view).not.toHaveTextContent("1,000"));
  });

  it("sets up the check cases: lead's half thickness, forty-one millimetres of air", async () => {
    renderWithProviders(<ShieldingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.materials.lead })).toBeChecked());
    expect(sliderText(X.play.thickness)).toMatch(/^5\.58\b/);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.materials.air })).toBeChecked());
    expect(sliderText(X.play.thickness)).toMatch(/^41\.0\b/);
  });

  it("previews one plate after the other, no controls", async () => {
    renderWithProviders(<ShieldingPreview paused />);
    expect(await scene()).toHaveTextContent(X.materials.paper);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
