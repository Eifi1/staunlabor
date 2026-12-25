/**
 * The page of the duck's leg against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the vessels apart at the
 * start, the same way and against each other; no contact, the frost and what more blood does; the
 * start again; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CountercurrentPage, CountercurrentPreview } from "./countercurrent-page";

const X = E.countercurrent;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Every status region's words together: the frame may have one of its own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const leg = () => screen.findByRole("img", { name: X.view_leg });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  mockExperiments();
});

describe("warm feet would be costly", () => {
  it("draws the leg, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<CountercurrentPage />);
    const view = await leg();
    for (const name of [X.view_chart, X.view_loss]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.apart, { loss: "9.0" }));
    expect(within(view).getByText("40.0 °C")).toBeInTheDocument();
  });

  it("spares a part the same way and most of it against each other", async () => {
    renderWithProviders(<CountercurrentPage />);
    const view = await leg();
    pick(X.play.arrangements.same);
    await waitFor(() => expect(status()).toContain(fill(S.same, { loss: "5.2", apart: "9.0" })));
    pick(X.play.arrangements.opposite);
    const most = fill(S.opposite, { loss: "1.1", apart: "9.0", arrives: "5.0", returns: "36.4" });
    await waitFor(() => expect(status()).toContain(most));
    expect(within(view).getByText("1.4 °C")).toBeInTheDocument();
  });

  it("says when nothing crosses over, and when the foot would freeze until more blood comes", async () => {
    renderWithProviders(<CountercurrentPage />);
    await leg();
    pick(X.play.arrangements.opposite);
    setSlider(X.play.contact, "0");
    await waitFor(() => expect(status()).toContain(fill(S.none, { loss: "9.0" })));
    setSlider(X.play.contact, "3");
    setSlider(X.play.ground, "-10");
    await waitFor(() => expect(status()).toContain(S.frost.split("{{leaves}}")[1]));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(status()).toContain(fill(S.apart, { loss: "9.0" })));
    expect(sliderText(X.play.ground)).toMatch(/^0\b/);
  });

  it("sets a check case up, its arrangement and its blood", async () => {
    renderWithProviders(<CountercurrentPage />);
    await leg();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.flow)).toMatch(/^1\.0\b/));
    expect(sliderText(X.play.contact)).toMatch(/^10\.0\b/);
    expect(status()).toContain(fill(S.same, { loss: "1.2", apart: "2.5" }));
  });

  it("previews the vessels against each other, without a control", async () => {
    renderWithProviders(<CountercurrentPreview paused />);
    expect(within(await leg()).getByText("5.0 °C")).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
