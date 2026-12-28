/**
 * The page of the way round the Moon and home against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * scene, the chart and the trick, every equation explained; the landing course that misses the Earth and the button that brings the ship
 * home; the other endings by the push; the free return, which needs none; a push no engine here could give; the check cases' "Set it up";
 * the ship flying; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FreereturnPage, FreereturnPreview } from "./freereturn-page";

const P = E.freereturn;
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
/** One of the two courses, whichever role the kit's group gives it. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const field = (label: string, unit: string) => screen.getByRole("textbox", { name: `${label} (${unit})` });
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(field(label, unit), { target: { value } });
  fireEvent.blur(field(label, unit));
};
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("round the Moon and home", () => {
  it("draws the way, the chart and the trick, every equation explained, and misses the Earth at first", async () => {
    renderWithProviders(<FreereturnPage />);
    const view = await scene();
    expect(view).toHaveTextContent(P.scene.turn);
    expect(plain(view.textContent ?? "")).toContain(plain(fill(P.scene.moon_height, { height: "117" })));
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_mirror })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.miss, { hours: "151.2", height: "14,541" });
  });

  it("brings the ship home by the button, which then has nothing left to do", async () => {
    renderWithProviders(<FreereturnPage />);
    await scene();
    press(P.play.home);
    await said(S.home, { hours: "154.5", angle: "6.39" });
    expect(field(P.play.push, "m/s")).toHaveValue("12.05");
    expect(screen.getByRole("button", { name: P.play.home })).toBeDisabled();
    expect(await scene()).toHaveTextContent(P.scene.push);
  });

  it("comes in too flat or too steep a few centimetres a second beside it, or strikes the Moon", async () => {
    renderWithProviders(<FreereturnPage />);
    await scene();
    const starts = (line: string) => plain(line).split("{{")[0];
    const says = (line: string) =>
      waitFor(() =>
        expect(screen.getAllByRole("status").some((el) => plain(el.textContent ?? "").startsWith(starts(line)))).toBe(
          true,
        ),
      );
    type(P.play.push, "m/s", "12");
    await says(S.shallow);
    type(P.play.push, "m/s", "12.2");
    await says(S.steep);
    type(P.play.push, "m/s", "-8");
    await says(S.moon);
    expect(await scene()).toHaveTextContent(P.scene.moon_struck);
  });

  it("needs no push on the free return", async () => {
    renderWithProviders(<FreereturnPage />);
    await scene();
    choose(P.play.courses.free);
    await said(S.home, { hours: "154.6", angle: "6.50" });
    expect(screen.getByRole("button", { name: P.play.home })).toBeDisabled();
    expect(await scene()).not.toHaveTextContent(P.scene.turn);
  });

  it("offers no push where none on the scale is enough", async () => {
    renderWithProviders(<FreereturnPage />);
    await scene();
    type(P.play.distance, "km", "356500");
    type(P.play.push_at, "h", "76");
    await waitFor(() => expect(screen.getByText(P.play.needed_none)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: P.play.home })).toBeDisabled();
  });

  it("sets up the check case of the way home after the push", async () => {
    renderWithProviders(<FreereturnPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await said(S.home, { hours: "154.5", angle: "6.39" });
  });

  it("lets the ship fly", { timeout: 180_000 }, async () => {
    renderWithProviders(<FreereturnPage />);
    const view = await scene();
    press(P.play.home);
    const before = view.innerHTML;
    await waitFor(() => expect(view.innerHTML).not.toBe(before), { timeout: 60_000 });
  });

  it("previews the way, no controls", async () => {
    renderWithProviders(<FreereturnPreview paused />);
    expect(await scene()).toHaveTextContent(P.scene.push);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
