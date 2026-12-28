/**
 * The page of falling light against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the tower, the
 * chart and the trick, every equation explained; light too blue at first, undone by the button, too red beyond it and for light that
 * climbs; a shift lost among too few rays; a lower tower, which keeps the speed within its track; the check cases' "Set it up"; the
 * hands running; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FallinglightPage, FallinglightPreview } from "./fallinglight-page";

const P = E.fallinglight;
const S = P.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(fill(line, values))),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** One of the two ways, whichever role the kit's group gives it. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const field = (label: string, unit: string) => screen.getByRole("textbox", { name: `${label} (${unit})` });
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(field(label, unit), { target: { value } });
  fireEvent.blur(field(label, unit));
};
const tower = () => screen.findByRole("img", { name: P.view_tower });
const START = { net: "2.46", more: "1,089", chance: "200" };

beforeEach(() => {
  mockExperiments();
});

describe("falling light", () => {
  it("draws the tower, the chart and the trick, every equation explained, too blue at first", async () => {
    renderWithProviders(<FallinglightPage />);
    const view = await tower();
    expect(view).toHaveTextContent(P.scene.top_sends);
    expect(view).toHaveTextContent(P.scene.foot_takes);
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_flank })).toBeInTheDocument();
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await said(S.bluer, START);
  });

  it("undoes the shift by the button, whichever way the light goes", async () => {
    renderWithProviders(<FallinglightPage />);
    await tower();
    press(P.play.undo);
    await said(S.matched_falls);
    choose(P.play.ways.climbs);
    // The absorber still moves away: that makes climbing light redder still.
    await said(S.redder, { net: "4.91", more: "2,177", chance: "200" });
    press(P.play.undo);
    await said(S.matched_climbs);
    expect(await tower()).toHaveTextContent(P.scene.foot_sends);
  });

  it("makes the light too red when the absorber moves away too fast", async () => {
    renderWithProviders(<FallinglightPage />);
    await tower();
    type(P.play.speed, "µm/s", "2");
    await said(S.redder, { net: "4.22", more: "1,869", chance: "200" });
  });

  it("loses the shift among too few rays", async () => {
    renderWithProviders(<FallinglightPage />);
    await tower();
    type(P.play.rays, P.play.million, "1");
    await said(S.hidden, { net: "2.46", more: "1,089", chance: "2,000" });
  });

  it("keeps the speed within the track of a lower tower", async () => {
    renderWithProviders(<FallinglightPage />);
    await tower();
    type(P.play.speed, "µm/s", "2");
    type(P.play.height, "m", "1");
    // 1 m is undone by 0.033 µm/s, so its track ends at 0.05; the field leaves out the noughts at the end.
    await waitFor(() => expect(field(P.play.speed, "µm/s")).toHaveValue("0.05"));
  });

  it("sets up the check case of the two clocks a third of a metre apart", async () => {
    renderWithProviders(<FallinglightPage />);
    await tower();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await said(S.hidden, { net: "0.0360", more: "16.0", chance: "200" });
  });

  it("lets the hands run on", { timeout: 180_000 }, async () => {
    renderWithProviders(<FallinglightPage />);
    const view = await tower();
    const before = view.innerHTML;
    await waitFor(() => expect(view.innerHTML).not.toBe(before), { timeout: 60_000 });
  });

  it("previews the tower, no controls", async () => {
    renderWithProviders(<FallinglightPreview paused />);
    expect(await tower()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
