/**
 * The page of the waves that overtake their group against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the marked crest at the back, in the middle and at the
 * front of its group; ripples, whose group is the faster, and the length at which both are alike; the pace told under the
 * picture; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GroupwavePage, GroupwavePreview } from "./groupwave-page";

const X = E.groupwave;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** An option's words have hard spaces, which a lookup may have made plain. */
const pick = (words: string) =>
  act(() => fireEvent.click(screen.getByRole("radio", { name: (name) => plain(name) === plain(words) })));
const scene = () => screen.findByRole("img", { name: X.view_water });
const caption = () => document.querySelector("figcaption")?.textContent ?? "";

beforeEach(() => {
  mockExperiments();
});

describe("the waves overtake their group", () => {
  it("draws the water, the chart and both lives of a crest, every equation explained", async () => {
    renderWithProviders(<GroupwavePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    for (const label of [X.view_pond, X.view_ripples]) {
      expect(document.querySelector(`svg[aria-label="${label}"]`)).not.toBeNull();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.faster_middle, { crest: "88.4", group: "44.3" }));
    expect(caption()).toContain(X.play.pace.same);
    expect(caption()).toContain(X.play.caption_shore);
  });

  it("follows the crest from the back of the group to the front, then marks the next one", async () => {
    renderWithProviders(<GroupwavePage />);
    await scene();
    setSlider(X.play.way, 36);
    expect(status()).toContain(S.faster_back);
    setSlider(X.play.way, 64);
    expect(status()).toContain(S.faster_front);
    setSlider(X.play.way, 70);
    expect(status()).toContain(S.faster_back);
  });

  it("turns round for ripples, and keeps the crest in its place at 1.7 cm", async () => {
    renderWithProviders(<GroupwavePage />);
    await scene();
    pick(X.play.choices.ripples);
    expect(status()).toContain(fill(S.slower_middle, { crest: "31.5", group: "44.8" }));
    expect(caption()).toContain(fill(X.play.pace.slower, { factor: "102" }));
    setSlider(X.play.way, 5);
    expect(status()).toContain(S.slower_front);
    setSlider(X.play.way, 95);
    expect(status()).toContain(S.slower_back);
    pick(X.play.choices.alike);
    expect(status()).toContain(fill(S.alike, { crest: "23.1" }));
    expect(screen.getByText(X.play.no_life)).toBeInTheDocument();
  });

  it("rides along with the group", async () => {
    renderWithProviders(<GroupwavePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.ride })));
    expect(caption()).toContain(X.play.caption_boat);
  });

  it("starts anew once the group has come to its end", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<GroupwavePage />);
      await scene();
      setSlider(X.play.way, 100);
      expect(status()).toContain(S.faster_front);
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      expect(status()).toContain(S.faster_back);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<GroupwavePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.wave_cm)).toMatch(/^0\.2/);
    expect(status()).toContain(fill(S.slower_middle, { crest: "48.2", group: "71.6" }));
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.way)).toMatch(/^64/);
    expect(status()).toContain(S.faster_front);
  });

  it("previews the group on its way, no controls", async () => {
    renderWithProviders(<GroupwavePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
