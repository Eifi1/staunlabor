/**
 * The page of the satnav's search (`experiments.routefinder`): its drawings, every equation explained; the three searches of
 * the page's trip; the through roads' speed; a street closed by the button and the goal moved by the arrow keys until no way
 * is left or another is found; the search run step by step; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RoutefinderPage, RoutefinderPreview } from "./routefinder-page";
import { useTried } from "./tried";

const R = E.routefinder;
const P = R.play;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (...lines: string[]) =>
  waitFor(() => expect(statuses()).toContain(plain(lines.join(" "))), { timeout: 60_000 });
const found = (min: string, km: string, looked: string) => fill(P.status.found, { min, km, looked });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const plan = () => screen.findByRole("group", { name: R.view_plan });
/** The table's row of one search: crossings, minutes, kilometres. */
const row = (name: string) =>
  within(screen.getByRole("cell", { name }).closest("tr") as HTMLElement)
    .getAllByRole("cell")
    .slice(1)
    .map((cell) => cell.textContent);
const START = found("11.5", "12.0", "263");
const LONGER = fill(P.status.longer, { km: "8.0" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("how the satnav reckons", () => {
  it("shows the page's route at once, draws its views and explains every equation", async () => {
    renderWithProviders(<RoutefinderPage />);
    await plan();
    expect(screen.getByRole("img", { name: R.view_chart })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    await says(START, LONGER);
    expect(row(P.methods.even)).toEqual(["263", "11.5", "12.0"]);
    expect(row(P.methods.aimed)).toEqual(["126", "11.5", "12.0"]);
    expect(row(P.methods.hasty)).toEqual(["17", "16.0", "8.0"]);
  });

  it("says when the hasty way is slower, when it is lucky, and nothing of luck where all streets are equally fast", async () => {
    renderWithProviders(<RoutefinderPage />);
    await plan();
    choose(P.methods.hasty);
    await says(found("16.0", "8.0", "17"), fill(P.status.slower, { min: "11.5" }));
    choose("50");
    await says(found("16.0", "8.0", "17"), P.status.lucky);
    choose("30");
    await says(found("16.0", "8.0", "17"));
  });

  it("goes round a closed street and back when all are opened", async () => {
    renderWithProviders(<RoutefinderPage />);
    await plan();
    expect(screen.getByRole("button", { name: P.clear })).toBeDisabled();
    press(P.block);
    await says(found("13.4", "12.0", "297"), LONGER);
    press(P.clear);
    await says(START, LONGER);
  });

  it("moves an end with the arrow keys and takes the river away", async () => {
    renderWithProviders(<RoutefinderPage />);
    await plan();
    act(() => fireEvent.keyDown(screen.getByRole("button", { name: R.scene.goal }), { key: "ArrowUp" }));
    await waitFor(() => expect(row(P.methods.hasty)[2]).toBe("8.5"));
    expect(screen.getByTestId("river")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.river })));
    expect(screen.queryByTestId("river")).toBeNull();
  });

  it("runs the aimed search crossing by crossing to its route", { timeout: 180_000 }, async () => {
    renderWithProviders(<RoutefinderPage />);
    await plan();
    choose(P.methods.aimed);
    expect(screen.getByTestId("route")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    await says(P.status.running);
    expect(screen.queryByTestId("route")).toBeNull();
    await says(found("11.5", "12.0", "126"), LONGER);
    expect(screen.getByTestId("route")).toBeInTheDocument();
  });

  it("sets up a check's trip at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<RoutefinderPage />);
    await plan();
    const cards = screen.getAllByRole("button", { name: "Set it up" });
    expect(cards).toHaveLength(6);
    act(() => fireEvent.click(cards[0]));
    await says(found("5.0", "2.5", "42"));
    act(() => fireEvent.click(cards[1]));
    await says(found("5.0", "2.5", "6"));
    act(() => fireEvent.click(cards[2]));
    await says(found("7.0", "3.5", "84"));
    act(() => fireEvent.click(cards[4]));
    await says(found("9.0", "12.0", "122"), LONGER);
  });

  it("previews the route found", async () => {
    renderWithProviders(<RoutefinderPreview paused />);
    expect(await screen.findByRole("img", { name: R.view_plan })).toBeInTheDocument();
    expect(screen.getByTestId("route")).toBeInTheDocument();
  });
});
