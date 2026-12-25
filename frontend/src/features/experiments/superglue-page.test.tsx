/**
 * The glue's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; a bare gap that lets the cube fall, faces brought close, water, superglue and a load too
 * heavy for it; the check cases' "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so a fall goes straight to the floor.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SupergluePage, SupergluePreview } from "./superglue-page";

const X = E.superglue;
const S = X.play.status;
const says = (line: string, gap: string, held: string, weight: string) =>
  line.replace("{{gap}}", gap).replace("{{held}}", held).replace("{{weight}}", weight);
/** The line under the sliders among the page's status regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const hangs = () => screen.findByRole("img", { name: X.view_scene.hangs });
const lies = () => screen.findByRole("img", { name: X.view_scene.lies });

beforeEach(() => {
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

describe("the cube under the block", () => {
  it("draws the joint, the chart and the three steps, every equation explained, and starts with a fall", async () => {
    renderWithProviders(<SupergluePage />);
    await lies();
    for (const name of [X.view_chart, X.view_steps]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toContain(says(S.none_falls, "1 µm", "10.2 nN", "1.01 N"));
  });

  it("hangs without glue once the faces are a nanometre apart", async () => {
    renderWithProviders(<SupergluePage />);
    await lies();
    press(X.play.close);
    await hangs();
    expect(status()).toContain(says(S.none_holds, "1 nm", "339 N", "1.01 N"));
    expect(screen.getByRole("button", { name: X.play.close })).toBeDisabled();
  });

  it("hangs from a film of water in the gap it fell from", async () => {
    renderWithProviders(<SupergluePage />);
    await lies();
    pick(X.fillers.water);
    expect(status()).toContain(says(S.water_holds, "1 µm", "10.1 N", "1.01 N"));
  });

  it("sticks with superglue", async () => {
    renderWithProviders(<SupergluePage />);
    await lies();
    pick(X.fillers.glue);
    expect(status()).toContain(says(S.glue_holds, "1 µm", "1,200 N", "1.01 N"));
  });

  it("sets up the glue's check, whose cube still hangs", async () => {
    renderWithProviders(<SupergluePage />);
    await lies();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(5);
    act(() => fireEvent.click(cases[4]));
    expect(status()).toContain(says(S.glue_holds, "50 µm", "1,200 N", "1,170 N"));
  });

  it("shows only the hanging cube in the preview", async () => {
    renderWithProviders(<SupergluePreview paused />);
    await hangs();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
