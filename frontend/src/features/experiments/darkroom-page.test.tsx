/**
 * The page "Four atoms of silver" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the film, the curve and the trick's drawing, every equation explained; the picture in the film before it can be seen;
 * the developer, the negative and the print; finer grains and a lower threshold; a new film; the check cases' "Set it
 * up"; and the preview.
 *
 * The page is read for a reader who asked for reduced motion, for whom the developer is through at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DarkroomPage, DarkroomPreview } from "./darkroom-page";
import { useTried } from "./tried";

const M = E.darkroom;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the sliders, told apart from any other status by its percentages. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes(" % of the grains"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const film = () => screen.findByRole("img", { name: M.view.film });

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

describe("four atoms of silver", () => {
  it("draws the film, the curve and the trick, every equation explained, the picture there but unseen", async () => {
    renderWithProviders(<DarkroomPage />);
    expect((await film()).querySelector("path")?.getAttribute("d")).toBe("");
    expect(screen.getByLabelText(M.view.chart)).toBeInTheDocument();
    expect(screen.getByLabelText(M.view.trick)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(M.play.status.latent, { atoms: "8.0", moon: "95.8", needed: "4" }));
    expect(screen.getByText(M.model.share_numbers)).toBeInTheDocument();
  });

  it("develops the negative, black in the moon, and prints it the other way round", async () => {
    renderWithProviders(<DarkroomPage />);
    await film();
    press(M.play.develop);
    await waitFor(() => expect(status()).toBe(fill(M.play.status.negative, { moon: "95.8", wall: "56.7" })));
    expect((await film()).querySelector("path")?.getAttribute("d")).toMatch(/^M/);
    expect(screen.getByRole("button", { name: M.play.develop })).toBeDisabled();
    pick(M.play.print);
    await waitFor(() => expect(status()).toBe(fill(M.play.status.print, { moon: "1.5", wall: "35.4" })));
  });

  it("gives a grain half as wide a quarter of the atoms, and lets one atom do where the threshold says so", async () => {
    renderWithProviders(<DarkroomPage />);
    await film();
    setSlider(M.play.grain, "0.5");
    await waitFor(() => expect(status()).toBe(fill(M.play.status.latent, { atoms: "2.0", moon: "14.3", needed: "4" })));
    setSlider(M.play.threshold, "1");
    await waitFor(() => expect(status()).toBe(fill(M.play.status.latent, { atoms: "2.0", moon: "86.5", needed: "1" })));
  });

  it("says that there is next to nothing to develop after too little light", async () => {
    renderWithProviders(<DarkroomPage />);
    await film();
    // On a logarithmic track the value is typed.
    const box = screen.getByRole("textbox", { name: new RegExp(`^${M.play.light}`) });
    fireEvent.change(box, { target: { value: "0.1" } });
    fireEvent.blur(box);
    await waitFor(() => expect(status()).toBe(fill(M.play.status.faint, { needed: "4" })));
  });

  it("puts a new film in, not yet developed", async () => {
    renderWithProviders(<DarkroomPage />);
    await film();
    press(M.play.develop);
    await waitFor(() => expect(screen.getByRole("button", { name: M.play.develop })).toBeDisabled());
    press(M.play.fresh);
    await waitFor(() => expect(screen.getByRole("button", { name: M.play.develop })).toBeEnabled());
  });

  it("sets up Silberstein's one hit as a negative", async () => {
    renderWithProviders(<DarkroomPage />);
    await film();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(M.play.status.negative, { moon: "63.2", wall: "39.3" })));
  });

  it("previews the film, no controls", async () => {
    renderWithProviders(<DarkroomPreview paused />);
    expect(await film()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
