/**
 * The camera's page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the picture, the light, the chart and the trick's
 * drawing, every equation explained; the hole made smaller until the light spreads;
 * the three buttons; the glass out; the phone; the picture kept at one time and so
 * dark; two check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CameraPage, CameraPreview } from "./camera-page";
import { useTried } from "./tried";

const C = E.camera;
const S = C.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent ?? "");
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const picture = () => screen.findByRole("img", { name: C.view_picture });
const START = `${fill(S.between, { near: "1.97", far: "2.03" })} ${fill(S.back_blurred, { mm: "1.1", times: "38" })}`;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the camera", () => {
  it("draws the picture, the light, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<CameraPage />);
    await picture();
    for (const name of [C.view_light, C.view_chart, C.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(START);
    expect(screen.getByText(C.sweet.trick)).toBeInTheDocument();
  });

  it("keeps more sharp through a smaller hole, until the light spreads behind it", async () => {
    renderWithProviders(<CameraPage />);
    await picture();
    setSlider(C.play.stop, 6);
    await says(
      `${fill(S.between, { near: "1.88", far: "2.14" })} ${fill(S.back_blurred, { mm: "0.28", times: "9.4" })}`,
    );
    setSlider(C.play.stop, 9);
    await says(fill(S.spread, { mm: "0.032", sharp: "0.030" }));
  });

  it("sets the portrait, everything sharp and the pinhole", async () => {
    renderWithProviders(<CameraPage />);
    await picture();
    press(C.play.all_sharp);
    await says(`${fill(S.from, { near: "0.84" })} ${S.back_sharp}`);
    // A little nearer the one behind is within the range by rays, her whole spot over the limit.
    // The track is logarithmic from 0.7 to 30 m: its input holds the way along it.
    setSlider(C.play.focus, Math.log(1.5 / 0.7) / Math.log(30 / 0.7));
    await says(`${fill(S.between, { near: "0.79", far: "15" })} ${fill(S.back_spread, { mm: "0.032" })}`);
    press(C.play.pinhole);
    await says(fill(S.open_best, { mm: "0.37" }));
    press(C.play.portrait);
    await waitFor(() => expect(sliderText(C.play.stop)).toMatch(/^1\b/));
    expect(sliderText(C.play.focal)).toMatch(/^85\b/);
  });

  it("draws the hole at every point without the lens, and says when the hole is too small", async () => {
    renderWithProviders(<CameraPage />);
    await picture();
    pick(C.play.glass_out);
    await says(fill(S.open_wide, { mm: "43" }));
    expect(screen.getByText(C.light.caption_open)).toBeInTheDocument();
    setSlider(C.play.stop, 16);
    setSlider(C.play.focal, 28);
    await waitFor(() => expect(status().join(" ")).toContain(S.open_small.split("{{mm}}")[0]));
  });

  it("gives the phone the large camera's f/12", async () => {
    renderWithProviders(<CameraPage />);
    await picture();
    expect(screen.queryByText(C.play.equal_tile)).not.toBeInTheDocument();
    pick(C.play.phone);
    await waitFor(() => expect(screen.getByText(C.play.equal_tile)).toBeInTheDocument());
    expect(status().join(" ")).toContain(fill(S.between, { near: "1.82", far: "2.22" }));
  });

  it("darkens the picture when the time stays the same", async () => {
    renderWithProviders(<CameraPage />);
    const drawing = await picture();
    const dark = () => drawing.querySelector('rect[fill="#000000"]');
    expect(dark()).toBeNull();
    pick(C.play.timing_same);
    await waitFor(() => expect(dark()).not.toBeNull());
  });

  it("sets up the lens maker's table and the pinhole", async () => {
    renderWithProviders(<CameraPage />);
    await picture();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status().join(" ")).toContain(fill(S.between, { near: "7.85", far: "14" })));
    act(() => fireEvent.click(buttons[4]));
    await says(fill(S.open_best, { mm: "0.37" }));
  });

  it("previews the picture, no controls", async () => {
    renderWithProviders(<CameraPreview paused />);
    expect(await picture()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
