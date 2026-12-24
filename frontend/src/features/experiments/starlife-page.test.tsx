/**
 * The page on how long stars live against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the Sun among the
 * Pleiades; ten and forty suns, a red dwarf; the cluster's age and who still burns; ageing
 * and starting over; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StarlifePage, StarlifePreview } from "./starlife-page";

const X = E.starlife;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const myr = (n: string) => fill(P.span.myr, { n });
const gyr = (n: string) => fill(P.span.gyr, { n });
const told = (...lines: string[]) => screen.findByText(lines.join(" "));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const map = () => screen.findByRole("img", { name: X.view_map });
const burnt = (view: HTMLElement) => view.querySelectorAll('[data-part="burnt"]').length;
const last = (mass: string) => screen.findByText(fill(X.map.last, { mass }));

beforeEach(() => mockExperiments());

describe("big stars live short lives", () => {
  it("draws the cluster, the lives and the trick, every equation explained, the Sun at first", async () => {
    renderWithProviders(<StarlifePage />);
    await map();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_fuel })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(await told(fill(P.status.sun, { span: gyr("10") }), P.status.burning)).toBeInTheDocument();
    expect(await last("5.1")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.clusters.pleiades })).toBeChecked();
  });

  it("burns ten suns out in 23 million years, and says where the rule fails", async () => {
    renderWithProviders(<StarlifePage />);
    await map();
    choose(P.stars.ten);
    const ten = fill(P.status.star, { mass: "10", light: "4,400", span: myr("23") });
    expect(await told(ten, P.status.burnt)).toBeInTheDocument();
    choose(P.stars.forty);
    const forty = fill(P.status.star, { mass: "40", light: "570,000", span: myr("0.7") });
    expect(await told(forty, P.status.burnt, fill(P.status.heavy, { span: myr("4.4") }))).toBeInTheDocument();
    choose(P.stars.dwarf);
    const dwarf = fill(P.status.star, { mass: "0.2", light: "0.0057", span: gyr("352") });
    expect(await told(dwarf, P.status.burning, P.status.small)).toBeInTheDocument();
    expect(screen.getByText(P.computed_none)).toBeInTheDocument();
  });

  it("says that a heavy star burnt out by the rule still burns by the detailed calculation", async () => {
    renderWithProviders(<StarlifePage />);
    await map();
    choose(P.stars.forty);
    // From one million years on, for the three seconds until 4.4.
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    const forty = fill(P.status.star, { mass: "40", light: "570,000", span: myr("0.7") });
    const heavy = fill(P.status.heavy, { span: myr("4.4") });
    expect(await told(forty, P.status.burnt, heavy, P.status.detailed_burning)).toBeInTheDocument();
  });

  it("puts more stars out in an older cluster", async () => {
    renderWithProviders(<StarlifePage />);
    const view = await map();
    const young = burnt(view);
    expect(young).toBeGreaterThan(0);
    choose(P.clusters.m67);
    expect(await last("1.4")).toBeInTheDocument();
    expect(burnt(view)).toBeGreaterThan(young);
  });

  it("starts over with a young cluster that grows old, until the reader chooses an age", async () => {
    renderWithProviders(<StarlifePage />);
    await map();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(sliderText(P.age)).toMatch(/^[1-9]\b/));
    choose(P.clusters.hyades);
    await waitFor(() => expect(sliderText(P.age)).toMatch(/^625\b/));
    await act(() => new Promise((done) => setTimeout(done, 80)));
    expect(sliderText(P.age)).toMatch(/^625\b/);
  });

  it("sets a check case up, its star or its cluster's age", async () => {
    renderWithProviders(<StarlifePage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.mass)).toMatch(/^9(\.00)?\b/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.age)).toMatch(/^3.?750\b/));
  });

  it("previews the cluster growing old, without a control", async () => {
    renderWithProviders(<StarlifePreview paused />);
    expect(await map()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
