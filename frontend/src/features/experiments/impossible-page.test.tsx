/**
 * The page of the triangle that cannot be against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the two views and the trick, every equation
 * explained; closed at the start, open a few degrees off, and closed again by the button; in
 * line from right behind; the near end thicker from near by; a drag; the check cases'
 * "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ImpossiblePage, ImpossiblePreview } from "./impossible-page";
import { useTried } from "./tried";

const M = E.impossible;
const S = M.play.status;
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(statuses()).toContain(text));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const eye = () => screen.findByRole("img", { name: M.view_eye });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the triangle that cannot be", () => {
  it("draws both views, every equation explained, closed at the start", async () => {
    renderWithProviders(<ImpossiblePage />);
    expect(await eye()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_aside })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.closed);
    expect(screen.getByRole("button", { name: M.play.spot })).toBeDisabled();
  });

  it("comes apart a few degrees off, and closes again from the spot", async () => {
    renderWithProviders(<ImpossiblePage />);
    await eye();
    setSlider(M.play.turn_deg, "2");
    await says(S.almost.replace("{{gap}}", "6.0"));
    setSlider(M.play.turn_deg, "10");
    await says(S.open.replace("{{gap}}", "30"));
    press(M.play.spot);
    await says(S.closed);
  });

  it("lines up from right behind, and shows the near end thicker from four metres", async () => {
    renderWithProviders(<ImpossiblePage />);
    await eye();
    setSlider(M.play.turn_deg, "180");
    await says(S.behind);
    setSlider(M.play.turn_deg, "0");
    setSlider(M.play.distance_m, "4");
    await says(`${S.closed} ${S.thicker.replace("{{percent}}", "55")}`);
  });

  it("turns with the hand, a finger only sideways", async () => {
    renderWithProviders(<ImpossiblePage />);
    const view = await eye();
    act(() => {
      fireEvent.pointerDown(view, { clientX: 100, clientY: 100, pointerType: "touch" });
      fireEvent.pointerMove(view, { clientX: 60, clientY: 160, pointerType: "touch" });
      fireEvent.pointerUp(view);
    });
    await waitFor(() => expect(sliderText(M.play.turn_deg)).toMatch(/^20\.0\b/));
    expect(sliderText(M.play.tilt_deg)).toMatch(/^0\.0\b/);
  });

  it("sets up the check cases: from behind, and from four metres", async () => {
    renderWithProviders(<ImpossiblePage />);
    await eye();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.behind);
    act(() => fireEvent.click(buttons[4]));
    await says(S.open.replace("{{gap}}", "104"));
  });

  it("previews the closed triangle, no controls", async () => {
    renderWithProviders(<ImpossiblePreview paused />);
    expect(await eye()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
