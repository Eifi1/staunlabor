/**
 * The page on Venus as a crescent against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the
 * status line's shapes with a day that gives each; the three pictures of the world on one day; a check case by "Set it up"; run, pause and
 * restart; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VenusphasesPage, VenusphasesPreview } from "./venusphases-page";

const X = E.venusphases;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (...sentences: string[]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(sentences.join(" ")),
  );

beforeEach(() => {
  mockExperiments();
});

describe("Venus as a crescent", () => {
  it("draws the three views, every equation explained, and waits", async () => {
    renderWithProviders(<VenusphasesPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_worlds })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_area })).toBeInTheDocument();
    // Two in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    says(fill(S.evening, { days: "200" }), fill(S.gibbous, { lit: "92" }), S.world_around);
  });

  it("names every shape on a day that has it", async () => {
    renderWithProviders(<VenusphasesPage />);
    await scene();
    const day = (at: number) => act(() => setSlider(P.day, at));
    day(-292);
    says(S.farthest, S.full, S.world_around);
    day(-291);
    says(fill(S.evening, { days: "291" }), S.full, S.world_around);
    day(292);
    says(S.farthest, S.full, S.world_around);
    day(-71);
    says(fill(S.evening, { days: "71" }), fill(S.half, { lit: "50" }), S.world_around);
    day(-36);
    says(fill(S.evening, { days: "36" }), fill(S.crescent, { lit: "26" }), S.world_around);
    day(0);
    says(S.nearest, S.dark, S.world_around);
    day(36);
    says(fill(S.morning, { days: "36" }), fill(S.crescent, { lit: "26" }), S.world_around);
  });

  it("lights her otherwise in the old pictures of the world, on the same day", async () => {
    renderWithProviders(<VenusphasesPage />);
    await scene();
    act(() => setSlider(P.day, -71));
    const around = screen.getByTestId("lit").getAttribute("d");
    pick(X.worlds.below);
    says(fill(S.evening, { days: "71" }), fill(S.crescent, { lit: "30" }), S.world_below);
    expect(screen.getByTestId("lit").getAttribute("d")).not.toBe(around);
    pick(X.worlds.beyond);
    says(fill(S.evening, { days: "71" }), fill(S.gibbous, { lit: "97" }), S.world_beyond);
    for (const world of ["around", "below", "beyond"]) expect(screen.getByTestId(`lit-${world}`)).toBeInTheDocument();
  });

  it("sets up the old circle's check case", async () => {
    renderWithProviders(<VenusphasesPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    says(fill(S.evening, { days: "71" }), fill(S.crescent, { lit: "30" }), S.world_below);
  });

  it("runs, pauses, and stops for a hand on the controls", async () => {
    renderWithProviders(<VenusphasesPage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => fireEvent.focus(screen.getByRole("slider", { name: P.day })));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    act(() => setSlider(P.day, 100));
    expect(plain(sliderText(P.day))).toContain("100");
  });

  it("previews her round, no controls", async () => {
    renderWithProviders(<VenusphasesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
