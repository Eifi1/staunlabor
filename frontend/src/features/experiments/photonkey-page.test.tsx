/**
 * The page of the eavesdropper who gives herself away against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the drawings, every equation explained; photons read
 * by hand or let pass; fifty at once and what the comparison says, on a perfect line and on one
 * with faults; her filter by a coin or fixed; other photons after a restart; the check cases' "Set
 * it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing flies until a button sends it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhotonkeyPage, PhotonkeyPreview } from "./photonkey-page";

const X = E.photonkey;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const BURST = fill(X.play.burst, { photons: "50" });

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

describe("the eavesdropper who gives herself away", () => {
  it("draws the line, the table and both charts, every equation explained", async () => {
    renderWithProviders(<PhotonkeyPage />);
    await scene();
    for (const name of [X.view_table, X.view_errors, X.view_left]) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    // Four in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(said("none"));
  });

  it("reads one photon by hand with either cross, or lets it pass", async () => {
    renderWithProviders(<PhotonkeyPage />);
    const line = within(await scene());
    press(X.play.hands.pass);
    expect(await line.findByText(X.scene.passes)).toBeInTheDocument();
    for (const name of [X.play.hands.upright, X.play.hands.slanted]) {
      press(name);
      expect(line.queryByText(X.scene.passes)).not.toBeInTheDocument();
      // Anna's bit, the listener's and Ben's.
      expect(line.getAllByText(/^Bit [01]$/)).toHaveLength(3);
    }
    expect(line.getByText(new RegExp([X.scene.dropped, X.scene.same, X.scene.wrong].join("|")))).toBeInTheDocument();
  });

  it("leaves no trace while every photon is let pass", async () => {
    renderWithProviders(<PhotonkeyPage />);
    await scene();
    for (let i = 0; i < 20; i += 1) press(X.play.hands.pass);
    expect(status().join()).toContain("no difference");
  });

  it("finds five wrong ones among the first twenty compared and throws the key away", async () => {
    renderWithProviders(<PhotonkeyPage />);
    await scene();
    press(BURST);
    await waitFor(() => expect(status()).toContain(said("caught", { compared: "20", wrong: "5" })));
    press("Start again");
    await waitFor(() => expect(status()).toContain(said("none")));
    for (let i = 0; i < 12; i += 1) press(BURST);
    expect(screen.getByRole("button", { name: BURST })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.hands.upright })).toBeDisabled();
  });

  it("cannot tell the line's faults from hers: it shortens the key or throws it away at 11%", async () => {
    renderWithProviders(<PhotonkeyPage />);
    await scene();
    setSlider(X.play.read_pct, "0");
    setSlider(X.play.compared, "80");
    setSlider(X.play.noise_pct, "2");
    for (let i = 0; i < 4; i += 1) press(BURST);
    const low = X.play.status.low.split("{{rate}}")[1];
    await waitFor(() => expect(status().some((line) => line?.endsWith(low))).toBe(true));
    setSlider(X.play.read_pct, "100");
    for (let i = 0; i < 4; i += 1) press(BURST);
    const high = X.play.status.high.split("{{rate}}")[1];
    await waitFor(() => expect(status().some((line) => line?.endsWith(high))).toBe(true));
  });

  it("says so while the two have not had the same cross yet, and turns a fixed filter", async () => {
    renderWithProviders(<PhotonkeyPage />);
    await scene();
    expect(screen.queryByRole("slider", { name: X.play.filter_deg })).not.toBeInTheDocument();
    pick(X.play.filters.fixed);
    expect(sliderText(X.play.filter_deg)).toMatch(/^22\.5/);
    setSlider(X.play.filter_deg, "10");
    press(BURST);
    // Whichever photons these are, somebody has been reading them all.
    await waitFor(() => expect(status().join()).toContain("someone has been listening"));
  });

  it("sets up the check cases: her filter upright, 72 bits, a line with faults, in between", async () => {
    renderWithProviders(<PhotonkeyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(X.play.filter_deg)).toMatch(/^0/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.compared)).toMatch(/^72/));
    expect(screen.getByRole("radio", { name: X.play.filters.coin })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.noise_pct)).toMatch(/^11/));
    expect(sliderText(X.play.read_pct)).toMatch(/^0/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.filter_deg)).toMatch(/^22\.5/));
  });

  it("previews the line, no controls", async () => {
    renderWithProviders(<PhotonkeyPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
