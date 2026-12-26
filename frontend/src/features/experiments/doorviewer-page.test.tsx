/**
 * The spy hole's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the views, the chart and every equation explained; the visitor beside the door in the picture and, from a step
 * back or through the bare hole, not; the other side of the door; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DoorviewerPage, DoorviewerPreview } from "./doorviewer-page";
import { useTried } from "./tried";

const T = E.doorviewer;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the sliders: the kit's tiles have empty status regions of their own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => text.length > 40);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const view = () => screen.findByRole("img", { name: T.view_eye_inside });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the spy hole in the door", () => {
  it("draws both views and the chart, every equation explained, the visitor beside the door in the picture", async () => {
    renderWithProviders(<DoorviewerPage />);
    const drawing = await view();
    expect(screen.getByRole("img", { name: T.view_rays })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.seen, { field: "173", angle: "63.4" }));
    // The hallway twice, as large as the eye sees it and enlarged, each with the visitor; no point lost.
    const visitors = [...drawing.querySelectorAll("[data-visitor]")];
    expect(visitors).toHaveLength(2);
    expect(drawing.innerHTML).not.toContain("NaN");
  });

  it("draws the visitor to the right, and nearer the middle when he steps before the door", async () => {
    renderWithProviders(<DoorviewerPage />);
    const drawing = await view();
    const mostLeft = () => {
      const d = drawing.querySelector("[data-visitor]")?.getAttribute("d") ?? "";
      return Math.min(...[...d.matchAll(/(-?[\d.]+),/g)].map((m) => Number(m[1])));
    };
    expect(mostLeft()).toBeGreaterThan(20);
    setSlider(T.play.aside, "0");
    await waitFor(() => expect(status()).toBe(fill(S.seen, { field: "173", angle: "0.0" })));
    expect(mostLeft()).toBeLessThan(0);
  });

  it("loses the visitor from a step back and finds him again at the glass", async () => {
    renderWithProviders(<DoorviewerPage />);
    await view();
    press(T.play.back);
    await waitFor(() => expect(status()).toBe(fill(S.missed, { field: "24", half: "12.1", angle: "63.4" })));
    press(T.play.close);
    await waitFor(() => expect(status()).toBe(fill(S.seen, { field: "173", angle: "63.4" })));
  });

  it("shows no visitor beside the door through the bare hole", async () => {
    renderWithProviders(<DoorviewerPage />);
    await view();
    choose(T.play.hole);
    await waitFor(() => expect(status()).toBe(fill(S.missed, { field: "14", half: "6.8", angle: "63.4" })));
  });

  it("shows a blurred patch of the room from the outside, a larger one through the hole", async () => {
    renderWithProviders(<DoorviewerPage />);
    await view();
    choose(T.play.outside);
    await waitFor(() => expect(status()).toBe(fill(S.out_lens, { patch: "13" })));
    expect(screen.getByRole("img", { name: T.view_eye_outside })).toBeInTheDocument();
    choose(T.play.hole);
    await waitFor(() => expect(status()).toBe(fill(S.out_hole, { patch: "102" })));
    press(T.play.again);
    await waitFor(() => expect(status()).toBe(fill(S.seen, { field: "173", angle: "63.4" })));
  });

  it("sets up the slim viewer and the bare hole", async () => {
    renderWithProviders(<DoorviewerPage />);
    await view();
    setSlider(T.play.eye, "40");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(S.seen, { field: "175", angle: "63.4" })));
    expect(sliderText(T.play.eye)).toMatch(/^15\b/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain("6.8"));
  });

  it("previews the hallway, no controls", async () => {
    renderWithProviders(<DoorviewerPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
