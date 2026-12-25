/**
 * The frets' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the octave 14.9 cents sharp at the start and right once the saddle is moved; the old rule nearly right
 * without that; equal steps out of tune; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FretsPage, FretsPreview } from "./frets-page";

const F = E.frets;
const P = F.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const says = () => plain(screen.getByTestId("note-says").textContent ?? "");
const neck = () => screen.findByRole("img", { name: F.view_neck });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("the frets that move closer", () => {
  it("draws the neck, the misses and the rows, every equation explained, the octave too high at the start", async () => {
    renderWithProviders(<FretsPage />);
    expect(await neck()).toHaveTextContent("19.3");
    expect(screen.getByRole("img", { name: F.view_misses })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_rows })).toBeInTheDocument();
    // The nut and twenty frets; four equations in the model, two in how it is computed, six check cases.
    expect(screen.getAllByTestId("fret")).toHaveLength(21);
    expect(legends()).toHaveLength(12);
    expect(says()).toBe(fill(P.status.sharp, { fret: "12", hz: "164.8", cents: "14.9" }));
    expect(screen.queryAllByTestId("right-place")).toHaveLength(0);
  });

  it("puts every note right with one shift of the saddle", async () => {
    renderWithProviders(<FretsPage />);
    await neck();
    press(P.cure);
    await waitFor(() => expect(sliderText(P.setback)).toMatch(/^5\.4\b/));
    expect(screen.getByRole("button", { name: P.cure })).toBeDisabled();
    for (const [fret, hz] of [
      ["1", "87.3"],
      ["12", "164.8"],
      ["20", "261.6"],
    ]) {
      setSlider(P.fret, fret);
      expect(says()).toBe(fill(P.status.right, { fret, hz }));
    }
  });

  it("lays the old rule nearly right without it, and shows the exact places beside", async () => {
    renderWithProviders(<FretsPage />);
    await neck();
    pick(P.rules.eighteen);
    expect(says()).toBe(fill(P.status.sharp, { fret: "12", hz: "164.8", cents: "2.2" }));
    expect(screen.getAllByTestId("right-place")).toHaveLength(20);
  });

  it("is out of tune with equal steps", async () => {
    renderWithProviders(<FretsPage />);
    await neck();
    pick(P.rules.even);
    setSlider(P.fret, "6");
    const flat = fill(P.status.flat, { fret: "6", hz: "116.5", cents: "96.9" });
    expect(says()).toBe(`${flat} ${plain(P.status.even)}`);
  });

  it("sets up the thin string of its examples", async () => {
    renderWithProviders(<FretsPage />);
    await neck();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getByRole("radio", { name: "1" })).toBeChecked());
    expect(says()).toContain("659.3");
  });

  it("previews the neck, no controls", async () => {
    renderWithProviders(<FretsPreview paused />);
    expect(await neck()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
