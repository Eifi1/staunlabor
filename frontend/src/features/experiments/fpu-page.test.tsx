/**
 * The page of the vibration that comes back against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the energy gone over to the second shape and back at swing
 * 146; even and very uneven springs; half as many springs; the steps of 1955; slow motion; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the row stands at swing 0, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FpuPage, FpuPreview } from "./fpu-page";

const X = E.fpu;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_chain });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("The vibration that comes back", () => {
  it("draws the row, the curves and the return, every equation explained, all the energy in the first shape", async () => {
    renderWithProviders(<FpuPage />);
    const view = within(await scene());
    expect(view.getByText(fill(X.scene.swing, { value: "0" }))).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.first, { value: "100" }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_shares })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_return })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(P.status.start)).toBeInTheDocument();
  });

  it("hands the energy to the second shape at swing 73 and has it back at 146", async () => {
    renderWithProviders(<FpuPage />);
    await scene();
    setSlider(P.swing, "73");
    const out = { swing: "73", first: "10", other: "2", most: "87" };
    expect(await screen.findByText(fill(P.status.out, out))).toBeInTheDocument();
    setSlider(P.swing, "160");
    const back = { swing: "160", first: "76", back: "146", share: "98" };
    expect(await screen.findByText(fill(P.status.back, back))).toBeInTheDocument();
  });

  it("keeps it all with even springs, and comes back sooner and less whole with very uneven ones", async () => {
    renderWithProviders(<FpuPage />);
    await scene();
    setSlider(P.swing, "100");
    setSlider(P.strength, "0");
    expect(await screen.findByText(fill(P.status.even, { swing: "100" }))).toBeInTheDocument();
    setSlider(P.strength, "2");
    expect(await screen.findByText(new RegExp("At swing 52 it had 83 % back"))).toBeInTheDocument();
  });

  it("holds the unevenness to what half as many springs bear", async () => {
    renderWithProviders(<FpuPage />);
    await scene();
    setSlider(P.strength, "2");
    pick("16");
    await waitFor(() => expect(sliderText(P.strength)).toMatch(/^1\.25/));
  });

  it("changes the caption in slow motion", async () => {
    renderWithProviders(<FpuPage />);
    await scene();
    expect(screen.getByText(plain(P.caption_fast))).toBeInTheDocument();
    pick(P.pace_slow);
    expect(await screen.findByText(plain(P.caption_slow))).toBeInTheDocument();
  });

  it("sets up the steps of 1955, which come back at 157", async () => {
    renderWithProviders(<FpuPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const back = { swing: "157", first: "98", back: "157", share: "98" };
    expect(await screen.findByText(fill(P.status.back, back))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.method_maniac })).toBeChecked();
  });

  it("previews the row, no controls", async () => {
    renderWithProviders(<FpuPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
