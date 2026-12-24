/**
 * The page of the voice in helium against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, half helium at the start; the
 * status in air, in the heavy gas and where the loudest harmonic stays; the pitch untouched; the sound
 * off; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeliumvoicePage, HeliumvoicePreview } from "./heliumvoice-page";
import { useTried } from "./tried";

const M = E.heliumvoice;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drawing = () => screen.findByRole("img", { name: M.view_tract });
const HALF = { pitch: "120", ratio: "1.37", n: "8", before: "6" };

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the voice in helium", () => {
  it("draws both mouths, the spectrum and the trick, every equation explained, and starts in half helium", async () => {
    renderWithProviders(<HeliumvoicePage />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.moved, HALF);
    expect(screen.getByText(M.at.danger)).toBeInTheDocument();
    expect(screen.getByText(fill(M.tract.air, { speed: "353" }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(M.tract.breath, { share: "50", gas: M.gases.helium, speed: "484" })),
    ).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("keeps the pitch while the space answers higher or lower, and says so in air", async () => {
    renderWithProviders(<HeliumvoicePage />);
    await drawing();
    setSlider(M.play.share, "0");
    await says(S.air, { pitch: "120", n: "6" });
    setSlider(M.play.share, "10");
    await says(S.same, { pitch: "120", ratio: "1.05", n: "6" });
    pick(M.gases.sf6);
    await says(S.moved, { pitch: "120", ratio: "0.81", n: "5", before: "6" });
    expect(sliderText(M.play.pitch)).toMatch(/^120\b/);
  });

  it("sets up the diver's breath and the i in half helium", async () => {
    renderWithProviders(<HeliumvoicePage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(M.play.share)).toMatch(/^97\.5\b/));
    expect(screen.getByRole("radio", { name: "a" })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    await says(S.moved, { pitch: "120", ratio: "1.37", n: "3", before: "2" });
  });

  it("previews the two mouths, no controls", async () => {
    renderWithProviders(<HeliumvoicePreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
