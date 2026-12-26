/**
 * The page of the screw that is a ramp against the engine's defaults (`src/test/experiments.ts`): the scene and the trick's bars, every
 * equation explained; the finger-tight screw that holds, the head that holds alone, three threads that turn back on a head that rolls, a
 * joint that slides, the brink between; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ScrewthreadPage, ScrewthreadPreview } from "./screwthread-page";

const M = E.screwthread;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the screw: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(plain(fill(line, values))),
  );
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the screw is a ramp", () => {
  it("draws the screw, its ramp and the trick's bars, every equation explained, and holds finger-tight", async () => {
    renderWithProviders(<ScrewthreadPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_budget })).toBeInTheDocument();
    // Three in the model, two in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.holds, { newton: "294", kg: "30", nm: "0.254" });
    expect(screen.getByTestId("screw-holds")).toBeInTheDocument();
    expect(screen.getByTestId("load-rests")).toBeInTheDocument();
  });

  it("holds three threads by its head alone, and turns back once the head rolls", async () => {
    renderWithProviders(<ScrewthreadPage />);
    await scene();
    setSlider(M.play.starts, "3");
    await says(S.head, { ramp: "10.1", rough: "9.8", nm: "0.125" });
    expect(screen.getByTestId("screw-holds")).toBeInTheDocument();
    choose(M.play.head_rolls);
    await says(S.turns, { ramp: "10.1", rough: "9.8", nm: "0.005" });
    expect(screen.getByTestId("balls")).toBeInTheDocument();
    expect(screen.getByTestId("screw-back")).toBeInTheDocument();
    expect(screen.getByTestId("load-slid")).toBeInTheDocument();
  });

  it("turns back when the joint slides, and holds again when it lies still", async () => {
    renderWithProviders(<ScrewthreadPage />);
    await scene();
    choose(M.play.joint_slides);
    await says(S.slides, { newton: "294", nm: "0.047" });
    expect(screen.getByTestId("sliding")).toBeInTheDocument();
    expect(screen.getByTestId("screw-back")).toBeInTheDocument();
    choose(M.play.joint_still);
    await says(S.holds, { newton: "294", kg: "30", nm: "0.254" });
  });

  it("says when the screw is on the brink", async () => {
    renderWithProviders(<ScrewthreadPage />);
    await scene();
    choose("M12");
    setSlider(M.play.starts, "4");
    setSlider(M.play.friction, "0.08");
    await says(S.even, {});
    expect(screen.getByTestId("screw-holds")).toBeInTheDocument();
  });

  it("sets up a case over the reader's screw", async () => {
    renderWithProviders(<ScrewthreadPage />);
    await scene();
    choose("M12");
    choose(M.play.joint_slides);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.turns, { ramp: "3.4", rough: "0.0", nm: "0.350" });
  });

  it("previews three threads that turn back, no controls", async () => {
    renderWithProviders(<ScrewthreadPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("screw-back")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
