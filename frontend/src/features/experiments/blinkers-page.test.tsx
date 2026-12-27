/**
 * The page of two indicators in step against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; in step at the start, by turns half-way, together at the next meeting; two that are equally fast; the caliper; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BlinkersPage, BlinkersPreview } from "./blinkers-page";
import { useTried } from "./tried";

const B = E.blinkers;
const S = B.play.status;
const every = (seconds: string) => S.every.replace("{{seconds}}", seconds);
const says = (...parts: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(parts.join(" ")));
const scene = () => screen.findByRole("img", { name: B.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lamps = () => [screen.queryAllByTestId("lit").length, screen.queryAllByTestId("dark").length];

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("two indicators in step", () => {
  it("opens in step and at rest, the drawings there and every equation explained", async () => {
    renderWithProviders(<BlinkersPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [B.view_chart, B.view_caliper]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(9);
    expect(lamps()).toEqual([2, 0]);
    // 0, 7.2 and 14.4 s.
    expect(screen.getAllByTestId("meeting")).toHaveLength(3);
    await says(S.together, every("7.2"));
  });

  it("drifts apart, takes turns, and meets again", async () => {
    renderWithProviders(<BlinkersPage />);
    await scene();
    setSlider(B.play.at, "1.8");
    await says(S.parting, every("7.2"));
    setSlider(B.play.at, "3.7");
    await says(S.opposite, every("7.2"));
    expect(lamps()).toEqual([1, 1]);
    setSlider(B.play.at, "5.4");
    await says(S.closing, every("7.2"));
    press(B.play.next);
    await says(S.together, every("7.2"));
    expect(lamps()).toEqual([2, 0]);
  });

  it("says that two equally fast ones stay as they are, and offers no meeting", async () => {
    renderWithProviders(<BlinkersPage />);
    await scene();
    setSlider(B.play.first, "0.8");
    await says(S.together, S.equal);
    setSlider(B.play.late, "0.2");
    await says(S.shifted, S.equal);
    expect(screen.getByRole("button", { name: B.play.next })).toBeDisabled();
    expect(screen.queryByTestId("meeting")).not.toBeInTheDocument();
    setSlider(B.play.late, "0.4");
    await says(S.opposite, S.equal);
  });

  it("reads the caliper where the marks meet", async () => {
    renderWithProviders(<BlinkersPage />);
    await scene();
    const reads = () => screen.getByLabelText(B.view_caliper).textContent?.replace(/\u00a0/g, " ");
    expect(reads()).toContain("2.3 mm");
    setSlider(B.caliper.length, "1.68");
    expect(reads()).toContain("1.7 mm");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<BlinkersPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await says(S.opposite, every("7.2"));
    act(() => fireEvent.click(buttons[3]));
    await says(S.together, every("1.0"));
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("slider", { name: B.play.late })).toHaveValue("0.16");
    await says(S.together, every("7.2"));
  });

  it("previews the two cars, no controls", async () => {
    renderWithProviders(<BlinkersPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(lamps()).toEqual([2, 0]);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
