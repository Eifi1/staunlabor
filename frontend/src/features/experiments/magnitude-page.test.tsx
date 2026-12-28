/**
 * The page of the magnitudes against the engine's defaults (`src/test/experiments.ts`): the two quakes, the chart and the slabs, every equation
 * explained; an 8 against a 7; the swings; two equal quakes; a typed magnitude; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagnitudePage, MagnitudePreview } from "./magnitude-page";

const X = E.magnitude;
const { status, shown, first, second } = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const view = () => screen.findByRole("img", { name: X.view_energy });
const type = (name: string, value: string) => {
  const field = screen.getByRole("textbox", { name });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};

beforeEach(() => {
  mockExperiments();
});

describe("one step, thirty-two times as much", () => {
  it("draws the quakes, the chart and the slabs, every equation explained, an 8 against a 7", async () => {
    renderWithProviders(<MagnitudePage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_often })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_step })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(status.apart, { big: "8.0", small: "7.0", energy: "31.6", swing: "10" });
  });

  it("shows the swings instead of the energies", async () => {
    renderWithProviders(<MagnitudePage />);
    await view();
    act(() => fireEvent.click(screen.getByRole("radio", { name: shown.swing })));
    expect(await screen.findByRole("img", { name: X.view_swing })).toBeInTheDocument();
    expect(screen.getByText(fill(X.quake.swing, { times: "10" }))).toBeInTheDocument();
  });

  it("takes typed magnitudes: a million times from 5 to 9, and nothing between equal ones", async () => {
    renderWithProviders(<MagnitudePage />);
    await view();
    type(first, "5");
    type(second, "9");
    await says(status.apart, { big: "9.0", small: "5.0", energy: "1,000,000", swing: "10,000" });
    type(first, "9");
    await says(status.same, { big: "9.0" });
  });

  it("sets up a check case", async () => {
    renderWithProviders(<MagnitudePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The second: the USGS's 8.7 against 5.8.
    act(() => fireEvent.click(buttons[1]));
    await says(status.apart, { big: "8.7", small: "5.8", energy: "22,387", swing: "794" });
  });

  it("previews the two quakes, no controls", async () => {
    renderWithProviders(<MagnitudePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
