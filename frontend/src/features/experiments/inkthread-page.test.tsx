/**
 * The thread in the pipe tears, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the pipe, the
 * two charts, every equation explained; every line of the status with a setting that gives it; the three speeds' buttons and the two
 * inflows; a check case by "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the water stands until the run button is pressed, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { InkthreadPage, InkthreadPreview } from "./inkthread-page";

const X = E.inkthread;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_pipe });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
/** The toggle's option, whichever role the kit gives it. */
const inflow = (name: string) => act(() => fireEvent.click(screen.getByText(name)));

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

describe("the thread in the pipe tears", () => {
  it("draws the pipe, the losses and the trick, every equation explained, with the thread straight", async () => {
    renderWithProviders(<InkthreadPage />);
    expect(await scene()).toHaveTextContent(X.scene.straight);
    expect(screen.getByRole("img", { name: X.view_loss })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_edge })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.straight, { re: "994", edge: "0.116" });
  });

  it("sends patches past a little faster, and tears the thread faster still", async () => {
    renderWithProviders(<InkthreadPage />);
    await scene();
    press(P.speeds.faster);
    says(P.status.patches, { re: "2,983", edge: "0.116", high: "0.201" });
    expect(await scene()).toHaveTextContent(X.scene.patches);
    press(P.speeds.fast);
    says(P.status.torn, { re: "5,967", times: "3.4" });
    expect(await scene()).toHaveTextContent(X.scene.torn);
    press(P.speeds.slow);
    says(P.status.straight, { re: "994", edge: "0.116" });
  });

  it("keeps the thread straight at the same speed when the water comes in calmly", async () => {
    renderWithProviders(<InkthreadPage />);
    await scene();
    press(P.speeds.fast);
    inflow(P.inflows.calm);
    says(P.status.calm, { re: "5,967", edge: "0.654" });
    inflow(P.inflows.ordinary);
    says(P.status.torn, { re: "5,967", times: "3.4" });
  });

  it("tears it sooner in warm water", async () => {
    renderWithProviders(<InkthreadPage />);
    await scene();
    setSlider(P.water, 50);
    says(P.status.straight, { re: "1,829", edge: "0.063" });
    setSlider(P.width, 40);
    says(P.status.patches, { re: "3,658", edge: "0.031", high: "0.055" });
  });

  it("sets up Reynolds's glass pipe with calm water", async () => {
    renderWithProviders(<InkthreadPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.width)).toMatch(/^26\.8\b/);
    says(P.status.calm, { re: "12,284", edge: "0.635" });
  });

  it("previews the torn thread, no controls", async () => {
    renderWithProviders(<InkthreadPreview paused />);
    expect(await scene()).toHaveTextContent(X.scene.torn);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
