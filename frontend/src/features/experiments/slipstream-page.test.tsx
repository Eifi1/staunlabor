/**
 * The riders in the slipstream, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the line
 * and the two charts, every equation explained; the status line for two and for more; the four starts' buttons; the sliders; a check
 * case by "Set it up"; the preview.
 *
 * The page is read as a reader who asked for reduced motion has it, with the line at rest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SlipstreamPage, SlipstreamPreview } from "./slipstream-page";

const X = E.slipstream;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_line });
const press = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: (shown) => plain(shown) === plain(name) })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));
const turns = (group: string, alone = "40") => fill(P.status.turns, { group, alone });
const line = (second: string, place: string, last: string) => fill(P.status.line, { second, place, last });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("riders in the slipstream", () => {
  it("draws the line, the gap and the group, every equation explained, and says what the places save", async () => {
    renderWithProviders(<SlipstreamPage />);
    const view = plain((await scene()).textContent);
    for (const share of ["98 %", "62 %", "50 %", "47 %"]) expect(view).toContain(share);
    expect(screen.getByRole("img", { name: X.view_gap })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_group })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    says(`${line("31", "4", "44")} ${turns("45.9")}`);
  });

  it("rides in twos, in nines and five metres apart by the buttons", async () => {
    renderWithProviders(<SlipstreamPage />);
    await scene();
    press(P.starts.pair);
    says(`${fill(P.status.pair, { second: "29" })} ${turns("42.7")}`);
    press(P.starts.nine);
    says(`${line("32", "9", "48")} ${turns("49.2")}`);
    press(P.starts.wide);
    expect(sliderText(P.gap_m)).toMatch(/^500\b/);
    says(`${line("24", "4", "32")} ${turns("44.0")}`);
    press(P.starts.four);
    says(`${line("31", "4", "44")} ${turns("45.9")}`);
  });

  it("follows the sliders", async () => {
    renderWithProviders(<SlipstreamPage />);
    await scene();
    setSlider(P.speed_km_h, 60);
    says(`${line("35", "4", "49")} ${turns("69.3", "60")}`);
  });

  it("sets up the riders measured on the road", async () => {
    renderWithProviders(<SlipstreamPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    says(`${fill(P.status.pair, { second: "29" })} ${turns("42.7")}`);
  });

  it("previews the line, no controls", async () => {
    renderWithProviders(<SlipstreamPreview paused />);
    expect(plain((await scene()).textContent)).toContain("98 %");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
