/**
 * The page of the voice played faster against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained, the recording at double speed at the start; what the page says of each way, at ordinary
 * speed, by luck and with too little leeway; the sound off; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpeedyvoicePage, SpeedyvoicePreview } from "./speedyvoice-page";
import { useTried } from "./tried";

const M = E.speedyvoice;
const S = M.play.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(fill(line, values)),
  );
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drawing = () => screen.findByRole("img", { name: M.view_phrase });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the voice played faster", () => {
  it("draws the phrase, the seam and the trick, every equation explained, and starts an octave up", async () => {
    renderWithProviders(<SpeedyvoicePage />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_seam })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_luck })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.raised, { speed: "2", pitch: "120", heard: "240" });
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    expect(screen.queryByRole("slider", { name: M.play.piece })).not.toBeInTheDocument();
  });

  it("tears the voice with blind pieces, keeps it by luck, and keeps it where the pieces fit", async () => {
    renderWithProviders(<SpeedyvoicePage />);
    await drawing();
    pick(M.play.methods.blind);
    await says(S.torn, { pitch: "120", heard: "80" });
    setSlider(M.play.piece, 50);
    await says(S.luck, { periods: "3", heard: "120" });
    setSlider(M.play.piece, 80);
    await says(S.rough, { periods: "4.8", heard: "120", seam: "81" });
    setSlider(M.play.piece, 25);
    pick(M.play.methods.matched);
    await says(S.kept, { time: "0.63", before: "1.25", heard: "120" });
    setSlider(M.play.tolerance, 1);
    await says(S.short, { enough: "4.2", seam: "21" });
  });

  it("gives the recording back at ordinary speed and lowers it below", async () => {
    renderWithProviders(<SpeedyvoicePage />);
    await drawing();
    setSlider(M.play.speed, 1);
    await says(S.same, { pitch: "120" });
    setSlider(M.play.speed, 0.5);
    await says(S.lowered, { speed: "0.5", pitch: "120", heard: "60" });
  });

  it("sets up the blind seams and the deep voice", async () => {
    renderWithProviders(<SpeedyvoicePage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(S.torn, { pitch: "120", heard: "80" });
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(M.play.pitch)).toMatch(/^90\b/));
    expect(sliderText(M.play.tolerance)).toMatch(/^6\.0\b/);
  });

  it("previews the phrase, no controls", async () => {
    renderWithProviders(<SpeedyvoicePreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
