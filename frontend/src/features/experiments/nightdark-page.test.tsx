/**
 * The page on why the night is black against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the wood closing as it grows deeper;
 * the sky of today, black, and one whose light has been under way far too long; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NightdarkPage, NightdarkPreview } from "./nightdark-page";

const X = E.nightdark;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const wood = () => screen.findByRole("img", { name: X.view_forest });

beforeEach(() => {
  mockExperiments();
});

describe("why the night is black", () => {
  it("draws the wood, the share covered and the shells, every equation explained", async () => {
    renderWithProviders(<NightdarkPage />);
    await wood();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_shells })).toBeInTheDocument();
    // Three in the mathematical background, one in the trick, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(X.sweet.answer)).toBeInTheDocument();
  });

  it("closes the wood as it grows deeper", async () => {
    renderWithProviders(<NightdarkPage />);
    await wood();
    const { forest, forest_part, forest_shut } = X.play.status;
    expect(status()).toContain(`${fill(forest, { reach: "40", share: "45.1" })} ${forest_part}`);
    setSlider(X.play.depth, "300");
    setSlider(X.play.trees, "1000");
    expect(status()).toContain(`${fill(forest, { reach: "300", share: "100" })} ${forest_shut}`);
  });

  it("shows today's sky black, and one that never was, bright", async () => {
    renderWithProviders(<NightdarkPage />);
    await wood();
    press(X.play.today);
    expect(screen.getByRole("img", { name: X.view_sky })).toBeInTheDocument();
    expect(screen.getByText(X.scene.none)).toBeInTheDocument();
    const { sky, sky_open, sky_shut, never } = X.play.status;
    expect(status()).toContain(`${fill(sky, { years: "1.4 · 10¹⁰", share: "2.0 · 10⁻¹³" })} ${sky_open}`);
    expect(status()).not.toContain(never.split("{{")[0]);
    setSlider(X.play.years, "26");
    expect(status()).toContain(sky_shut);
    expect(status()).toContain(fill(never, { times: "7.3 · 10¹⁵" }));
    expect(screen.queryByText(X.scene.none)).not.toBeInTheDocument();
  });

  it("calls a patch without a star chance, where the whole sky already has some", async () => {
    renderWithProviders(<NightdarkPage />);
    await wood();
    press(X.play.today);
    setSlider(X.play.years, "23.8");
    expect(status()).toContain(X.play.status.sky_part);
    expect(screen.getByText(X.scene.empty)).toBeInTheDocument();
    expect(screen.queryByText(X.scene.none)).not.toBeInTheDocument();
  });

  it("strews the stars as thick as near us or as Kelvin did, and calls neither sky black", async () => {
    renderWithProviders(<NightdarkPage />);
    await wood();
    pick(X.play.sky);
    pick(X.play.near);
    // The slider's years start at the age of the universe.
    expect(status()).toContain(fill(X.play.status.sky_lit, { suns: "0.175" }));
    expect(screen.getByText(X.scene.none)).toBeInTheDocument();
    pick(X.play.kelvin);
    expect(status()).toContain(fill(X.play.status.sky_lit, { suns: "0.297" }));
    expect(status()).not.toContain(X.play.status.sky_open);
  });

  it("sets up Lord Kelvin's sky of the first check case", async () => {
    renderWithProviders(<NightdarkPage />);
    await wood();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain(X.play.status.sky_part));
    expect(screen.getByRole("radio", { name: X.play.kelvin })).toBeChecked();
  });

  it("previews the wood, no controls", async () => {
    renderWithProviders(<NightdarkPreview paused />);
    expect(await wood()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
