/**
 * The bird that stands still, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * scene and the chart, every equation explained; the three verdicts, in the line and in the drawing; twice as long until it no
 * longer fits; a typed mass; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HummingbirdPage, HummingbirdPreview } from "./hummingbird-page";

const M = E.hummingbird;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(plain(line)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const drawn = async () => plain((await scene()).textContent);
const work = (value: string) => plain(M.scene.work).replace("{{work}}", value);

beforeEach(() => {
  mockExperiments();
});

describe("the bird that stands still", () => {
  it("draws the hovering hummingbird and the chart, every equation explained", async () => {
    renderWithProviders(<HummingbirdPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    await says(S.easy);
    expect(await drawn()).toContain(work("3.6"));
    expect(await drawn()).toContain(M.scene.easy);
  });

  it("keeps the swan down, and puts the goose on the edge", async () => {
    renderWithProviders(<HummingbirdPage />);
    await scene();
    press(M.birds.swan);
    await says(S.never);
    expect(await drawn()).toContain(work("57.6"));
    expect(await drawn()).toContain(M.scene.never);
    expect(screen.getByText(plain(M.play.nectar_note))).toBeInTheDocument();
    press(M.birds.goose);
    await says(S.edge);
    expect(await drawn()).toContain(M.scene.edge);
  });

  it("doubles the work with the length, until the bird no longer fits the sliders", async () => {
    renderWithProviders(<HummingbirdPage />);
    await scene();
    press(M.play.longer);
    expect(await drawn()).toContain(work("7.2"));
    press(M.play.longer);
    press(M.play.longer);
    await says(S.edge);
    press(M.play.longer);
    await says(S.never);
    expect(screen.getByRole("button", { name: M.play.longer })).toBeDisabled();
    press(M.play.shorter);
    await says(S.edge);
  });

  it("asks hardly more of a heavier bird on the same wings", async () => {
    renderWithProviders(<HummingbirdPage />);
    await scene();
    // The mass's track is logarithmic, so that its own positions are no masses: the field takes the grams.
    const field = screen.getByRole("textbox", { name: `${M.play.mass} (g)` });
    act(() => fireEvent.change(field, { target: { value: "10.06" } }));
    act(() => fireEvent.blur(field));
    await waitFor(async () => expect(await drawn()).toContain(work("3.9")));
    await says(S.easy);
  });

  it("sets up a case", async () => {
    renderWithProviders(<HummingbirdPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says(S.never);
  });

  it("previews the hovering bird, no controls", async () => {
    renderWithProviders(<HummingbirdPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
