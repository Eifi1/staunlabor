/**
 * The limescale's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the hill and the trick's chart, every equation
 * explained; the stone in a litre and what the cave and the kettle take of it;
 * no soil, no stalagmite; a cave as rich as the soil; the check cases' "Set it
 * up"; the preview.
 *
 * The drop's eight seconds are not waited for: the numbers stand without it.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LimescalePage, LimescalePreview } from "./limescale-page";

const T = E.limescale;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").find((element) => /°fH/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const START = { rock: "273", fh: "27", kind: T.play.classes[3], cave: "180", kettle: "251" };

beforeEach(() => mockExperiments());

describe("scale in the kettle, stone in the cave", () => {
  it("draws the hill and the trick, every equation explained, and says what the soil's water carries", async () => {
    renderWithProviders(<LimescalePage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    await says(S.both, START);
    for (const line of [T.model.cube_numbers, T.model.kettle, T.model.growth_numbers, T.sweet.numbers]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("grows no stalagmite without soil, and one again with it", async () => {
    renderWithProviders(<LimescalePage />);
    await scene();
    expect(screen.getByTestId("cones")).toBeInTheDocument();
    press(T.play.no_soil);
    await says(S.bare, { rock: "69", fh: "7", kind: T.play.classes[0], kettle: "47" });
    expect(screen.queryByTestId("cones")).not.toBeInTheDocument();
    expect(screen.queryByTestId("soil")).not.toBeInTheDocument();
    press(T.play.with_soil);
    await says(S.both, START);
  });

  it("leaves nothing in a cave whose air is as rich as the soil's", async () => {
    renderWithProviders(<LimescalePage />);
    await scene();
    setSlider(T.play.cave, "3");
    await says(S.no_cave, START);
    setSlider(T.play.kettle, "30");
    await says(S.no_cave, { ...START, kettle: "223" });
    setSlider(T.play.ground, "25");
    await says(S.no_cave, { rock: "212", fh: "21", kind: T.play.classes[2], kettle: "162" });
  });

  it("sets up the manual's water", async () => {
    renderWithProviders(<LimescalePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says(S.both, { rock: "165", fh: "16", kind: T.play.classes[2], cave: "92", kettle: "143" });
  });

  it("starts the bars anew with a new drop", async () => {
    renderWithProviders(<LimescalePage />);
    await scene();
    const width = () => Number(screen.getByTestId("in_rock").getAttribute("width"));
    expect(width()).toBeGreaterThan(80);
    press(PLAY.restart);
    await waitFor(() => expect(width()).toBeLessThan(20));
  });

  it("previews the hill, no controls", async () => {
    renderWithProviders(<LimescalePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
