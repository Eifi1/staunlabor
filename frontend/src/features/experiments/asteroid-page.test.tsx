/**
 * The asteroid's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; DART ten years ahead, which
 * is too late, 32 years ahead and a heavier probe, which are not; a crash that shatters; the film
 * and its way out; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AsteroidPage, AsteroidPreview } from "./asteroid-page";

const X = E.asteroid;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const hits = (late: string, years: string) => fill(P.status.hits, { late, enough: "4.6 min", years });
const misses = (late: string, above: string) => fill(P.status.misses, { late, above });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => mockExperiments());

describe("a nudge, years ahead", () => {
  it("draws the meeting, the years and the trick, every equation explained, DART too late at first", async () => {
    renderWithProviders(<AsteroidPage />);
    expect(await scene()).toHaveTextContent(fill(X.view.late, { late: "87 s" }));
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_lead })).toBeInTheDocument();
    // Five in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(await screen.findByText(hits("87 s", "32"))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.likes.late })).toBeChecked();
    // The probe that would be heavy enough for the same ten years.
    expect(screen.getByText(P.enough_kg).closest(".\\@container")).toHaveTextContent(/1[,']?900/);
    // The rule with the 3 beside the measured 33 minutes, worked out by the port.
    expect(screen.getByText(fill(X.sweet.dimorphos, { minutes: "32.8" }))).toBeInTheDocument();
  });

  it("misses when hit 32 years ahead, or by a heavier probe", async () => {
    renderWithProviders(<AsteroidPage />);
    await scene();
    choose(P.likes.early);
    expect(await screen.findByText(misses("4.7 min", "160"))).toBeInTheDocument();
    choose(P.likes.heavy);
    expect(await screen.findByText(misses("4.8 min", "360"))).toBeInTheDocument();
  });

  it("says that a small asteroid would probably shatter", async () => {
    renderWithProviders(<AsteroidPage />);
    await scene();
    const size = screen.getByRole("slider", { name: P.size });
    act(() => fireEvent.change(size, { target: { value: size.getAttribute("min") } }));
    expect(sliderText(P.size)).toMatch(/^50\b/);
    const shatters = fill(P.status.shatters, { energy: "110" });
    expect(screen.getByText((text) => text.endsWith(shatters))).toBeInTheDocument();
  });

  it("lets the asteroid come, and goes to the end when asked or when another is chosen", async () => {
    renderWithProviders(<AsteroidPage />);
    await scene();
    press(P.arrive);
    press(P.skip);
    expect(screen.getByRole("button", { name: P.arrive })).toBeInTheDocument();
    press(P.arrive);
    choose(P.likes.early);
    expect(await screen.findByRole("button", { name: P.arrive })).toBeInTheDocument();
  });

  it("sets a check case up, its whole nudge", async () => {
    renderWithProviders(<AsteroidPage />);
    await scene();
    choose(P.likes.early);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(hits("87 s", "32"))).toBeInTheDocument();
    expect(sliderText(P.years)).toMatch(/^10\b/);
  });

  it("previews the asteroid past the earth, without a control", async () => {
    renderWithProviders(<AsteroidPreview paused />);
    expect(await scene()).toHaveTextContent(fill(X.view.late, { late: "4.7 min" }));
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
