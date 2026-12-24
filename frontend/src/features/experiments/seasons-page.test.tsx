/**
 * Why winter is cold's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the sky, the year's charts and the
 * trick's two drawings, every equation explained; Winterthur on 3 January at
 * the start, the earth nearest the sun yet the noon sun at 19.7°; 21 June's
 * 65.9° and 15 h 58 min, 21 December's 19.1° and 8 h 26 min; Tromsø's polar
 * night and day; an upright axis; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeasonsPage, SeasonsPreview } from "./seasons-page";
import { useTried } from "./tried";

const S = E.seasons;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** A status line's words after its date, filled: the date is the reader's language's own. */
const afterDate = (line: string, values: Record<string, string>) => fill(line.split("{{date}}")[1], values);
/** The play's line under the controls: the sun on the day, then the distance. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("million km"))?.textContent ?? "";
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const sky = () => screen.findByRole("img", { name: S.view_sky });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("why winter is cold", () => {
  it("draws the sky, the year and the trick, every equation explained, in Winterthur on 3 January", async () => {
    renderWithProviders(<SeasonsPage />);
    await sky();
    expect(screen.getByRole("img", { name: S.view_year })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_beam })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_upright })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(sliderText(S.play.latitude)).toMatch(/^47\.5\b/);
    // The earth nearest the sun, and the noon sun low all the same.
    const text = status();
    expect(text).toContain(afterDate(S.play.status.day, { noon: "19.7", length: "8 h 34 min", kwh: "2.59" }));
    expect(text).toContain(fill(S.play.status.nearer, { km: "147.1", share: "3.4" }));
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
  });

  it("on 21 June the sun climbs to 65.9° and shines 15 h 58 min, 11.59 kWh on a square metre", async () => {
    renderWithProviders(<SeasonsPage />);
    await sky();
    pick(screen.getAllByRole("button").find((b) => b.textContent?.includes("Jun"))?.textContent ?? "");
    await waitFor(() =>
      expect(status()).toContain(afterDate(S.play.status.day, { noon: "65.9", length: "15 h 58 min", kwh: "11.59" })),
    );
    expect(status()).toContain(fill(S.play.status.farther, { km: "152.0", share: "3.2" }));
  });

  it("on 21 December it reaches 19.1° and shines 8 h 26 min, 2.47 kWh", async () => {
    renderWithProviders(<SeasonsPage />);
    await sky();
    pick(screen.getAllByRole("button").find((b) => b.textContent?.includes("Dec"))?.textContent ?? "");
    await waitFor(() =>
      expect(status()).toContain(afterDate(S.play.status.day, { noon: "19.1", length: "8 h 26 min", kwh: "2.47" })),
    );
  });

  it("in Tromsø the sun does not rise on 21 December and does not set on 21 June", async () => {
    renderWithProviders(<SeasonsPage />);
    await sky();
    pick(S.play.place_tromso);
    pick(screen.getAllByRole("button").find((b) => b.textContent?.includes("Dec"))?.textContent ?? "");
    await waitFor(() => expect(status()).toContain(afterDate(S.play.status.polar_night, { below: "3.1" })));
    pick(screen.getAllByRole("button").find((b) => b.textContent?.includes("Jun"))?.textContent ?? "");
    await waitFor(() => expect(status()).toContain(S.play.status.polar_day.split("{{date}}")[1].split("{{")[0]));
  });

  it("with the axis upright the noon sun stands 42.5° high in Winterthur all year", async () => {
    renderWithProviders(<SeasonsPage />);
    await sky();
    setSlider(S.play.tilt, "0");
    await waitFor(() =>
      expect(status()).toContain(afterDate(S.play.status.day, { noon: "42.5", length: "12 h 10 min", kwh: "7.27" })),
    );
  });

  it("sets up the polar night at 69° and the noon at 50°", async () => {
    renderWithProviders(<SeasonsPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain(afterDate(S.play.status.polar_night, { below: "2.4" })));
    expect(sliderText(S.play.latitude)).toMatch(/^69\.0\b/);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() =>
      expect(status()).toContain(afterDate(S.play.status.day, { noon: "16.6", length: "8 h 04 min", kwh: "2.06" })),
    );
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<SeasonsPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
