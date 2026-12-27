/**
 * The page on the gas that swallows heat against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; carbon dioxide on each of its notes and beside them; nitrogen, which nothing takes hold
 * of; the ground's temperature; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CarbondioxidePage, CarbondioxidePreview } from "./carbondioxide-page";

const X = E.carbondioxide;
const P = X.play;
const S = P.status;
/** A sentence of the page or of the locale, its spaces as plain ones. */
const plain = (text: string) => text.replaceAll(/\s/g, " ");
/** The page's own line; the kit's tiles keep an empty live region beside it. */
const status = () =>
  plain(screen.getAllByRole("status").find((element) => element.textContent !== "")?.textContent ?? "");
const says = (line: string, percent = "") => plain(line.replace("{{percent}}", percent));
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no wavelength. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
/** Presses the button that sets the ray on a vibration, whose name ends in its wavelength. */
const setOn = (mode: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: (name) => name.startsWith(`${mode}:`) })));
const pick = (molecule: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: molecule })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the gas that swallows heat", () => {
  it("draws the molecule, the glow and the swings, every equation explained, the ray on the bend", async () => {
    renderWithProviders(<CarbondioxidePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_glow })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_modes })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toBe(says(S.bend));
  });

  it("takes twelve times as much from the opposed stretch, and nothing from the one in step", async () => {
    renderWithProviders(<CarbondioxidePage />);
    await scene();
    setOn(P.modes.against);
    expect(status()).toBe(says(S.against, "1,219"));
    setOn(P.modes.in_step);
    expect(status()).toBe(says(S.in_step));
    type(P.wavelength, "µm", "10");
    expect(status()).toBe(says(S.beside, "0.6"));
  });

  it("lets every ray through nitrogen, on its note and beside it", async () => {
    renderWithProviders(<CarbondioxidePage />);
    await scene();
    pick(P.molecules.n2);
    expect(status()).toBe(says(S.pair_beside));
    expect(screen.getByText(P.never)).toBeInTheDocument();
    setOn(P.modes.pair);
    expect(status()).toBe(says(S.pair));
    act(() => fireEvent.click(screen.getByRole("button", { name: P.knock })));
    expect(status()).toBe(says(S.pair));
  });

  it("sets a check case up: carbon-13 on its bend, nitrogen on its note", async () => {
    renderWithProviders(<CarbondioxidePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByRole("radio", { name: P.molecules.c13o2 })).toBeChecked();
    expect(status()).toBe(says(S.bend));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toBe(says(S.pair));
  });

  it("previews carbon dioxide bending, no controls", async () => {
    renderWithProviders(<CarbondioxidePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
