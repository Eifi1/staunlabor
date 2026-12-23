/**
 * The ion trap's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the saddle, the path, the three ions' lanes and the trick's
 * drawing, every equation explained; the start that holds; the still field that loses the ion
 * after 36 ns; too much voltage; magnesium lost where barium stays; a start too wide just inside
 * the edge; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the ion waits, and the status, which tells
 * the whole run, stands at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IontrapPage, IontrapPreview } from "./iontrap-page";
import { useTried } from "./tried";

const X = E.iontrap;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
/** The play's line under the controls: what becomes of the ion. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => text.includes("ion"));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the ion trap", () => {
  it("draws the saddle, the path, the lanes and the trick, every equation explained, the ion held", async () => {
    renderWithProviders(<IontrapPage />);
    await scene();
    for (const name of [X.view_chart, X.view_edge, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(X.play.status.held, { swing: "4.94" }));
    expect(sliderText(X.play.volts)).toMatch(/^1,?600\b/);
    expect(screen.getByText(fill(X.play.swing_note, { simple: "4.60" }))).toBeInTheDocument();
  });

  it("loses the ion in a still field after 36 ns, where no frequency counts", async () => {
    renderWithProviders(<IontrapPage />);
    await scene();
    pick(X.play.fields.still);
    await waitFor(() => expect(status()).toBe(fill(X.play.status.still, { time: "36" })));
    expect(screen.getByRole("slider", { name: X.play.mhz })).toBeDisabled();
  });

  it("loses the ion at too much voltage, and just inside the edge when it is let go too far out", async () => {
    renderWithProviders(<IontrapPage />);
    await scene();
    setSlider(X.play.volts, "3000");
    await waitFor(() => expect(status()).toBe(fill(X.play.status.lost, { q: "1.038", time: "81" })));
    setSlider(X.play.volts, "2600");
    await waitFor(() => expect(status()).toBe(fill(X.play.status.wide, { time: "105" })));
  });

  it("loses magnesium where barium stays", async () => {
    renderWithProviders(<IontrapPage />);
    await scene();
    pick(X.play.ions.magnesium);
    await waitFor(() => expect(status()).toBe(fill(X.play.status.lost, { q: "0.923", time: "99" })));
    pick(X.play.ions.barium);
    await waitFor(() => expect(status()).toBe(fill(X.play.status.held, { swing: "1.34" })));
  });

  it("sets up the check cases: barium's simple swing, then the still field", async () => {
    renderWithProviders(<IontrapPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(fill(X.play.status.held, { swing: "1.34" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(X.play.status.still, { time: "36" })));
  });

  it("lets the ion go on request, runs it to the rod and stops there", async () => {
    renderWithProviders(<IontrapPage />);
    await scene();
    setSlider(X.play.volts, "3000");
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.let_go })));
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
    // 81 ns are 1.9 flips, a flip a second.
    await waitFor(() => expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument(), {
      timeout: 60_000,
    });
  }, 180_000);

  it("previews the ion held, no controls", async () => {
    renderWithProviders(<IontrapPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
