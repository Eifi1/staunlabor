/**
 * The wind-drawn tower's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every
 * equation explained; straight legs that leave the diagonals two thirds; the wind's own curve, which leaves them
 * nothing at any height; that curve without its missing part and in the growing wind; the real tower; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TowershapePage, TowershapePreview } from "./towershape-page";
import { useTried } from "./tried";

const T = E.towershape;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const tower = () => screen.findByRole("img", { name: T.view_tower });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the tower the wind has drawn", () => {
  it("draws the tower, its whole height and the trick, every equation explained, straight legs at first", async () => {
    renderWithProviders(<TowershapePage />);
    expect(await tower()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_profile })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.less, { level: "60", share: "33", rest: "67" }));
    expect(screen.getByTestId("resultant")).toHaveTextContent(fill(T.scene.wind, { force: "29.4" }));
    expect(screen.getByTestId("meeting")).toBeInTheDocument();
  });

  it("frees the diagonals at every height with the wind's own curve", async () => {
    renderWithProviders(<TowershapePage />);
    await tower();
    press(T.play.drawn);
    await says(fill(S.free, { level: "60" }));
    expect(sliderText(T.play.bow)).toMatch(/^2\.37/);
    setSlider(T.play.level, "200");
    await says(fill(S.free, { level: "200" }));
    press(T.play.straight);
    await says(fill(S.less, { level: "200", share: "29", rest: "71" }));
  });

  it("carries less without the missing part above the top, and too much in the growing wind", async () => {
    renderWithProviders(<TowershapePage />);
    await tower();
    press(T.play.drawn);
    pick(T.play.tip_off);
    await says(fill(S.less, { level: "60", share: "65", rest: "35" }));
    pick(T.play.tip_on);
    pick(T.play.wind_growing);
    await says(fill(S.more, { level: "60", share: "115", rest: "15" }));
  });

  it("shows the real tower, upright at its top, without the own one's sliders", async () => {
    renderWithProviders(<TowershapePage />);
    await tower();
    pick(T.play.shape_eiffel);
    await says(fill(S.less, { level: "60", share: "85", rest: "15" }));
    expect(screen.queryByRole("slider", { name: T.play.bow })).not.toBeInTheDocument();
    setSlider(T.play.level, "260");
    await says(fill(S.upright, { level: "260" }));
    expect(screen.getByText(T.play.never)).toBeInTheDocument();
    expect(screen.queryByTestId("meeting")).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TowershapePage />);
    await tower();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.free, { level: "100" }));
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.less, { level: "0", share: "69", rest: "31" }));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.less, { level: "0", share: "33", rest: "67" }));
  });

  it("previews the bending legs, no controls", async () => {
    renderWithProviders(<TowershapePreview paused />);
    expect(await tower()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
