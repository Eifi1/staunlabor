/**
 * The page of the sound that takes aim against a mocked engine whose defaults are
 * the real engine's (`src/test/experiments.ts`): the waves, the curve and the
 * arrows, every equation explained; the aim at the seat and back; a tap that moves
 * the seat; a high tone's second beam and a low one's none; a delay that aims
 * nowhere; the check cases' "Set it up"; no sound in the test's browser; and the
 * preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SCENE } from "./soundbeam-paint";
import { SoundbeamPage, SoundbeamPreview } from "./soundbeam-page";
import { useTried } from "./tried";

const M = E.soundbeam;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const waves = () => screen.findByRole("img", { name: M.view_waves });
const press = (element: HTMLElement) => act(() => fireEvent.click(element));
/** Types a tone into its number box: the track is logarithmic, its own scale the kit's. */
const playTone = (hz: string) => {
  const box = screen.getByRole("textbox", { name: `${M.play.tone} (Hz)` });
  act(() => fireEvent.change(box, { target: { value: hz } }));
  act(() => fireEvent.blur(box));
};
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the sound that takes aim", () => {
  it("draws the waves, the curve and the arrows, every equation explained, and starts straight ahead", async () => {
    renderWithProviders(<SoundbeamPage />);
    expect(await waves()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_directions })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_arrows })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.ahead, fill(S.seat_less, { db: "40" }));
  });

  it("aims at the seat, and lets all start at once again", async () => {
    renderWithProviders(<SoundbeamPage />);
    await waves();
    press(button(M.play.take_aim));
    await says(fill(S.right, { deg: "30" }), S.seat_full);
    expect(sliderText(M.play.delay)).toContain("248");
    press(button(M.play.together));
    await says(S.ahead, fill(S.seat_less, { db: "40" }));
  });

  it("moves the seat where the picture is tapped", async () => {
    renderWithProviders(<SoundbeamPage />);
    const picture = await waves();
    const box = { left: 0, top: 0, width: SCENE.width, height: SCENE.height } as DOMRect;
    vi.spyOn(picture, "getBoundingClientRect").mockReturnValue(box);
    act(() => fireEvent.click(picture, { clientX: SCENE.x - 200, clientY: SCENE.y - 200 }));
    expect(sliderText(M.play.seat)).toContain("45");
    press(button(M.play.take_aim));
    await says(fill(S.left, { deg: "45" }), S.seat_full);
  });

  it("finds two beams at a high tone, no silence at a low one, and none in step where the delay is too long", async () => {
    renderWithProviders(<SoundbeamPage />);
    await waves();
    press(button(M.play.take_aim));
    playTone("2000");
    await says(fill(S.many, { n: "2" }), S.seat_full);
    playTone("200");
    await says(fill(S.right, { deg: "30" }), S.wide, S.seat_full);
    playTone("500");
    setSlider(M.play.delay, "600");
    await waitFor(() => expect(status().some((line) => line?.startsWith(S.none))).toBe(true));
  });

  it("sets up the radar's row and the first silent direction, and has no sound where the browser has none", async () => {
    renderWithProviders(<SoundbeamPage />);
    await waves();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[0]);
    await says(fill(S.many, { n: "3" }), S.seat_full);
    expect(sliderText(M.play.tone)).toMatch(/3,?430/);
    press(buttons[3]);
    await says(S.ahead, S.seat_still);
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the waves alone, no controls", async () => {
    renderWithProviders(<SoundbeamPreview paused />);
    expect(await waves()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
