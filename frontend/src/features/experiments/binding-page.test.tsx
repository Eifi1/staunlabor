/**
 * The page on why the sun shines against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained;
 * the scales level until something happens; hydrogen joined lighter, iron joined
 * heavier, uranium split lighter; a new setting that levels them again; the check
 * cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so an event is over at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BindingPage, BindingPreview } from "./binding-page";

const B = E.binding;
const said = (key: keyof typeof B.play.status, values: Record<string, string>) =>
  Object.entries(values).reduce<string>((text, [k, v]) => text.replace(`{{${k}}}`, v), B.play.status[key]);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scales = () => screen.findByRole("img", { name: B.view_scene });
// The nucleons on the pan are outlined, the two balls of the key are not.
const nucleonsIn = (view: HTMLElement) => view.querySelectorAll("circle[stroke]");
const SUN = "4 × ¹H → ⁴He";
const SUNLIGHT = said("lighter", { event: SUN, share: "0.712", mev: "26.73" });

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

describe("why the sun shines", () => {
  it("draws the level scales, the curve and the drop, every equation explained", async () => {
    renderWithProviders(<BindingPage />);
    const view = await scales();
    for (const name of [B.view_curve, B.view_drop]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    // The mathematical background is folded up, so its link has no name for a role query yet.
    expect(screen.getByText(E.exhibits.compost.title).closest("a")).toHaveAttribute("href", "/compost");
    expect(nucleonsIn(view)).toHaveLength(4);
    expect(status()).toContain(said("ready", { event: SUN }));
    expect(screen.getByRole("button", { name: B.play.back })).toBeDisabled();
  });

  it("makes helium lighter than its hydrogen, and levels the scales again on going back", async () => {
    renderWithProviders(<BindingPage />);
    const view = await scales();
    press(B.play.do_join);
    await waitFor(() => expect(status()).toContain(SUNLIGHT));
    expect(view).toHaveTextContent(B.scene.out.replace("{{mev}}", "26.73"));
    press(B.play.back);
    await waitFor(() => expect(status()).toContain(said("ready", { event: SUN })));
  });

  it("makes joined iron heavier and split uranium lighter", async () => {
    renderWithProviders(<BindingPage />);
    await scales();
    pick(B.play.examples.iron);
    press(B.play.do_join);
    await waitFor(() =>
      expect(status()).toContain(said("heavier", { event: "2 × ⁵⁶Fe → ¹¹²Cd", share: "0.029", mev: "30.64" })),
    );
    expect(screen.getByText(B.play.coal_needed)).toBeInTheDocument();
    pick(B.play.examples.uranium);
    press(B.play.do_split);
    await waitFor(() =>
      expect(status()).toContain(said("lighter", { event: "²³⁶U → 2 × ¹¹⁸Sn", share: "0.103", mev: "225.75" })),
    );
    expect(screen.queryByText(B.play.coal_needed)).not.toBeInTheDocument();
  });

  it("weighs what the slider and the choices set, and is level again after every change", async () => {
    renderWithProviders(<BindingPage />);
    const view = await scales();
    press(B.play.do_join);
    await waitFor(() => expect(status()).toContain(SUNLIGHT));
    setSlider(B.play.nucleons, "16");
    await waitFor(() => expect(status()).toContain(said("ready", { event: "4 × ⁴He → ¹⁶O" })));
    expect(nucleonsIn(view)).toHaveLength(16);
    pick("2");
    pick(B.play.way_split);
    await waitFor(() => expect(status().join()).toMatch(/¹⁶O → 2 × ⁸Be/));
    expect(screen.getByRole("radio", { name: B.play.examples.sun })).not.toBeChecked();
  });

  it("sets up the three cases the scales can show, already happened", async () => {
    renderWithProviders(<BindingPage />);
    await scales();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(3);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status().join()).toMatch(/3 × ⁴He → ¹²C.*7\.27/));
    expect(sliderText(B.play.nucleons)).toMatch(/^12\b/);
  });

  it("previews the scales, no controls", async () => {
    renderWithProviders(<BindingPreview paused />);
    expect(await scales()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
