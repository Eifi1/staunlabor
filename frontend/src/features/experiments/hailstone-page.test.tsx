/**
 * The hailstone's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the
 * stone twice as wide, both alike, and the narrower one; the fall started again; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HailstonePage, HailstonePreview } from "./hailstone-page";
import { useTried } from "./tried";

const X = E.hailstone;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
/** The status line with its values, in the order big, small, wide, mass, speed, energy. */
const differs = (...values: string[]) =>
  ["big", "small", "wide", "mass", "speed", "energy"].reduce(
    (line, key, k) => line.replace(`{{${key}}}`, values[k]),
    X.play.status.differs,
  );
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(text));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the hailstone and the dent", () => {
  it("opens with both stones landed, the charts there and every equation explained", async () => {
    renderWithProviders(<HailstonePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_chart, X.view_eight]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(differs("6.0 cm", "3.0 cm", "2", "8", "1.41", "16"));
    expect(screen.getByTestId("stone-landed")).toBeInTheDocument();
    expect(screen.getByTestId("other-landed")).toBeInTheDocument();
  });

  it("doubles the width, and compares the wider stone with the narrower, whichever is the reader's", async () => {
    renderWithProviders(<HailstonePage />);
    await scene();
    expect(screen.getByRole("button", { name: X.play.double })).toBeDisabled();
    act(() => void setSlider(X.play.other, 2));
    says(differs("6.0 cm", "2.0 cm", "3", "27", "1.73", "81"));
    press(X.play.double);
    says(differs("4.0 cm", "2.0 cm", "2", "8", "1.41", "16"));
    act(() => void setSlider(X.play.stone, 1));
    says(differs("2.0 cm", "1.0 cm", "2", "8", "1.41", "16"));
  });

  it("says that two stones alike bring the same", async () => {
    renderWithProviders(<HailstonePage />);
    await scene();
    act(() => void setSlider(X.play.other, 6));
    says(X.play.status.same);
    // Twelve centimetres would be off the slider.
    expect(screen.getByRole("button", { name: X.play.double })).toBeDisabled();
  });

  it("lets both fall again, and another size ends the film", async () => {
    renderWithProviders(<HailstonePage />);
    await scene();
    press(PLAY.start);
    expect(screen.getByTestId("stone-falling")).toBeInTheDocument();
    expect(screen.getByTestId("other-falling")).toBeInTheDocument();
    act(() => void setSlider(X.play.stone, 5));
    expect(screen.getByTestId("stone-landed")).toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HailstonePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(differs("4.0 cm", "2.0 cm", "2", "8", "1.41", "16"));
    act(() => fireEvent.click(buttons[3]));
    says(differs("5.0 cm", "2.5 cm", "2", "8", "1.41", "16"));
  });

  it("previews the landed stones with their dents, no controls", async () => {
    renderWithProviders(<HailstonePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("stone-landed")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
