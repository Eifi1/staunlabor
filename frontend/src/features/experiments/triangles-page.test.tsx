/**
 * The triangles' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the wall and the trick's map,
 * every equation explained; the start's thin triangle held flat, its shadow
 * 56.3 cm off; "Find the pose" covering, tilted 70.9° and then 84.1° the other
 * way; "Hold it flat"; the equilateral triangle's four poses; the lamp at
 * 0.5 m, where the thin one has none; a check case's "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TrianglesPage, TrianglesPreview } from "./triangles-page";
import { useTried } from "./tried";

const T = E.triangles;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const missed = (miss: string) => fill(T.play.status.misses, { miss });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("one shadow for every triangle", () => {
  it("draws the scene, the wall and the map, every equation explained, the thin triangle held flat", async () => {
    renderWithProviders(<TrianglesPage />);
    expect(await screen.findByRole("img", { name: T.view_scene })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_wall })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_map })).toBeInTheDocument();
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toContain(missed("56.3"));
    const cut = fill(T.play.cut.sides, { cut: "20.0 · 20.0 · 20.0", held: "15.0 · 60.0 · 60.0" });
    expect(screen.getByText(cut)).toBeInTheDocument();
    expect(screen.getByText(fill(T.play.poses.some, { n: "2" }))).toBeInTheDocument();
    expect(sliderText(T.play.tilt)).toMatch(/^0\.0\b/);
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("finds the thin triangle's two poses in turn, tilted 70.9° and 84.1° the other way, and holds it flat again", async () => {
    renderWithProviders(<TrianglesPage />);
    await screen.findByRole("img", { name: T.view_scene });
    press(T.play.find);
    await waitFor(() => expect(statuses()).toContain(T.play.status.covers));
    expect(screen.getByText(fill(T.play.poses.at, { k: "1", n: "2" }))).toBeInTheDocument();
    expect(sliderText(T.play.tilt)).toMatch(/^70\.9\b/);
    press(T.play.find);
    await waitFor(() => expect(screen.getByText(fill(T.play.poses.at, { k: "2", n: "2" }))).toBeInTheDocument());
    expect(sliderText(T.play.tilt)).toMatch(/^-84\.1\b|^−84\.1\b/);
    expect(statuses()).toContain(T.play.status.covers);
    press(T.play.flat);
    await waitFor(() => expect(statuses()).not.toContain(T.play.status.covers));
    expect(sliderText(T.play.tilt)).toMatch(/^0\.0\b/);
    expect(screen.getByText(fill(T.play.poses.some, { n: "2" }))).toBeInTheDocument();
  });

  it("gives the equilateral triangle four poses, the first flat on the wall", async () => {
    renderWithProviders(<TrianglesPage />);
    await screen.findByRole("img", { name: T.view_scene });
    pick(T.play.triangles.equilateral);
    await waitFor(() => expect(screen.getByText(fill(T.play.poses.some, { n: "4" }))).toBeInTheDocument());
    press(T.play.find);
    await waitFor(() => expect(statuses()).toContain(T.play.status.covers));
    expect(screen.getByText(fill(T.play.poses.at, { k: "1", n: "4" }))).toBeInTheDocument();
    expect(sliderText(T.play.distance)).toMatch(/^2\.000\b/);
  });

  it("finds no pose for the thin triangle with the lamp half a metre from the wall", async () => {
    renderWithProviders(<TrianglesPage />);
    await screen.findByRole("img", { name: T.view_scene });
    act(() => setSlider(T.play.lamp, "0.5"));
    await waitFor(() => expect(screen.getByText(T.play.poses.none)).toBeInTheDocument());
    press(T.play.find);
    expect(statuses()).not.toContain(T.play.status.covers);
  });

  it("sets up the check cases: the thin triangle's tip by the lamp, and the start", async () => {
    renderWithProviders(<TrianglesPage />);
    await screen.findByRole("img", { name: T.view_scene });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByText(fill(T.play.poses.at, { k: "2", n: "2" }))).toBeInTheDocument());
    expect(statuses()).toContain(T.play.status.covers);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()).toContain(missed("56.3")));
  });

  it("previews the scene with the triangle tipping into its pose, no controls", async () => {
    renderWithProviders(<TrianglesPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_scene })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
