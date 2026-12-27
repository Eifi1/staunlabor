/**
 * The tucked somersault's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the divers and the chart, every equation explained; the page's dive, which ends head first; opened too early, too late
 * and not at all before the water; stretched, feet first and with nothing to aim at; the button that finds the moment;
 * the check cases' "Set it up"; and the preview.
 *
 * The words and the numbers do not wait for the dive: they stand from the first frame on.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SomersaultPage, SomersaultPreview } from "./somersault-page";
import { useTried } from "./tried";

const M = E.somersault;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: M.view_dive });
/** One of the page's status lines is this one. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the tucked somersault", () => {
  it("draws both divers and the chart, every equation explained, the dive ending head first", async () => {
    renderWithProviders(<SomersaultPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_postures })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.head, { turns: "2.50" }));
  });

  it("falls short opened early, turns too far opened late, and meets the water folded where it is too late", async () => {
    renderWithProviders(<SomersaultPage />);
    await scene();
    setSlider(M.play.open, "0.75");
    await says(fill(S.short, { turns: "2.24", degrees: "92" }));
    setSlider(M.play.open, "0.95");
    await says(fill(S.over, { turns: "2.69", degrees: "67" }));
    setSlider(M.play.open, "1.4");
    await says(fill(S.folded, { turns: "3.67" }));
  });

  it("finds the moment to open for one somersault more where there is a little more swing", async () => {
    renderWithProviders(<SomersaultPage />);
    await scene();
    setSlider(M.play.momentum, "80");
    press(M.play.aim);
    await says(fill(S.head, { turns: "3.50" }));
  });

  it("does not manage one turn stretched, arrives feet first and has no moment to aim at", async () => {
    renderWithProviders(<SomersaultPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.drawing.straight })));
    await says(fill(S.feet, { turns: "0.99" }));
    expect(screen.getByRole("button", { name: M.play.aim })).toBeDisabled();
    // The slider's hint is the name of its "?".
    expect(screen.getByRole("button", { name: M.play.open_straight })).toBeInTheDocument();
  });

  it("sets up the check cases, the piked dive among them", async () => {
    renderWithProviders(<SomersaultPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.feet, { turns: "2.00" }));
    // At the water, where the case's numbers stand.
    expect(screen.getAllByText("1.53 s").length).toBeGreaterThan(1);
  });

  it("previews the divers in the air, no controls", async () => {
    renderWithProviders(<SomersaultPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("0.50 s")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
