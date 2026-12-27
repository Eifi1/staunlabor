/**
 * The page on falling through the Earth against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the same 42.2 minutes for every tunnel of the
 * even Earth; the layered Earth, quicker through the middle; a check case's "Set it up"; the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so nothing moves until the capsules are let go; what is read does not
 * wait for the fall.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GravitytunnelPage, GravitytunnelPreview } from "./gravitytunnel-page";

const X = E.gravitytunnel;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_uniform });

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

describe("falling through the Earth", () => {
  it("draws both tunnels and both charts, every equation explained, 42.2 minutes in the even Earth", async () => {
    renderWithProviders(<GravitytunnelPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_time })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.same, { t: "42.2" }))).toBeInTheDocument();
  });

  it("takes as long for a short tunnel of the even Earth, which starts flatter", async () => {
    renderWithProviders(<GravitytunnelPage />);
    await scene();
    type(P.distance, "km", "350");
    expect(await screen.findByText(fill(P.dip_note, { deg: "1.6" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.status.same, { t: "42.2" }))).toBeInTheDocument();
  });

  it("is quickest through the middle of the layered Earth", async () => {
    renderWithProviders(<GravitytunnelPage />);
    await scene();
    pick(P.earths.layered);
    expect(await screen.findByRole("img", { name: X.view_layered })).toBeInTheDocument();
    expect(screen.getByText(fill(P.status.longer, { t: "40.7", d: "2.6" }))).toBeInTheDocument();
    press(P.through_middle);
    expect(await screen.findByText(fill(P.status.least, { t: "38.2" }))).toBeInTheDocument();
    expect(sliderText(P.distance)).toMatch(/^20.?015/);
  });

  it("sets a check case up: the layered Earth, through the middle", async () => {
    renderWithProviders(<GravitytunnelPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await screen.findByText(fill(P.status.least, { t: "38.2" }))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.earths.layered })).toBeChecked();
  });

  it("previews the falling capsules, no controls", async () => {
    renderWithProviders(<GravitytunnelPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
