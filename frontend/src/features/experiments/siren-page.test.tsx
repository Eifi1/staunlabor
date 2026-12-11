/**
 * The siren's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the disc, its puffs and lines and the trick's
 * parallel tones; the tone and its name as the nozzle moves from ring to ring;
 * Seebeck's ring and its weak lower line; the answer held back until the chord
 * has sounded at two speeds; the check cases' "Set it up"; the disc's change;
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SirenPage, SirenPreview } from "./siren-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { chord, figures, lines, type Disc } from "./simulate/siren";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ } from "./doppler-sound";

const S = E.siren;
const DISC = fixtures.defaults.siren as Disc & { turns_per_s: number };

const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play card's line under its drawings: the tone and its name. */
const status = () => screen.getAllByRole("status").find((element) => element.closest(".side-views"))?.textContent;
const ring = (holes: number) => screen.getByRole("radio", { name: fill(S.play.ring, { holes: String(holes) }) });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the siren", () => {
  it("draws the disc, its puffs and lines, and the trick's tones, every equation explained", async () => {
    renderWithProviders(<SirenPage />);
    expect(await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    expect(sliderText(S.play.speed)).toMatch(/^660\b/);
    expect(ring(24)).toBeChecked();
    // Four in what happens, one in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(11);
    // 24 holes at 11 turns a second: 264 Hz, C4 and 16 cents up.
    expect(status()).toBe(fill(S.play.status.one, { hz: "264.0", note: "C4", cents: "+16" }));
    expect(screen.getByText(S.model.intro)).toBeInTheDocument();
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("whistles holes times turns: higher on a ring of more holes, higher as the disc turns faster", async () => {
    renderWithProviders(<SirenPage />);
    await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) });
    fireEvent.click(ring(30));
    await waitFor(() => expect(status()).toBe(fill(S.play.status.one, { hz: "330.0", note: "E4", cents: "+2" })));
    setSlider(S.play.speed, "1320");
    await waitFor(() => expect(sliderText(S.play.speed)).toMatch(/^1,320\b/));
    expect(status()).toBe(fill(S.play.status.one, { hz: "660.0", note: "E5", cents: "+2" }));
    expect(figures(DISC, 30, 22).tone_hz).toBe(660);
  });

  it("blows Seebeck's ring: 198 Hz and, an octave lower, the pattern's repeat at 99 Hz, its line 17.5 %", async () => {
    renderWithProviders(<SirenPage />);
    await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) });
    fireEvent.click(screen.getByRole("radio", { name: fill(S.play.seebeck_ring, { holes: "18" }) }));
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.seebeck, { hz: "198.0", note: "G3", low: "99.0", below: "G2" })),
    );
    // The play card's tile and the build card's.
    expect(screen.getAllByText("17.5")).toHaveLength(2);
    setSlider(S.change.shift, "5");
    await waitFor(() => expect(screen.getAllByText("8.5")).toHaveLength(2));
  });

  it("holds back the answer until the chord has sounded at two speeds, then names its intervals", async () => {
    renderWithProviders(<SirenPage />);
    await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) });
    fireEvent.click(screen.getByRole("radio", { name: S.play.chord }));
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.chord, { notes: "C4 · E4 · G4 · C5", low: "264", high: "528" })),
    );
    expect(screen.queryByText(S.play.verdict)).not.toBeInTheDocument();
    setSlider(S.play.speed, "1320");
    expect(await screen.findByText(S.play.verdict)).toBeInTheDocument();
    expect(status()).toBe(fill(S.play.status.chord, { notes: "C5 · E5 · G5 · C6", low: "528", high: "1,056" }));
    expect(screen.getByText("386.3")).toBeInTheDocument();
    expect(screen.getByText("702.0")).toBeInTheDocument();
    expect(chord(DISC, 22).ratios).toEqual([1, 1.25, 1.5, 2]);
  });

  it("sets up the E 57's case: the ring of 36 holes at 700 turns a minute, 420 Hz", async () => {
    renderWithProviders(<SirenPage />);
    await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[0]);
    await waitFor(() => expect(sliderText(S.play.speed)).toMatch(/^700\b/));
    expect(ring(36)).toBeChecked();
    expect(status()).toBe(fill(S.play.status.one, { hz: "420.0", note: "G♯4", cents: "+19" }));
  });

  it("sets up the triangle: hole and nozzle each half the spacing, the second line gone", async () => {
    renderWithProviders(<SirenPage />);
    await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(sliderText(S.change.hole)).toMatch(/^50\b/));
    expect(sliderText(S.change.nozzle)).toMatch(/^50\b/);
  });

  it("plays a ring's eight lines, Seebeck's sixteen, 20 to 4000 Hz, the sound off until asked, as its words say", async () => {
    renderWithProviders(<SirenPage />);
    await screen.findByRole("group", { name: fill(S.view_disc, { holes: "24" }) });
    expect([LOWEST_PLAYED_HZ, HIGHEST_PLAYED_HZ]).toEqual([20, 4000]);
    // Eight lines of a ring are played, sixteen of Seebeck's, each pattern's.
    expect(lines(DISC, 24, 11, 8)).toHaveLength(8);
    expect(lines(DISC, 18, 11, 8)).toHaveLength(16);
    expect(screen.queryByRole("slider", { name: S.play.volume })).not.toBeInTheDocument();
    expect(screen.getByText(fill(S.play.caption, { slow: "40" }))).toBeInTheDocument();
  });

  it("previews the disc turning with the chord's four nozzles, no controls", async () => {
    renderWithProviders(<SirenPreview paused />);
    expect(
      await screen.findByRole("img", { name: fill(S.view_disc, { holes: "24, 30, 36, 48" }) }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: S.view_spectrum })).not.toBeInTheDocument();
  });
});
