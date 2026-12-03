/**
 * The whispering dishes' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the two dishes in section with the
 * mouth at the near focus, the levels at the far ear from the port, a mouth
 * moved aside and the dishes taken away, ideally and realistically, the answer
 * held back until the hum has been tried after the whisper, the check cases' "Set it up", the bounds
 * the build keeps, and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WhisperPage, WhisperPreview } from "./whisper-page";
import { useTried } from "./tried";

const W = E.whisper;

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((s, [key, value]) => s.replace(`{{${key}}}`, value), text);
/** The play card's status line: the page has others (the checks' state). */
const status = () =>
  screen
    .getAllByRole("status")
    .map((el) => el.textContent ?? "")
    .join(" | ");

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the whispering dishes", () => {
  it("draws the two dishes with the mouth at the focus, every equation explained", async () => {
    renderWithProviders(<WhisperPage />);
    expect(await screen.findByRole("group", { name: W.view })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: W.mouth })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: W.play.sounds.whisper })).toBeChecked();
    expect(screen.getByRole("switch", { name: W.play.dishes })).toBeChecked();
    // Eight in what happens, one in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(15);
    expect(screen.getByText(W.model.level_numbers)).toBeInTheDocument();
    expect(screen.getByText(W.model.real_numbers)).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: fill(W.meter.view, {
          real_with: "55.8 dB",
          real_open: "−3.2 dB",
          ideal_with: "63.5 dB",
          ideal_open: "−2.0 dB",
        }),
      }),
    ).toBeVisible();
  });

  it("brings the whisper 40 m at 55.8 dB realistically and 63.5 dB ideally, where the open air leaves it under hearing", async () => {
    renderWithProviders(<WhisperPage />);
    await screen.findByRole("group", { name: W.view });
    expect(status()).toContain(fill(W.play.status_on, { real: "55.8", ideal: "63.5", real_open: "−3.2" }));
    expect(status()).toContain(W.play.below);
    // What the realistic estimate takes off: the points, the ear, the air.
    expect(screen.getByText(W.figures.losses)).toBeInTheDocument();
    expect(screen.getByText(fill(W.figures.loss_point, { point: "0.38", ideal: "0.55" }))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: W.play.dishes }));
    await waitFor(() => expect(status()).toContain(fill(W.play.status_off, { real_open: "−3.2", ideal_open: "−2.0" })));
  });

  it("loses half the whisper's strength 2 cm aside, and every ray 15 cm aside, the far dish still gathering", async () => {
    renderWithProviders(<WhisperPage />);
    await screen.findByRole("group", { name: W.view });
    setSlider(W.play.aside, "2");
    await waitFor(() =>
      expect(status()).toContain(fill(W.play.status_on, { real: "52.5", ideal: "60.2", real_open: "−3.2" })),
    );
    expect(status()).not.toContain(W.play.missed);
    setSlider(W.play.aside, "15");
    await waitFor(() =>
      expect(status()).toContain(fill(W.play.status_on, { real: "35.6", ideal: "43.3", real_open: "−3.2" })),
    );
    expect(status()).toContain(W.play.missed);
  });

  it("keeps the whisper at 68.1 dB closer than the beam spreads", async () => {
    renderWithProviders(<WhisperPage />);
    await screen.findByRole("group", { name: W.view });
    setSlider(W.play.distance, "10");
    await waitFor(() =>
      expect(status()).toContain(fill(W.play.status_on, { real: "61.4", ideal: "68.1", real_open: "9.7" })),
    );
  });

  it("holds back the answer until the hum has been heard after the whisper", async () => {
    renderWithProviders(<WhisperPage />);
    await screen.findByRole("group", { name: W.view });
    const answer = fill(W.play.verdict, {
      whisper: "55.8",
      whisper_ideal: "63.5",
      hum: "22.9",
      hum_ideal: "24.4",
      quieter: "25",
      gain_whisper: "32.8",
      gain_hum: "0.7",
    });
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: W.play.sounds.speech }));
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: W.play.sounds.hum }));
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(status()).toContain(fill(W.play.status_on, { real: "22.9", ideal: "24.4", real_open: "22.9" }));
  });

  it("sets up the level case: speech from the focus, 40 m apart", async () => {
    renderWithProviders(<WhisperPage />);
    await screen.findByRole("group", { name: W.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[3]);
    await waitFor(() => expect(screen.getByRole("radio", { name: W.play.sounds.speech })).toBeChecked());
    expect(status()).toContain(fill(W.play.status_on, { real: "49.0", ideal: "52.4", real_open: "22.8" }));
  });

  it("keeps a narrowed dish's depth at most a quarter of its width", async () => {
    renderWithProviders(<WhisperPage />);
    await screen.findByRole("group", { name: W.view });
    setSlider(W.change.diameter, "0.5");
    await waitFor(() => expect(sliderText(W.change.diameter)).toMatch(/^0\.50\b/));
    expect(sliderText(W.change.depth)).toMatch(/^12\.5\b/);
  });

  it("previews the mouth swaying across the focus, with no controls", async () => {
    renderWithProviders(<WhisperPreview paused />);
    expect(await screen.findByRole("img", { name: W.view })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
