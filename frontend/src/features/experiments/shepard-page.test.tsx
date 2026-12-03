/**
 * The endless scale's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the twelve keys, the spectrum under
 * its envelope and the circle of notes, the steps up and down and the ear's
 * shorter way round, the answer held back until a whole round has been
 * climbed, the check cases' "Set it up", and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShepardPage, ShepardPreview } from "./shepard-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { figures, partials, type Envelope } from "./simulate/shepard";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ } from "./doppler-sound";

const S = E.shepard;
const ENVELOPE = fixtures.defaults.shepard as Envelope;
const NOTES = S.notes.split(",");

const key = (note: string) => screen.getByRole("button", { name: S.play.key.replace("{{note}}", note) });
/** The play card's line on how the ear takes the last step: the status under
 *  its drawings (the page has others, the checks' among them). */
const status = () => screen.getAllByRole("status").find((element) => element.closest("figure"))?.textContent;
const said = (line: string, note: string) => line.replace("{{note}}", note);

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the endless scale", () => {
  it("draws the twelve keys, the spectrum under its envelope and the circle of notes, every equation explained", async () => {
    renderWithProviders(<ShepardPage />);
    const keys = await screen.findByRole("group", { name: S.view_keys });
    expect(keys.querySelectorAll("button")).toHaveLength(12);
    expect(key("C")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: S.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_circle.replace("{{note}}", "C") })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_pole })).toBeInTheDocument();
    expect(status()).toBe(S.play.status.start);
    // Three in what happens, two in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(11);
    // The C key: six partials, C2 to C7, the bars 0, ¼, ¾, 1, ¾, ¼ tall.
    expect(partials(ENVELOPE, 0).map((p) => Math.round(p.hz))).toEqual([65, 131, 262, 523, 1047, 2093]);
    expect(screen.getByText(S.model.intro)).toBeInTheDocument();
  });

  it("steps up a semitone at a time, each step heard higher, the spectrum's centre near the peak", async () => {
    renderWithProviders(<ShepardPage />);
    await screen.findByRole("group", { name: S.view_keys });
    fireEvent.click(screen.getByRole("button", { name: S.play.up }));
    await waitFor(() => expect(key("C♯")).toHaveAttribute("aria-pressed", "true"));
    expect(key("C")).toHaveAttribute("aria-pressed", "false");
    expect(status()).toBe(said(S.play.status.up, "C♯"));
    expect(screen.getByText(figures(ENVELOPE, 1).centre_hz.toFixed(1))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: S.play.down }));
    fireEvent.click(screen.getByRole("button", { name: S.play.down }));
    await waitFor(() => expect(key("B")).toHaveAttribute("aria-pressed", "true"));
    expect(status()).toBe(said(S.play.status.down, "B"));
  });

  it("takes a key the shorter way round the circle: from C, A is lower and D higher, F♯ either way", async () => {
    renderWithProviders(<ShepardPage />);
    await screen.findByRole("group", { name: S.view_keys });
    fireEvent.click(key("A"));
    await waitFor(() => expect(status()).toBe(said(S.play.status.down, "A")));
    fireEvent.click(key("C"));
    await waitFor(() => expect(status()).toBe(said(S.play.status.up, "C")));
    fireEvent.click(key("D"));
    await waitFor(() => expect(status()).toBe(said(S.play.status.up, "D")));
    fireEvent.click(key("G♯"));
    await waitFor(() => expect(status()).toBe(said(S.play.status.either, "G♯")));
    fireEvent.click(key("G♯"));
    await waitFor(() => expect(status()).toBe(said(S.play.status.same, "G♯")));
  });

  it("holds back the answer until a whole round has been climbed, twelve steps up", async () => {
    renderWithProviders(<ShepardPage />);
    await screen.findByRole("group", { name: S.view_keys });
    const verdict = S.play.verdict.replace("{{wobble}}", "10.8").replace("{{peak}}", "523");
    const up = screen.getByRole("button", { name: S.play.up });
    for (let i = 0; i < 11; i++) fireEvent.click(up);
    await waitFor(() => expect(key("B")).toHaveAttribute("aria-pressed", "true"));
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    fireEvent.click(up);
    expect(await screen.findByText(verdict)).toBeInTheDocument();
    expect(key("C")).toHaveAttribute("aria-pressed", "true");
    expect(status()).toBe(said(S.play.status.up, "C"));
    expect(
      screen.getByText(S.play.climbed_up.replace("{{steps}}", "12").replace("{{note}}", NOTES[0])),
    ).toBeInTheDocument();
    expect(figures(ENVELOPE, 12)).toEqual(figures(ENVELOPE, 0));
  });

  it("sets up Wikipedia's example: the F♯ key under an envelope two octaves wide", async () => {
    renderWithProviders(<ShepardPage />);
    await screen.findByRole("group", { name: S.view_keys });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(key("F♯")).toHaveAttribute("aria-pressed", "true"));
    await waitFor(() => expect(sliderText(S.change.octaves)).toMatch(/^2\b/));
    for (const p of partials({ ...ENVELOPE, octaves: 2 }, 6)) expect(p.weight).toBeCloseTo(0.5, 12);
  });

  it("glides an octave in 16 seconds, draws the trick over 24 steps and plays 20 to 4000 Hz, as its words say", async () => {
    renderWithProviders(<ShepardPage />);
    await screen.findByRole("group", { name: S.view_keys });
    expect(screen.getByText(S.play.glide_hint.replace("{{seconds}}", "16"))).toBeInTheDocument();
    const pole = screen.getByRole("img", { name: S.view_pole });
    expect([...pole.querySelectorAll("text")].map((label) => label.textContent).slice(0, 3)).toEqual(["0", "12", "24"]);
    expect([LOWEST_PLAYED_HZ, HIGHEST_PLAYED_HZ]).toEqual([20, 4000]);
    // The glide's buttons: off, up and down; choosing one says so.
    fireEvent.click(screen.getByRole("radio", { name: S.play.glide_up }));
    await waitFor(() => expect(status()).toBe(S.play.status.gliding_up));
  });

  it("previews the tone gliding, the keys drawn but not to be pressed, no controls", async () => {
    renderWithProviders(<ShepardPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_spectrum })).toBeInTheDocument();
    // The keys are drawn, not buttons: a preview holds no controls.
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: S.view_keys })).toHaveTextContent("C");
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByText(S.play.status.start)).not.toBeInTheDocument();
  });
});
