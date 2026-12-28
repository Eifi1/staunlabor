/**
 * The page of the atoms that wander through solid metal against the engine's defaults (`src/test/experiments.ts`): the lattice, the rods and the
 * slices, every equation explained; the hops counted by hand-made frames; gold in place of lead; the rods' depths by temperature and time; a check
 * case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AtomhopPage, AtomhopPreview } from "./atomhop-page";
import { picture } from "./simulate/atomhop";

const X = E.atomhop;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const lattice = () => screen.findByRole("img", { name: X.view_lead });
const rods = () => plain(screen.getByRole("img", { name: X.view_rods }).textContent);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the atoms that wander through solid metal", () => {
  it("draws the lattice, the rods and the slices, every equation explained, and waits with a sharp border", async () => {
    renderWithProviders(<AtomhopPage />);
    expect(await lattice()).toBeInTheDocument();
    expect(rods()).toContain(fill(X.rods.gold, { depth: "5.6 mm" }));
    expect(rods()).toContain(fill(X.rods.lead, { depth: "98 nm" }));
    expect(screen.getByRole("img", { name: X.view_slices })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.start_lead);
  });

  it("lets the atoms hop, first one by one", async () => {
    renderWithProviders(<AtomhopPage />);
    await lattice();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(6);
    const counted = lines()
      .map((line) => /(\d+)\D+(\d+)\D+56/.exec(line))
      .find((match) => match !== null);
    const hops = Number(counted?.[1]);
    // A frame or two are lost at the start: 24 hops after six seconds at most.
    expect(hops).toBeGreaterThan(15);
    expect(hops).toBeLessThan(26);
    expect(Number(counted?.[2])).toBe(picture("lead", 1896, hops).far);
  });

  it("puts gold into the gaps instead", async () => {
    renderWithProviders(<AtomhopPage />);
    await lattice();
    pick(X.play.way_gold);
    expect(await screen.findByRole("img", { name: X.view_gold })).toBeInTheDocument();
    await says(S.start_gold);
  });

  it("goes twice as deep in four times the time, and lead moves too once it is hot", async () => {
    renderWithProviders(<AtomhopPage />);
    await lattice();
    type(`${X.play.years} (${X.play.years_unit})`, "16");
    await waitFor(() => expect(rods()).toContain(fill(X.rods.gold, { depth: "11 mm" })));
    setSlider(X.play.celsius, "320");
    await waitFor(() => expect(rods()).toContain(fill(X.rods.lead, { depth: "8.3 mm" })));
  });

  it("sets up the rods of 1896", async () => {
    renderWithProviders(<AtomhopPage />);
    await lattice();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await screen.findByRole("img", { name: X.view_gold })).toBeInTheDocument();
    expect(sliderText(X.play.celsius)).toMatch(/^251/);
  });

  it("previews the lattice, no controls", async () => {
    renderWithProviders(<AtomhopPreview paused />);
    expect(await lattice()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
