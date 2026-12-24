/**
 * The page "One electron after another" against a mocked engine whose defaults are
 * the real engine's (`src/test/experiments.ts`): the film, the count, the setup and the
 * trick, every equation explained; electrons sent and counted; the pictures of 1989;
 * the words for every end of the sliders and for one slit; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectronsPage, ElectronsPreview } from "./electrons-page";
import { useTried } from "./tried";

const M = E.electrons;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const film = () => screen.findByRole("img", { name: M.view_film });
/** The figure tile with this label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
/** One of the five pictures, which also stops the run. */
const picture = (n: string) => press(fill(M.play.picture, { n }));
const many = (n: string) => fill(S.many, { n });
const stripes = (mm: string) => fill(S.stripes, { mm });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("one electron after another", () => {
  it("draws the film, the setup, the count and the trick, every equation explained", async () => {
    renderWithProviders(<ElectronsPage />);
    await film();
    for (const name of [M.view_setup, M.view_chart, M.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // The trick: about as many in the dark halves as one slit's thousand, twice; with both open far fewer.
    const dark = [...screen.getByRole("img", { name: M.view_trick }).querySelectorAll("text")]
      .map((text) => /dark halves: ([\d,]+)/.exec(text.textContent ?? "")?.[1])
      .filter((n) => n !== undefined)
      .map((n) => Number(n.replace(",", "")));
    expect(dark).toHaveLength(2);
    expect(Math.abs(dark[0] - 1000)).toBeLessThan(70);
    expect(Math.abs(dark[1] - 364)).toBeLessThan(55);
  });

  it("goes to each of the pictures of 1989, counts the dots, and sends one or a hundred more", async () => {
    renderWithProviders(<ElectronsPage />);
    await film();
    picture("3,000");
    await says(`${many("3,000")} ${stripes("0.18")}`);
    expect(tile(M.play.bright_tile)).toContain("82");
    expect(tile(M.play.bright_tile)).toContain(fill(M.play.bright_note, { n: "82" }));
    press(M.play.one);
    await says(`${many("3,001")} ${stripes("0.18")}`);
    press(M.play.hundred);
    await says(`${many("3,101")} ${stripes("0.18")}`);
    picture("70,000");
    await says(`${many("70,000")} ${stripes("0.18")}`);
    expect(screen.getByRole("button", { name: M.play.one })).toBeDisabled();
  });

  it("has a sentence for every end of the sliders, for one slit and for the way known", async () => {
    renderWithProviders(<ElectronsPage />);
    await film();
    picture("10");
    setSlider(M.play.known, "60");
    await says(`${many("10")} ${fill(S.partly, { mm: "0.18", v: "80" })}`);
    expect(tile(M.play.guess_tile)).toContain("80");
    // The least the detector can tell still costs some contrast: never "100 %" beside "in part".
    setSlider(M.play.known, "10");
    await says(`${many("10")} ${fill(S.partly, { mm: "0.18", v: "99" })}`);
    setSlider(M.play.known, "100");
    await says(`${many("10")} ${S.known}`);
    expect(tile(M.play.stripe_tile)).toContain("—");
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.one_open })));
    await says(`${many("10")} ${S.one_slit}`);
    expect(tile(M.play.guess_tile)).toContain("100");
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.both })));
    setSlider(M.play.known, "0");
    await says(`${many("10")} ${stripes("0.18")}`);
  });

  it("sets up the fifty thousand volts of 1989 from their check case, on a film with dots enough", async () => {
    renderWithProviders(<ElectronsPage />);
    await film();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(M.play.volts)).toMatch(/^50,000/));
    await says(`${many("20,000")} ${stripes("0.02")} ${S.fine}`);
    expect(tile(M.play.wave_tile)).toContain("5.4");
  });

  it("previews the film alone, no controls", async () => {
    renderWithProviders(<ElectronsPreview paused />);
    expect(await film()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
