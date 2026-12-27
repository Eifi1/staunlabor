/**
 * The tent peg's page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation explained;
 * the wind raised until the peg gives way, and the flatter line that holds again; no wind; the peg set square; another peg; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TentpegPage, TentpegPreview } from "./tentpeg-page";
import { forceText } from "./tentpeg-views";
import { useTried } from "./tried";

const X = E.tentpeg;
const S = X.play.status;
/** A status line with its two forces, written as the page writes them. */
const line = (text: string, pull: number, hold: number) =>
  text.replace("{{pull}}", forceText(pull, "en")).replace("{{hold}}", forceText(hold, "en"));
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the peg and the shallow line", () => {
  it("draws the peg holding, the charts and the forces, every equation explained", async () => {
    renderWithProviders(<TentpegPage />);
    expect(await scene()).toBeInTheDocument();
    // Some stand in folded parts, where a role has no accessible name: found by their label.
    for (const name of [X.view_chart, X.view_forces, X.view_lean])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(line(S.holds, 57, 75));
    expect(screen.getByTestId("peg")).toBeInTheDocument();
  });

  it("draws the peg out when the wind grows, and a flatter line holds in the same wind", async () => {
    renderWithProviders(<TentpegPage />);
    await scene();
    press(X.play.until);
    says(line(S.gives, 76, 75));
    expect(screen.getByTestId("peg-out")).toBeInTheDocument();
    act(() => void setSlider(X.play.slope, 30));
    says(line(S.holds, 62, 101));
    expect(screen.getByTestId("peg")).toBeInTheDocument();
  });

  it("has nothing to pull without wind", async () => {
    renderWithProviders(<TentpegPage />);
    await scene();
    act(() => void setSlider(X.play.wind, 0));
    says(S.calm);
    expect(screen.queryByTestId("wind")).not.toBeInTheDocument();
  });

  it("sets the peg square to the line, and changes the peg", async () => {
    renderWithProviders(<TentpegPage />);
    await scene();
    press(X.play.square);
    says(line(S.holds, 57, 172));
    expect(screen.getByRole("button", { name: X.play.square })).toBeDisabled();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.sand })));
    says(line(S.holds, 57, 76));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.short })));
    says(line(S.gives, 57, 22));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TentpegPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(line(S.holds, 60, 62));
    act(() => fireEvent.click(buttons[2]));
    says(line(S.holds, 28, 33));
  });

  it("previews the steep line drawing the peg out, no controls", async () => {
    renderWithProviders(<TentpegPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("peg-out")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
