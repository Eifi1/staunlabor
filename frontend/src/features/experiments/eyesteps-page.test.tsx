/**
 * The page on how chance makes an eye against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; two flat strips at first;
 * a whole run of the first seed on faked frames; the opening alone, and a lens that comes late;
 * the sliders; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import {
  BEGUN,
  generations,
  look,
  PAPER_STEPS,
  settled,
  tried,
  type Eye,
  type Pair,
  type Setup,
} from "./simulate/eyesteps";
import { EyestepsPage, EyestepsPreview } from "./eyesteps-page";

const X = E.eyesteps;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getByText((_, node) => node?.getAttribute("role") === "status" && node.tagName === "P");
const pair = () => screen.findByRole("img", { name: X.view_pair });
const count = (view: Element, part: string) => view.querySelectorAll(`[data-part="${part}"]`).length;
const press = (name: RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Types a value beside a slider, as a reader does on a logarithmic track. */
function typeIn(name: string, unit: string, value: string) {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
}
/** Lets so many seconds of faked frames pass. */
const play = (seconds: number) => act(async () => void vi.advanceTimersByTime(1000 * seconds));
const fakeFrames = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
/** The first seed's run to its end, by the port. */
function climbed(setup: Setup, from: Pair = BEGUN): Pair {
  let here = from;
  while (!settled(setup, here.better)) here = tried(setup, here, 1);
  return here;
}
const degrees = (setup: Setup, eye: Eye) => {
  const deg = look(setup, eye).finest_deg ?? NaN;
  return `${deg.toFixed(deg < 10 ? 1 : 0)}°`;
};
const told = (setup: Setup, { tries, kept, better, any }: Pair) =>
  fill(P.status.done, {
    tries: tries.toLocaleString("en"),
    kept: String(kept),
    better: degrees(setup, better),
    any: degrees(setup, any),
  });

beforeEach(() => mockExperiments());
afterEach(() => vi.useRealTimers());

describe("how chance makes an eye", () => {
  it("draws both eyes, the climb and the stations, every equation explained, both strips flat at first", async () => {
    renderWithProviders(<EyestepsPage />);
    const view = await pair();
    expect(screen.getByRole("img", { name: X.view_climb })).toBeInTheDocument();
    const stations = screen.getByRole("img", { name: X.view_stations });
    expect(count(stations, "station")).toBe(5);
    expect(count(stations, "lens")).toBe(2);
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toHaveTextContent(P.status.flat);
    expect(count(view, "lens")).toBe(0);
    expect(view).toHaveTextContent(fill(X.pair.finest, { deg: "122°" }));
    expect(screen.getByText(fill(X.sweet.odds, { steps: "227", zeros: "136" }))).toBeInTheDocument();
  });

  it("climbs to the finished eye and stops there, while the other eye gets nowhere", { timeout: 180_000 }, async () => {
    fakeFrames();
    renderWithProviders(<EyestepsPage />);
    const view = await pair();
    press(/^(run|start)$/i);
    await play(12);
    const done = { tries: "476", kept: "227", better: "1.4°", any: "87°" };
    expect(status()).toHaveTextContent(fill(P.status.done, done));
    expect(count(view, "lens")).toBe(2);
    press(/^start again$/i);
    expect(status()).toHaveTextContent(P.status.flat);
  });

  it("stops at a pinhole without a lens, and goes on once one is allowed", { timeout: 180_000 }, async () => {
    fakeFrames();
    renderWithProviders(<EyestepsPage />);
    const view = await pair();
    const start: Setup = { light_log10: 6, lens: true, intensity: 0.01 };
    const bare = { ...start, lens: false };
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.change.opening })));
    press(/^(run|start)$/i);
    await play(20);
    const pinhole = climbed(bare);
    expect(status()).toHaveTextContent(`${told(bare, pinhole)} ${P.status.helped}`);
    expect(count(view, "lens")).toBe(0);
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.change.lens })));
    await play(20);
    expect(status()).toHaveTextContent(told(start, climbed(start, pinhole)));
  });

  it("counts more generations for a laxer selection and begins anew in another light", async () => {
    renderWithProviders(<EyestepsPage />);
    await pair();
    expect(screen.getByText("363,992")).toBeInTheDocument();
    typeIn(P.intensity, "%", "0.1");
    const laxer = Math.round(generations(PAPER_STEPS, 0.001)).toLocaleString("en");
    expect(await screen.findByText(laxer)).toBeInTheDocument();
    typeIn(P.light, P.photons, "10000");
    await waitFor(() => expect(sliderText(P.light)).toMatch(/^10,000\b/));
    expect(status()).toHaveTextContent(P.status.flat);
  });

  it("sets a check case up: a cup without a lens, and the finished eye", async () => {
    renderWithProviders(<EyestepsPage />);
    const view = await pair();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.change.opening })).toBeChecked());
    expect(count(view, "lens")).toBe(0);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toHaveTextContent(fill(P.status.set_done, { better: "1.4°" })));
    expect(count(view, "lens")).toBe(1);
  });

  it("previews both eyes, without a control", async () => {
    renderWithProviders(<EyestepsPreview paused />);
    expect(await pair()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
