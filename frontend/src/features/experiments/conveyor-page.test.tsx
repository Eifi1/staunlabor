/**
 * The page of the suitcase on the belt against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the half on one belt whatever the friction, less on several; the moments of the way; the film; the check cases' "Set
 * it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConveyorPage, ConveyorPreview } from "./conveyor-page";
import { useTried } from "./tried";

const C = E.conveyor;
const S = C.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
/** What stands in the page's own status line; the kit's tiles have empty ones of their own. */
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: C.view_scene });
const HALF = fill(S.half, { motor: "80.0", heat: "40.0" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the suitcase on the belt", () => {
  it("opens with the suitcase at full speed, half of the work heat, the drawings there and every equation explained", async () => {
    renderWithProviders(<ConveyorPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [C.view_speeds, C.view_belts]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("belt")).toHaveLength(1);
    await says(HALF);
  });

  it("loses the same half on a slippery and on a rough belt", async () => {
    renderWithProviders(<ConveyorPage />);
    await scene();
    for (const friction of ["0.1", "0.7"]) {
      setSlider(C.play.friction, friction);
      await says(HALF);
    }
  });

  it("loses less on belts in steps", async () => {
    renderWithProviders(<ConveyorPage />);
    await scene();
    setSlider(C.play.belts, "5");
    expect(screen.getAllByTestId("belt")).toHaveLength(5);
    await says(fill(S.less, { motor: "48.0", heat: "8.0", share: "16.7" }));
  });

  it("shows the moment the reader picks: sliding, and riding between two belts", async () => {
    renderWithProviders(<ConveyorPage />);
    await scene();
    setSlider(C.play.at, "0");
    await says(fill(S.slides, { speed: "0.00", runs: "2.00" }));
    setSlider(C.play.belts, "2");
    setSlider(C.play.at, "0");
    await says(fill(S.slides_on, { belt: "1", belts: "2", speed: "0.00", runs: "1.00" }));
    // 0.34 s of sliding on the first belt, then the ride.
    setSlider(C.play.at, "0.5");
    await says(fill(S.rides, { belt: "1", belts: "2", runs: "1.00" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<ConveyorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("slider", { name: C.play.mass })).toHaveValue("300");
    await says(fill(S.half, { motor: "432", heat: "216" }));
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("slider", { name: C.play.belts })).toHaveValue("4");
    await says(fill(S.less, { motor: "50.0", heat: "10.0", share: "20.0" }));
  });

  it("previews the suitcase, no controls", async () => {
    renderWithProviders(<ConveyorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("case")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
