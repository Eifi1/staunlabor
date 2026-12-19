/**
 * The cube-through-the-cube page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the side view, the view along the
 * tunnel and the trick's map, every equation explained; the start straight at a
 * face, where the copy sticks out until "Best turn" fits it exactly with no rim;
 * Wallis's and Nieuwland's tunnels; the dodecahedron's known way; a check case's
 * "Set it up", the tetrahedron shifted; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RupertPage, RupertPreview } from "./rupert-page";
import { useTried } from "./tried";

const T = E.rupert;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const through = (rim: string, scale: string) => fill(S.through, { rim, scale });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the cube through the cube", () => {
  it("draws the passage, the shadows and the map, every equation explained, the copy sticking out at the start", async () => {
    renderWithProviders(<RupertPage />);
    expect(await screen.findByRole("img", { name: T.view_passage })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_shadow })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_map })).toBeInTheDocument();
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    // Turned back by 45° it fits exactly, which is no passage: no "would pass" either.
    expect(statuses()).toContain(fill(S.blocked, { rim: "20.7" }));
    expect(sliderText(T.play.theta_deg)).toMatch(/^45\.0\b/);
    expect(sliderText(T.play.phi_deg)).toMatch(/^0\.0\b/);
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.play.wallis })).toBeInTheDocument();
  });

  it("fits the copy exactly with the best turn, then lets Wallis's and Nieuwland's cubes through", async () => {
    renderWithProviders(<RupertPage />);
    await screen.findByRole("img", { name: T.view_passage });
    press(T.play.best_turn);
    await waitFor(() => expect(statuses()).toContain(S.exact));
    expect(sliderText(T.play.turn_deg)).toMatch(/^45\.0\b/);
    press(T.play.wallis);
    await waitFor(() => expect(statuses()).toContain(through("2.4", "1.0353")));
    expect(sliderText(T.play.phi_deg)).toMatch(/^54\.7\b/);
    press(T.play.nieuwland);
    await waitFor(() => expect(statuses()).toContain(through("3.8", "1.0607")));
    expect(sliderText(T.play.phi_deg)).toMatch(/^70\.5\b/);
  });

  it("sends the dodecahedron's copy along its known way", async () => {
    renderWithProviders(<RupertPage />);
    await screen.findByRole("img", { name: T.view_passage });
    pick(T.play.solids.dodecahedron);
    await waitFor(() => expect(screen.getByRole("button", { name: T.play.known })).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: T.play.wallis })).not.toBeInTheDocument();
    press(T.play.known);
    await waitFor(() => expect(statuses()).toContain(through("1.4", "1.0108")));
  });

  it("sets up the check cases: the tetrahedron shifted as published, and Wallis's square", async () => {
    renderWithProviders(<RupertPage />);
    await screen.findByRole("img", { name: T.view_passage });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()).toContain(`${through("0.4", "1.0145")} ${S.shifted}`));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()).toContain(through("2.4", "1.0353")));
  });

  it("previews Nieuwland's cube sliding through, no controls", async () => {
    renderWithProviders(<RupertPreview paused />);
    expect(await screen.findByRole("img", { name: T.view_passage })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
