/**
 * The page "The voice between the speakers" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the voice in the middle at the start, moved by
 * loudness, by time and by the seat; both ways back, and where the balance no longer helps; the sound off until asked;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StereoPage, StereoPreview } from "./stereo-page";

const T = E.stereo;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line above the sliders: where the voice stands. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the voice between the speakers", () => {
  it("draws the room and the charts, every equation explained, the voice in the middle", async () => {
    renderWithProviders(<StereoPage />);
    await scene();
    for (const name of [T.view_seats, T.view_levels, T.view_trick]) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.middle);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("moves the voice to the louder and to the earlier loudspeaker", async () => {
    renderWithProviders(<StereoPage />);
    await scene();
    setSlider(T.play.level, 6);
    await says(fill(S.right, { p: "45" }));
    press(T.play.again);
    await says(S.middle);
    setSlider(T.play.lead, -0.5);
    await says(fill(S.left, { p: "65" }));
    setSlider(T.play.lead, -2);
    await says(fill(S.first_left, { ms: "2.00" }));
  });

  it("sends the voice to the nearer loudspeaker, and back by the balance near the middle", async () => {
    renderWithProviders(<StereoPage />);
    await scene();
    setSlider(T.play.seat, 10);
    await says(fill(S.right, { p: "40" }));
    press(T.play.balance);
    await says(S.middle);
    expect(sliderText(T.play.level)).toMatch(/5\.4/);
  });

  it("finds no balance farther out, only the time and the level together", async () => {
    renderWithProviders(<StereoPage />);
    await scene();
    setSlider(T.play.seat, 30);
    await says(S.at_right);
    expect(screen.getByRole("button", { name: T.play.balance })).toBeDisabled();
    expect(screen.getByText(T.play.balance_none)).toBeInTheDocument();
    setSlider(T.play.seat, 50);
    await says(fill(S.first_right, { ms: "1.44" }));
    press(T.play.even);
    await says(S.middle);
    expect(sliderText(T.play.lead)).toMatch(/1\.44/);
  });

  it("sets up the level and the time together, 70 per cent", async () => {
    renderWithProviders(<StereoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.right, { p: "70" }));
  });

  it("previews the room, no controls", async () => {
    renderWithProviders(<StereoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
