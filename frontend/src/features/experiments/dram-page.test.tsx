/**
 * The forgetting memory's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the heart that stays while it is refreshed and fades without power; the refresh that
 * comes too late; the cooled memory; the sliders that show the end of the run; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DramPage, DramPreview } from "./dram-page";

const X = E.dram;
const S = X.play.status;
/** Every space alike: the page's figures stand before non-breaking ones. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the memory that keeps forgetting", () => {
  it("draws the memory, the leak and the trick, every equation explained, the heart just written", async () => {
    renderWithProviders(<DramPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toContain(fill(S.start_on, { full: "40", interval: "64 ms" }));
  });

  it("keeps the heart while it is refreshed every 64 ms", async () => {
    renderWithProviders(<DramPage />);
    await scene();
    setSlider(X.play.time, 10);
    expect(status()).toContain(fill(S.on_keeps, { time: "10.0 s", full: "40", weakest: "2.2 s", interval: "64 ms" }));
  });

  it("loses half the heart 10 s after the power goes, and all of it by the end", async () => {
    renderWithProviders(<DramPage />);
    await scene();
    pick(X.play.power_off);
    setSlider(X.play.time, 0);
    expect(status()).toContain(fill(S.start_off, { full: "40" }));
    setSlider(X.play.time, 1);
    expect(status()).toContain(fill(S.off_fine, { time: "1.0 s", weakest: "2.2 s" }));
    setSlider(X.play.time, 10);
    expect(status()).toContain(fill(S.off_lost, { time: "10.0 s", wrong: "20", full: "40" }));
    setSlider(X.play.time, 51.1);
    expect(status()).toContain(fill(S.off_gone, { time: "51.1 s", full: "40" }));
  });

  it("loses half the heart with the power on where the refresh comes only every 10 s", async () => {
    renderWithProviders(<DramPage />);
    await scene();
    press(X.play.case_late);
    setSlider(X.play.time, 1);
    expect(status()).toContain(fill(S.on_fine, { time: "1.0 s", weakest: "2.2 s", interval: "10.0 s" }));
    setSlider(X.play.time, 51.1);
    expect(status()).toContain(fill(S.on_lost, { time: "51.1 s", wrong: "20", full: "40" }));
    press(X.play.case_standard);
    expect(sliderText(X.play.interval)).toMatch(/^0\.064/);
  });

  it("holds for minutes when cooled, and shows the end of the run as a slider is moved", async () => {
    renderWithProviders(<DramPage />);
    await scene();
    press(X.play.case_cold);
    expect(sliderText(X.play.temperature)).toMatch(/^-50|^−50/);
    setSlider(X.play.time, 0);
    expect(status()).toContain(fill(S.start_off, { full: "40" }));
    setSlider(X.play.temperature, 45);
    expect(status()).toContain(fill(S.off_gone, { time: "51.1 s", full: "40" }));
  });

  it("sets the check cases up as the heart is written", async () => {
    renderWithProviders(<DramPage />);
    await scene();
    pick(X.play.power_off);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.temperature)).toMatch(/^85/);
    expect(status()).toContain(fill(S.start_on, { full: "40", interval: "64 ms" }));
  });

  it("previews the fading heart, no controls", async () => {
    renderWithProviders(<DramPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
