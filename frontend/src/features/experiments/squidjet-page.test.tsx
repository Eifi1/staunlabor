/**
 * The squid as a rocket, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the squid, its speed
 * and the trick's chart, every equation explained; the status lines at rest, in the squeeze and at the end; more squeezes and a check case by
 * "Set it up"; the preview.
 *
 * Most swims are read for a reader who asked for reduced motion, for whom they go straight to the end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SquidjetPage, SquidjetPreview } from "./squidjet-page";

const X = E.squidjet;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) => expect(lines()).toContain(plain(fill(line, values)));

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

describe("the squid as a rocket", () => {
  it("draws the squid, its speed and the trick, every equation explained", async () => {
    renderWithProviders(<SquidjetPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_speed })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.ready, { water: "175", body: "350" });
  });

  it("squeezes once and is sixteen body lengths away, and further with six squeezes", async () => {
    renderWithProviders(<SquidjetPage />);
    await scene();
    press(P.go);
    says(P.status.done, { t: "3.00", way: "16.1", v: "1.0" });
    setSlider(P.jets, 6);
    says(P.status.ready, { water: "175", body: "350" });
    press(P.go);
    says(P.status.done, { t: "3.00", way: "39.4", v: "3.0" });
  });

  it("starts with the squeeze for a reader who wants to see it move", async () => {
    vi.unstubAllGlobals();
    renderWithProviders(<SquidjetPage />);
    await scene();
    press(P.go);
    const ending = plain(P.status.squeeze).split(". ")[1];
    expect(lines().some((line) => line.endsWith(ending))).toBe(true);
  });

  it("sets up the squeeze without drag", async () => {
    renderWithProviders(<SquidjetPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    says(P.status.ready, { water: "175", body: "350" });
    press(P.go);
    says(P.status.done, { t: "3.00", way: "21.3", v: "1.8" });
  });

  it("previews the swim, no controls", async () => {
    renderWithProviders(<SquidjetPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
