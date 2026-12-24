/**
 * The truss bridge's page against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the bridge, the chart and the trick's
 * drawing, every equation explained; a rod chosen by a tap and by the slider;
 * taken out, a rod that carries something folds the bridge and one that carries
 * nothing does not until the load comes; the rod nothing on the deck needs; a load
 * too heavy; an even load; two check cases' "Set it up"; and the preview.
 *
 * For a reader who asked for reduced motion the fold goes straight to its end, so
 * no frame has to be waited for but where the load runs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrussPage, TrussPreview } from "./truss-page";
import { useTried } from "./tried";

const T = E.truss;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen.getAllByRole("status").find((element) => /rod/i.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const bridge = () => screen.findByRole("img", { name: T.view_bridge });
const stands = (rod: string, kn: string) => fill(S.stands, { rod, kn });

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

describe("the truss bridge", () => {
  it("draws the bridge, the chart and the trick, every equation explained, 100 kN in the middle", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(`${stands("9", "258")} ${fill(S.pushed, { rod: "16", kn: "55.9" })}`);
    expect(screen.getByText(T.sweet.along)).toBeInTheDocument();
  });

  it("folds without a rod that carries something, and stands again once it is back", async () => {
    renderWithProviders(<TrussPage />);
    const drawing = await bridge();
    const straight = drawing.querySelector('[data-rod="1"]')?.getAttribute("y2");
    act(() => fireEvent.click(drawing.querySelector('[data-rod="3"]') as Element));
    await waitFor(() => expect(sliderText(T.play.rod)).toMatch(/^3\b/));
    expect(status()).toContain(fill(S.pulled, { rod: "3", kn: "125.0" }));
    press(T.play.take_out);
    await waitFor(() => expect(status()).toBe(fill(S.folds_pulled, { rod: "3", kn: "125.0" })));
    expect(drawing.querySelector('[data-rod="1"]')?.getAttribute("y2")).not.toBe(straight);
    press(T.play.put_back);
    await waitFor(() => expect(status()).toContain(stands("9", "258")));
    expect(drawing.querySelector('[data-rod="1"]')?.getAttribute("y2")).toBe(straight);
  });

  it("stands without Pratt's rod 12 until the load comes to the first joint", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    pick(T.play.pratt);
    setSlider(T.play.rod, "12");
    await waitFor(() => expect(status()).toContain(fill(S.idle, { rod: "12" })));
    press(T.play.take_out);
    await waitFor(() => expect(status()).toBe(fill(S.loose, { rod: "12" })));
    setSlider(T.play.place, "5");
    await waitFor(() => expect(status()).toBe(fill(S.folds_pulled, { rod: "12", kn: "100.0" })));
  });

  it("buckles under too heavy a load also without an idle rod, and says that the rod is out", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    pick(T.play.pratt);
    setSlider(T.play.rod, "12");
    press(T.play.take_out);
    setSlider(T.play.load, "600");
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.buckles, { rod: "8", kn: "258" })} ${fill(S.out_idle, { rod: "12" })}`),
    );
  });

  it("says that nothing on the deck needs Pratt's middle upright", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    pick(T.play.pratt);
    press(T.play.take_out);
    await waitFor(() => expect(status()).toBe(fill(S.never, { rod: "16" })));
  });

  it("buckles under too heavy a load, and needs no rod for one over the support", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    setSlider(T.play.rod_mm, "60");
    await waitFor(() => expect(status()).toContain(fill(S.buckles, { rod: "9", kn: "33" })));
    setSlider(T.play.place, "0");
    await waitFor(() => expect(status()).toBe(`${S.over_support} ${fill(S.idle, { rod: "16" })}`));
  });

  it("spreads the load, which then does not run, and puts the rod back for another bridge", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    press(T.play.take_out);
    pick(T.play.howe);
    await waitFor(() => expect(screen.getByRole("button", { name: T.play.take_out })).toBeInTheDocument());
    pick(T.play.spread_all);
    await waitFor(() => expect(status()).toContain(stands("11", "329")));
    expect(screen.getByRole("button", { name: /run/i })).toBeDisabled();
  });

  it("sets up the textbook's rod and Howe's pushed diagonal", async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toContain(fill(S.pushed, { rod: "8", kn: "34.6" })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(fill(S.pushed, { rod: "13", kn: "212.1" })));
  });

  it("runs the load along the bridge", { timeout: 180_000 }, async () => {
    renderWithProviders(<TrussPage />);
    await bridge();
    const before = sliderText(T.play.place);
    press("Run");
    await waitFor(() => expect(sliderText(T.play.place)).not.toBe(before), { timeout: 60_000 });
    press("Pause");
  });

  it("previews the bridge, no controls", async () => {
    renderWithProviders(<TrussPreview paused />);
    expect(await bridge()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
