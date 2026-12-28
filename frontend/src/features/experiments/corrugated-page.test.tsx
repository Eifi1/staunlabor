/**
 * The folded sheet's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation explained; the sheet
 * laid flat and folded again, the best number of walls, too few and too many, no book; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CorrugatedPage, CorrugatedPreview } from "./corrugated-page";
import { useTried } from "./tried";

const F = E.corrugated;
const S = F.play.status;
const NBSP = "\u00a0";
/** A line with its values put in. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [name, value]) => said.replace(`{{${name}}}`, value), text);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const sheet = () => screen.findByRole("img", { name: F.view_sheet });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const START = line(S.holds, { load: "500", sag: `0.82${NBSP}mm`, carries: "575", times: "115" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("a sheet of paper that carries a book", () => {
  it("draws the folded sheet, the chart and the three cuts, every equation explained", async () => {
    renderWithProviders(<CorrugatedPage />);
    expect(await sheet()).toBeInTheDocument();
    for (const name of [F.view_chart, F.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(START);
  });

  it("gives way under its own weight when laid flat, and holds again when folded", async () => {
    renderWithProviders(<CorrugatedPage />);
    await sheet();
    press(F.play.flatten);
    await says(S.own);
    expect(screen.getByRole("button", { name: F.play.best })).toBeDisabled();
    press(F.play.fold);
    await says(START);
  });

  it("finds the number of walls that carries the most", async () => {
    renderWithProviders(<CorrugatedPage />);
    await sheet();
    press(F.play.best);
    await says(line(S.holds, { load: "500", sag: `1.8${NBSP}mm`, carries: "863", times: "173" }));
    expect(screen.getByRole("button", { name: F.play.best })).toBeDisabled();
  });

  it("buckles with few walls, is crushed with many, and sags through when hardly folded", async () => {
    renderWithProviders(<CorrugatedPage />);
    await sheet();
    setSlider(F.play.walls, "6");
    await says(line(S.buckle, { load: "500", carries: "171" }));
    setSlider(F.play.walls, "80");
    await says(line(S.crush, { load: "500", carries: "325" }));
    setSlider(F.play.angle, "5");
    await says(line(S.sag, { load: "500", carries: "7.2" }));
  });

  it("holds itself with no book on it", async () => {
    renderWithProviders(<CorrugatedPage />);
    await sheet();
    setSlider(F.play.load, "0");
    const least = line(F.play.less, { least: `0.01${NBSP}mm` });
    await says(line(S.empty, { sag: least, carries: "575", times: "115" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CorrugatedPage />);
    await sheet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(line(S.empty, { sag: `1.6${NBSP}mm`, carries: "5.4", times: "1.1" }));
    act(() => fireEvent.click(buttons[4]));
    await says(line(S.crush, { load: "500", carries: "325" }));
  });

  it("previews the sheet alone, no controls", async () => {
    renderWithProviders(<CorrugatedPreview paused />);
    expect(await sheet()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
