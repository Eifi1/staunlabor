/**
 * The page "How big is the earth?" against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the globe, the scale and the
 * trick's chart, every equation explained; Syene and Alexandria's 39,893 km at
 * the start; the day dropping out; 5000 stadia bringing the sticks back to
 * Egypt and leaving when one is moved; the disc refuted by the third stick, and
 * not where it stands too near or the shadows are read too badly; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EratosthenesPage, EratosthenesPreview } from "./eratosthenes-page";

const M = E.eratosthenes;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" km"))?.textContent;
/** The places can be left (a stick moved), so they are toggles; the other groups are radios. */
const pick = (name: string) =>
  act(() => fireEvent.click(screen.getByRole(name === P.place_lugano ? "button" : "radio", { name })));
const globe = () => screen.findByRole("img", { name: M.view_ball });

beforeEach(() => mockExperiments());

describe("how big is the earth", () => {
  it("draws the globe, the scale and the chart, every equation explained, 39,893 km from Egypt", async () => {
    renderWithProviders(<EratosthenesPage />);
    await globe();
    expect(screen.getByRole("img", { name: M.view_girth })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    const sum = fill(P.status.sum, { apart: "7.11", parts: "50.6", ground: "787.7", girth: "39,893" });
    expect(status()).toBe(`${sum} ${fill(P.status.short, { off: "0.3" })}`);
    expect(screen.getByText(M.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: P.stadion })).not.toBeInTheDocument();
  });

  it("gives Lugano and Hamburg's 40,041 km on any day, and more from place to place", async () => {
    renderWithProviders(<EratosthenesPage />);
    await globe();
    pick(P.place_lugano);
    await waitFor(() => expect(status()).toContain("40,041 km"));
    setSlider(P.sun, "-20");
    await waitFor(() => expect(sliderText(P.sun)).toContain("−20"));
    expect(status()).toContain("40,041 km");
    pick(P.measure_direct);
    await waitFor(() => expect(status()).toContain("841.8 km"));
  });

  it("5000 stadia stand between Syene and Alexandria alone", async () => {
    renderWithProviders(<EratosthenesPage />);
    await globe();
    pick(P.place_lugano);
    pick(P.measure_stadia);
    await waitFor(() => expect(status()).toContain("46,845 km"));
    expect(screen.getByRole("button", { name: P.place_syene })).toHaveAttribute("aria-pressed", "true");
    setSlider(P.stadion, "157");
    await waitFor(() => expect(status()).toContain("39,755 km"));
    // A stick moved: the 5000 stadia hold no longer, the ground is measured again.
    setSlider(P.north, "40");
    await waitFor(() => expect(screen.getByRole("radio", { name: P.measure_north })).toBeChecked());
    expect(screen.queryByRole("slider", { name: P.stadion })).not.toBeInTheDocument();
  });

  it("keeps the northern stick a degree north of the southern", async () => {
    renderWithProviders(<EratosthenesPage />);
    await globe();
    setSlider(P.north, "10");
    await waitFor(() => expect(sliderText(P.north)).toMatch(/^25\.1/));
  });

  it("refutes the disc with the third stick, but not with one near the first two", async () => {
    renderWithProviders(<EratosthenesPage />);
    await globe();
    pick(P.world_disc);
    await screen.findByRole("img", { name: M.view_disc });
    expect(status()).toBe(fill(P.status.disc_fails, { height: "6,311", disc: "63.7", ball: "73.2", slack: "5.1" }));
    expect(screen.getByText(fill(M.scene.expected, { length: "63.7 cm" }))).toBeInTheDocument();
    setSlider(P.third, "32");
    await waitFor(() => expect(status()).toMatch(/cannot be told apart/));
    // In Hamburg 5 mm of error leave the verdict standing, 6 mm no longer.
    setSlider(P.third, "53.6");
    await waitFor(() => expect(status()).toMatch(/refuted/));
    setSlider(P.error, "6");
    await waitFor(() => expect(status()).toMatch(/cannot be told apart/));
  });

  it("sets up Cleomedes' stadia and his angle on the disc", async () => {
    renderWithProviders(<EratosthenesPage />);
    await globe();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toContain("46,250 km"));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain("6,316 km"));
  });

  it("previews the northern stick on its walk, no controls", async () => {
    renderWithProviders(<EratosthenesPreview paused />);
    expect(await globe()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
