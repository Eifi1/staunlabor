/**
 * The dune's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawing and
 * the chart, every equation explained; the coarser grain's lower tone, the layer too thin to fall in step and the mixed
 * sand; the other account's slider, which changes its own tone alone; a check case's "Set it up"; no sound in the test's
 * browser; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SingingsandPage, SingingsandPreview } from "./singingsand-page";

const X = E.singingsand;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The page's figure under this label, its value with its unit. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent;

beforeEach(() => {
  mockExperiments();
});

describe("the dune that hums", () => {
  it("draws the slope and the two accounts, every equation explained", async () => {
    renderWithProviders(<SingingsandPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.even, { hz: "99" }));
    expect(screen.getByText(fill(X.scene.sings, { hz: "99" }))).toBeInTheDocument();
  });

  it("sings lower with coarser grains, and falls out of step in a thin layer", async () => {
    renderWithProviders(<SingingsandPage />);
    await scene();
    setSlider(X.play.grain, 0.34);
    expect(status()).toContain(fill(S.even, { hz: "68" }));
    setSlider(X.play.flow, 2);
    expect(status()).toContain(fill(S.thin, { speed: "0.14" }));
    expect(screen.getByText(X.scene.rustle)).toBeInTheDocument();
  });

  it("rumbles when the sand is mixed", async () => {
    renderWithProviders(<SingingsandPage />);
    await scene();
    pick(X.play.mixed);
    expect(status()).toContain(fill(S.mixed, { low: "83", high: "118" }));
    expect(screen.getByText(fill(X.scene.rumble, { low: "83", high: "118" }))).toBeInTheDocument();
  });

  it("changes the other account's tone alone with the depth of the dry sand", async () => {
    renderWithProviders(<SingingsandPage />);
    await scene();
    expect(tile(X.play.layer_tone)).toContain("105");
    setSlider(X.play.dry, 3.4);
    expect(tile(X.play.layer_tone)).toContain("53");
    expect(tile(X.play.tone)).toContain("99");
  });

  it("sets up the check at the least thickness, and has no sound where the browser has none", async () => {
    renderWithProviders(<SingingsandPage />);
    await scene();
    pick(X.play.mixed);
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[3]));
    expect(status()).toContain(fill(S.even, { hz: "99" }));
    expect(tile(X.play.grains)).toContain("15");
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("shows only the singing slope in the preview", async () => {
    renderWithProviders(<SingingsandPreview paused />);
    await scene();
    expect(screen.getByText(fill(X.scene.sings, { hz: "99" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
