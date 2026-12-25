/**
 * The page "The big moon on the horizon" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; two moons set equal by eye, the measure laid on, the
 * mean of two tries, each picture with its own; the real moon on the horizon, high up and at a check case's setting; the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonillusionPage, MoonillusionPreview } from "./moonillusion-page";

const X = E.moonillusion;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the visitor's first, then the real moon's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const shown = () => screen.findByRole("img", { name: X.view.with });

/** Sets the upper moon and lays the measure on. */
async function set(size: number) {
  setSlider(X.run.size, size);
  await waitFor(() => expect(sliderText(X.run.size)).toMatch(new RegExp(`^${size.toFixed(1).replace(".", "\\.")}`)));
  press(X.run.tell);
}

const low = `${fill(X.play.status.low, { altitude: "0.25", width: "31.1", pct: "1.7" })} ${fill(X.play.status.squashed, { pct: "16" })}`;

beforeEach(() => {
  mockExperiments();
});

describe("the big moon on the horizon", () => {
  it("draws the night, the bare moon, the ways and the discs, every equation explained", async () => {
    renderWithProviders(<MoonillusionPage />);
    const scene = within(await shown());
    expect(scene.getByTestId("landscape")).toBeInTheDocument();
    expect(scene.queryByTestId("told")).not.toBeInTheDocument();
    expect(statuses()).toEqual([X.run.status.set, low]);
    expect(within(screen.getByRole("img", { name: X.view.moon })).getByTestId("horizon")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view.seen })).toBeInTheDocument();
    expect(screen.getByLabelText(X.view.way)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("tells how the upper moon came out, and the mean of two tries", async () => {
    renderWithProviders(<MoonillusionPage />);
    await shown();
    expect(screen.getByRole("button", { name: X.run.next })).toBeDisabled();
    expect(screen.getByRole("button", { name: X.run.clear })).toBeDisabled();
    // The first round: a lower moon of 44.
    await set(55);
    expect(statuses()[0]).toBe(`${fill(X.run.status.wide, { pct: "25.0" })} ${X.run.status.again}`);
    expect(screen.getByTestId("told")).toHaveTextContent(/125/);
    expect(screen.getByRole("button", { name: X.run.tell })).toBeDisabled();
    // The second: 48.
    press(X.run.next);
    expect(statuses()[0]).toBe(X.run.status.set);
    expect(screen.queryByTestId("told")).not.toBeInTheDocument();
    await set(54);
    const mean = fill(X.run.status.mean, { tries: "2", mean: "119" });
    expect(statuses()[0]).toBe(`${fill(X.run.status.wide, { pct: "12.5" })} ${mean}`);
    press(X.run.clear);
    expect(statuses()[0]).toBe(X.run.status.set);
    expect(screen.getByRole("button", { name: X.run.clear })).toBeDisabled();
  });

  it("keeps the empty sky's tries apart", async () => {
    renderWithProviders(<MoonillusionPage />);
    await shown();
    await set(44);
    expect(statuses()[0]).toBe(`${X.run.status.exact} ${X.run.status.again}`);
    pick(X.run.without);
    const scene = within(screen.getByRole("img", { name: X.view.without }));
    expect(scene.queryByTestId("landscape")).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(X.run.status.set);
    // The empty sky begins with the fifth round: a lower moon of 42.
    await set(31.5);
    expect(statuses()[0]).toBe(`${fill(X.run.status.narrow, { pct: "25.0" })} ${X.run.status.again}`);
  });

  it("finds the moon widest and round high in the sky, with no horizon in sight", async () => {
    renderWithProviders(<MoonillusionPage />);
    await shown();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    const top = `${fill(X.play.status.top, { width: "31.6" })} ${X.play.status.round}`;
    await waitFor(() => expect(statuses()[1]).toBe(top));
    expect(screen.queryByTestId("horizon")).not.toBeInTheDocument();
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[1]).toContain(fill(X.play.status.top, { width: "34.1" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(statuses()[1]).toBe(low));
  });

  it("previews the rising moon, no controls", async () => {
    renderWithProviders(<MoonillusionPreview paused />);
    expect(await screen.findByRole("img", { name: X.view.preview })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
