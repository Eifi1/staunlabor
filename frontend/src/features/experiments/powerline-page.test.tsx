/**
 * The power line's page against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained; the
 * four voltages, the dark town and what gets lost; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PowerlinePage, PowerlinePreview } from "./powerline-page";
import { useTried } from "./tried";

const P = E.powerline;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const says = (line: string) => waitFor(() => expect(screen.getByText(line)).toBeInTheDocument());
const arrives = (lost: string, share: string) => fill(P.play.status.arrives, { power: "10 MW", lost, share });
const dead = fill(P.play.status.dead, { volts: "400 V", limit: "6.73 kW", power: "10 MW" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("why the power goes so high", () => {
  it("draws the line, the loss and the rods, every equation explained, over a third lost at first", async () => {
    renderWithProviders(<PowerlinePage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(arrives("5.77 MW", "37"));
    expect(screen.getByRole("button", { name: "16 kV" })).toHaveAttribute("aria-pressed", "true");
  });

  it("leaves the town dark at the socket's voltage and loses next to nothing at 380 kV", async () => {
    renderWithProviders(<PowerlinePage />);
    await scene();
    click("400 V");
    await says(dead);
    expect(screen.getByText(P.play.band_dead)).toBeInTheDocument();
    expect(screen.getByText(P.play.dark)).toBeInTheDocument();
    expect(screen.getAllByText(P.play.never).length).toBeGreaterThan(0);
    click("110 kV");
    await says(arrives("49.6 kW", "0.49"));
    click("380 kV");
    await says(arrives("4.12 kW", "0.041"));
    expect(screen.queryByText(P.play.dark)).not.toBeInTheDocument();
  });

  it("sets up the check cases, the lamps of 1891 and the town in the dark among them", async () => {
    renderWithProviders(<PowerlinePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(P.play.status.arrives, { power: "1,000 MW", lost: "4.15 MW", share: "0.41" }));
    act(() => fireEvent.click(buttons[3]));
    await says(dead);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.play.length)).toMatch(/^175\b/));
    await says(fill(P.play.status.arrives, { power: "58 kW", lost: "3.45 kW", share: "5.6" }));
  });

  it("previews the line, no controls", async () => {
    renderWithProviders(<PowerlinePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
