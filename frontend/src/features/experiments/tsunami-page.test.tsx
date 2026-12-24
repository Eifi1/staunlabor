/**
 * The page "The wave nobody notices at sea" against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the sea, the two water levels
 * and the trick's chart, every equation explained; the wave pushed by hand from
 * the calm sea to the coast; the edge that throws a part back; the coast too
 * shallow for the model; the trough first; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { Words } from "@/test/catalogue";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TsunamiPage, TsunamiPreview } from "./tsunami-page";

const M = E.tsunami;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line above the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const sea = () => screen.findByRole("img", { name: M.view_sea });
/** The wave pushed to its end by hand; the slider stops at the run's last minute. */
const toTheEnd = () => setSlider(P.minutes, "500");

beforeEach(() => mockExperiments());

describe("the wave nobody notices at sea", () => {
  it("draws the sea, the levels and the chart, every equation explained, and starts calm", async () => {
    renderWithProviders(<TsunamiPage />);
    await sea();
    expect(screen.getByRole("img", { name: M.view_level })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    // Six in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(P.status.start, { depth: "4,000" }));
    expect(screen.getByText(M.model.green_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("runs unnoticed at sea, closes up on the rise and comes to the coast short and high", async () => {
    renderWithProviders(<TsunamiPage />);
    await sea();
    setSlider(P.minutes, "20");
    await waitFor(() => expect(status()).toBe(fill(P.status.sea, { kmh: "713", lift: "2.6" })));
    setSlider(P.minutes, "60");
    await waitFor(() => expect(status()).toMatch(/still \d+ m deep.*closes up/));
    setSlider(P.minutes, "110");
    await waitFor(() => expect(status()).toBe(fill(P.status.strip, { kmh: "50", length: "17", before: "238" })));
    toTheEnd();
    const told = fill(P.status.done, { crest: "1.8", times: "3.6", water: "9,200" });
    await waitFor(() => expect(status()).toBe(told));
  });

  it("an edge throws nearly half of the wave back", async () => {
    renderWithProviders(<TsunamiPage />);
    await sea();
    setSlider(P.rise_km, "0");
    toTheEnd();
    await waitFor(() => expect(status()).toContain("0.93 m high, 1.9 times"));
    expect(status()).toContain(fill(P.status.back, { back: "0.43" }));
  });

  it("says where the crest gets too high for the model", async () => {
    renderWithProviders(<TsunamiPage />);
    await sea();
    toTheEnd();
    await waitFor(() => expect(status()).toContain("1.8 m high"));
    expect(status()).not.toContain("no longer holds");
    setSlider(P.height_m, "1");
    await waitFor(() => expect(status()).toContain(fill(P.status.steep, { share: "18" })));
  });

  it("with the trough first the crest behind it comes in a little higher", async () => {
    renderWithProviders(<TsunamiPage />);
    await sea();
    toTheEnd();
    const before = status();
    setSlider(P.minutes, "110");
    await waitFor(() => expect(status()).toBe(fill(P.status.strip, { kmh: "50", length: "17", before: "238" })));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.first_trough })));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.first_trough })).toBeChecked());
    toTheEnd();
    await waitFor(() => expect(status()).not.toBe(before));
    expect(status()).toContain("2 m high");
  });

  it("sets up the gentle rise and the edge of the paper", async () => {
    renderWithProviders(<TsunamiPage />);
    await sea();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    const set = (title: string) => {
      const at = Object.values<Words>(E.checks.cases.tsunami).findIndex((c) => c.title === title);
      act(() => fireEvent.click(buttons[at]));
    };
    set(E.checks.cases.tsunami.green.title);
    await waitFor(() => expect(status()).toContain("2 times as high"));
    set(E.checks.cases.tsunami.edge.title);
    await waitFor(() => expect(status()).toContain("1.6 m high, 1.6 times"));
    expect(status()).toContain(fill(P.status.back, { back: "0.6" }));
  });

  it("previews the wave, no controls", async () => {
    renderWithProviders(<TsunamiPreview paused />);
    expect(await sea()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
