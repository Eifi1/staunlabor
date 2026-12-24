/**
 * The tensegrity prism's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the prism, the hand's torque,
 * the trick's side string and the stiffness matrix's eigenvalues, every
 * equation explained; Burkhardt's model standing at 150° with 3.41 N in its
 * side strings and 3.84 N in its sticks; turned by hand to 140°, 50.2 mN·m,
 * and back at 150° once let go; a millimetre loose, free from 132.3° to
 * 167.7°; just fitting, wobbling; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the top is not
 * drawn turning back but stands where it comes to rest at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TensegrityPage, TensegrityPreview } from "./tensegrity-page";
import { useTried } from "./tried";

const T = E.tensegrity;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: how the prism stands. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("°"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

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

describe("sticks standing in the air", () => {
  it("draws the prism, the torque, the trick and the eigenvalues, every equation explained, standing at 150°", async () => {
    renderWithProviders(<TensegrityPage />);
    await scene();
    for (const name of [T.view_chart, T.view_trick, T.view_modes]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(T.play.status.rest, { side: "3.41", strut: "3.84" }));
    expect(sliderText(T.play.twist)).toMatch(/^150\.0\b/);
    expect(screen.getByRole("button", { name: T.play.let_go })).toBeDisabled();
    expect(screen.getByText(T.model.hand_numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("turned by hand to 140° it pushes back with 50.2 mN·m, and let go it stands at 150° again", async () => {
    renderWithProviders(<TensegrityPage />);
    await scene();
    setSlider(T.play.twist, "140");
    await waitFor(() => expect(status()).toBe(fill(T.play.status.held, { twist: "140.0", torque: "50.2" })));
    press(T.play.let_go);
    await waitFor(() => expect(status()).toBe(fill(T.play.status.rest, { side: "3.41", strut: "3.84" })));
    expect(sliderText(T.play.twist)).toMatch(/^150\.0\b/);
  });

  it("tied a millimetre too long it turns freely from 132.3° to 167.7°, tied just to fit it wobbles", async () => {
    renderWithProviders(<TensegrityPage />);
    await scene();
    setSlider(T.play.tighten, "-1");
    await waitFor(() => expect(status()).toBe(fill(T.play.status.loose, { lo: "132.3", hi: "167.7" })));
    setSlider(T.play.twist, "140");
    await waitFor(() => expect(status()).toBe(fill(T.play.status.held_free, { twist: "140.0" })));
    setSlider(T.play.tighten, "0");
    press(T.play.let_go);
    await waitFor(() => expect(status()).toBe(T.play.status.fits));
  });

  it("sets up the hand at 120° and the nine equal strings", async () => {
    renderWithProviders(<TensegrityPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(T.play.status.held, { twist: "120.0", torque: "420.9" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(T.play.status.fits));
    expect(sliderText(T.play.strut)).toMatch(/^111\.9\b/);
  });

  it("previews a hand turning the top, no controls", async () => {
    renderWithProviders(<TensegrityPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
