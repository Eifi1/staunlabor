/**
 * The rocket's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; three
 * stages at the start; one piece that falls short, as three that keep their
 * tanks; the Saturn V both ways; the sliders' ends; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StagingPage, StagingPreview } from "./staging-page";
import { useTried } from "./tried";

const S = E.staging;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drop = () => screen.getByRole("switch", { name: S.play.drop });
const scene = () => screen.findByRole("img", { name: S.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the rocket in stages", () => {
  it("draws the views, every equation explained, three stages fast enough for an orbit", async () => {
    renderWithProviders(<StagingPage />);
    await scene();
    for (const name of [S.view_chart, S.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.play.status_orbit, { v: "10.9" }));
    for (const tonnes of ["0.0 t", "2.8 t", "3.6 t", "3.9 t", "4.6 t"]) {
      expect(screen.getByText(tonnes)).toBeInTheDocument();
    }
    expect(screen.getByText(fill(S.trick.flown, { n: "11.8" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.trick.kept, { n: "7.7" }))).toBeInTheDocument();
  });

  it("falls short in one piece, and just as short with three stages that keep their tanks", async () => {
    renderWithProviders(<StagingPage />);
    await scene();
    const short = fill(S.play.status_short, { v: "7.3", gap: "2.1" });
    pick(S.play.one);
    await waitFor(() => expect(status()).toContain(short));
    expect(drop()).toBeDisabled();
    pick(S.play.three);
    await waitFor(() => expect(status()).toContain(fill(S.play.status_orbit, { v: "10.9" })));
    act(() => fireEvent.click(drop()));
    await waitFor(() => expect(status()).toContain(short));
  });

  it("takes the Saturn V, without sliders, and grounds it with all its tanks on board", async () => {
    renderWithProviders(<StagingPage />);
    await scene();
    pick(S.play.saturn);
    await waitFor(() => expect(status()).toContain(fill(S.play.status_saturn, { v: "11.8" })));
    expect(screen.getByText(S.play.saturn_note)).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: S.play.payload })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: S.view_chart })).not.toBeInTheDocument();
    act(() => fireEvent.click(drop()));
    await waitFor(() => expect(status()).toContain(fill(S.play.status_short, { v: "7.7", gap: "1.7" })));
  });

  it("reaches the Moon's mark at one end of the sliders, and nothing at the other", async () => {
    renderWithProviders(<StagingPage />);
    await scene();
    setSlider(S.play.payload, 0.1);
    setSlider(S.play.structure, 4);
    setSlider(S.play.exhaust, 4.5);
    await waitFor(() => expect(status()).toContain(fill(S.play.status_moon, { v: "26.9" })));
    setSlider(S.play.payload, 10);
    setSlider(S.play.structure, 20);
    setSlider(S.play.exhaust, 2.5);
    await waitFor(() => expect(status()).toContain(fill(S.play.status_short, { v: "4.2", gap: "5.2" })));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<StagingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toContain(fill(S.play.status_short, { v: "7.4", gap: "2.0" })));
    expect(sliderText(S.play.structure)).toMatch(/^11\.1/);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(fill(S.play.status_saturn, { v: "11.8" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(fill(S.play.status_orbit, { v: "9.4" })));
  });

  it("previews the rocket, no controls", async () => {
    renderWithProviders(<StagingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
