/**
 * The page of the hand through the board against the engine's defaults (`src/test/experiments.ts`): the drawings, every
 * equation explained; the hand that is too slow and the one just fast enough; push alone and neither of the two; the film; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KaratePage, KaratePreview } from "./karate-page";
import { useTried } from "./tried";

const F = E.karate;
const S = F.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const says = (...parts: string[]) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(parts.join(" ")));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

const TOO_SLOW = [fill(S.holds, { peak: "4.03", limit: "4.90" }), fill(S.kept, { there: "1.66", need: "2.45" })];

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the hand through the board", () => {
  it("opens with a hand that is too slow, the drawings there and every equation explained", async () => {
    renderWithProviders(<KaratePage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_energy, F.view_border]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.queryByTestId("broken")).not.toBeInTheDocument();
    expect(screen.queryByTestId("push")).not.toBeInTheDocument();
    await says(...TOO_SLOW);
  });

  it("breaks the board with a hand just fast enough", async () => {
    renderWithProviders(<KaratePage />);
    await scene();
    press(F.play.enough);
    expect(screen.getByRole("slider", { name: F.play.speed })).toHaveValue("3.65");
    expect(screen.getByTestId("broken")).toBeInTheDocument();
    expect(screen.getByText(F.scene.broken)).toBeInTheDocument();
  });

  it("says what the arm does alone, and that nothing happens without either", async () => {
    renderWithProviders(<KaratePage />);
    await scene();
    setSlider(F.play.speed, "0");
    await says(S.still);
    setSlider(F.play.push, "490");
    await says(fill(S.holds, { peak: "4.80", limit: "4.90" }), fill(S.pushed, { there: "2.40", need: "2.45" }));
    expect(screen.getByTestId("push")).toBeInTheDocument();
    setSlider(F.play.push, "500");
    expect(screen.getByTestId("broken")).toBeInTheDocument();
  });

  it("shows the moment the reader picks, and a change goes back to the furthest bend", async () => {
    renderWithProviders(<KaratePage />);
    await scene();
    setSlider(F.play.at, "0");
    expect(screen.getByText(fill(F.scene.bent, { mm: "0.0" }).replace("\u00a0", " "))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.grains.along })));
    await says(fill(S.holds, { peak: "0.85", limit: "2.25" }), fill(S.kept, { there: "1.66", need: "11.72" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<KaratePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("slider", { name: F.play.speed })).toHaveValue("6.1");
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("slider", { name: F.play.push })).toHaveValue("500");
    expect(screen.getByTestId("broken")).toBeInTheDocument();
    act(() => fireEvent.click(buttons[0]));
    await says(...TOO_SLOW);
  });

  it("previews the blow, no controls", async () => {
    renderWithProviders(<KaratePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("hand")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
