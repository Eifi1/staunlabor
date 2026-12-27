/**
 * Bright on little power, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * three drawings, every equation explained; each button's lamp with its line, its lumens and its watts; a wire no metal stands; a
 * colour the eye hardly sees; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LumensPage, LumensPreview } from "./lumens-page";

const M = E.lumens;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the slider: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lampView = () => screen.findByRole("img", { name: M.view_lamp });
const drawn = async () => plain((await lampView()).textContent);

beforeEach(() => {
  mockExperiments();
});

describe("bright on little power", () => {
  it("draws the lamp, its spectrum and the best a glow can do, every equation explained", async () => {
    renderWithProviders(<LumensPage />);
    expect(await drawn()).toContain(fill(M.lamp.lumens, { lm: "1,236" }));
    expect(await drawn()).toContain(fill(M.lamp.infrared, { watts: "92.9" }));
    expect(screen.getByRole("img", { name: M.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.wire, { unseen: "93.0", seen: "7.0", watts: "64.7" });
  });

  it("puts in the halogen bulb, the diode and the best green", async () => {
    renderWithProviders(<LumensPage />);
    await lampView();
    press(M.play.halogen);
    await says(S.wire, { unseen: "90.2", seen: "9.8", watts: "43.8" });
    press(M.play.diode);
    await says(S.led, { light: "40.0", kept: "60.0", watts: "6.4" });
    expect(await drawn()).toContain(fill(M.lamp.lumens, { lm: "12,468" }));
    press(M.play.best);
    await says(S.line_best, { nm: "555", watts: "1.17" });
    expect(await drawn()).toContain(fill(M.lamp.lumens, { lm: "68,300" }));
    press(M.play.bulb);
    await says(S.wire, { unseen: "93.0", seen: "7.0", watts: "64.7" });
  });

  it("says when no wire would stay solid, and what a blue light is worth", async () => {
    renderWithProviders(<LumensPage />);
    await lampView();
    setSlider(M.play.temperature, "6600");
    await says(S.wire_melts, { unseen: "53.6", seen: "46.4", watts: "8.4" });
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.line })));
    setSlider(M.play.wavelength, "450");
    await says(S.line, { nm: "450", share: "3.8", watts: "30.8" });
  });

  it("lets a diode turn all of its power into light", async () => {
    renderWithProviders(<LumensPage />);
    await lampView();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.led })));
    setSlider(M.play.share, "100");
    await says(S.led, { light: "100.0", kept: "0.0", watts: "2.6" });
  });

  it("sets up a case", async () => {
    renderWithProviders(<LumensPage />);
    await lampView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(S.led, { light: "30.0", kept: "70.0", watts: "8.6" });
  });

  it("previews the bulb, no controls", async () => {
    renderWithProviders(<LumensPreview paused />);
    expect(await lampView()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
