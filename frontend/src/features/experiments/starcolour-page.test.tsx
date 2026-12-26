/**
 * Blue stars are the hot ones, the page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every
 * equation explained; Betelgeuse at the start, cool and yet bright; the Sun as the yardstick; a hot small star; stars set by hand,
 * one as hot as the Sun and one as bright; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StarcolourPage, StarcolourPreview } from "./starcolour-page";
import { useTried } from "./tried";

const M = E.starcolour;
const P = M.play;
const S = P.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (...lines: string[]) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(lines.map(plain).join(" ")),
  );
const star = (name: string, kelvin: string, word: string) => fill(S.star, { name, kelvin, word });
const pick = (name: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: P.star }), { target: { value: name } }));
/** Types a value into a slider's field: both tracks are logarithmic, so their own positions are no values. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => fireEvent.change(field, { target: { value } }));
  act(() => fireEvent.blur(field));
};
const drawn = () => screen.findByRole("img", { name: M.view_star });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("blue stars are the hot ones", () => {
  it("draws the star, the map and the trick, every equation explained, and starts with a cool bright star", async () => {
    renderWithProviders(<StarcolourPage />);
    expect(await drawn()).toBeInTheDocument();
    for (const name of [M.view_map, M.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(star(M.stars.betelgeuse, "3,779", M.words.red), S.cooler, fill(S.large, { times: "75,300" }));
    expect(screen.getByTestId("disc")).toHaveAttribute("data-word", "red");
  });

  it("takes the Sun as the yardstick, and shows a hot star that is faint", async () => {
    renderWithProviders(<StarcolourPage />);
    await drawn();
    pick("sun");
    await says(star(M.stars.sun, "5,772", M.words.yellowish), S.sun);
    pick("sirius_b");
    await says(star(M.stars.sirius_b, "25,369", M.words.deep), S.hotter, fill(S.small, { times: "0.0245" }));
    pick("proxima");
    await says(star(M.stars.proxima, "2,833", M.words.red), S.cooler, fill(S.plain, { times: "0.00152" }));
  });

  it("compares a star of one's own with the Sun: as hot, and as bright", async () => {
    renderWithProviders(<StarcolourPage />);
    await drawn();
    pick("sun");
    type(P.radius, "R☉", "2");
    await says(star(M.stars.own, "5,772", M.words.yellowish), S.same, fill(S.plain, { times: "4" }));
    expect(screen.getByRole("combobox", { name: P.star })).toHaveValue("own");
    type(P.temperature, "K", "11544");
    type(P.radius, "R☉", "0.25");
    await says(star(M.stars.own, "11,544", M.words.deep), S.hotter, S.alike);
  });

  it("puts a real star's measured index under the formula's, and none under a star of one's own", async () => {
    renderWithProviders(<StarcolourPage />);
    await drawn();
    pick("proxima");
    expect(screen.getByText(fill(P.index_measured, { index: "1.82" }))).toBeInTheDocument();
    type(P.radius, "R☉", "2");
    expect(screen.queryByText(fill(P.index_measured, { index: "1.82" }))).not.toBeInTheDocument();
  });

  it("sets up Sirius from its check case", async () => {
    renderWithProviders(<StarcolourPage />);
    await drawn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(star(M.stars.sirius, "9,845", M.words.bluish), S.hotter, fill(S.plain, { times: "24.9" }));
  });

  it("previews the star, no controls", async () => {
    renderWithProviders(<StarcolourPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
