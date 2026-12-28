/**
 * The page of the small ball on the big one against the engine's defaults (`src/test/experiments.ts`): the three drawings, every equation
 * explained; the drop to its end; no loss; the small ball that stops the big one; a drop too low for the roof; balls that do not climb as
 * high as they fell; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StackedballsPage, StackedballsPreview } from "./stackedballs-page";

const X = E.stackedballs;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(fill(line, values))),
  );
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A pair of bounces, whichever role the kit's group gives its button. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const START = { drop: "1.50 m", climb: "4.99 m", times: "3.3", top: "5.24 m" };
const heightOf = (ball: string) => Number(screen.getByTestId(ball).getAttribute("cy"));

beforeEach(() => {
  mockExperiments();
});

describe("the small ball on the big one", () => {
  it("holds a tennis ball on a basketball, every equation explained", async () => {
    renderWithProviders(<StackedballsPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_hits })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByTestId("own")).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.over, START);
  });

  it("drops them, and the small one ends far above its start", { timeout: 180_000 }, async () => {
    renderWithProviders(<StackedballsPage />);
    await scene();
    const [small, big] = [heightOf("small"), heightOf("big")];
    press(/^(start|run)$/i);
    await waitFor(() => expect(heightOf("small")).toBeLessThan(small - 100), { timeout: 60_000 });
    expect(heightOf("big")).toBeGreaterThan(big);
  });

  it("climbs seven times as far without loss, four times where the big ball stops", async () => {
    renderWithProviders(<StackedballsPage />);
    await scene();
    choose(X.play.springy);
    await said(S.over, { drop: "1.50 m", climb: "10.51 m", times: "7.0", top: "10.76 m" });
    press(X.play.stop);
    await said(S.over, { drop: "1.50 m", climb: "6.00 m", times: "4.0", top: "6.24 m" });
    choose(X.play.real);
    await said(S.under, { drop: "1.50 m", climb: "2.63 m", times: "1.8", top: "2.87 m", roof: "4 m" });
  });

  it("stays under the roof from one metre", async () => {
    renderWithProviders(<StackedballsPage />);
    await scene();
    setSlider(X.play.drop, 1);
    await said(S.under, { drop: "1.00 m", climb: "3.33 m", times: "3.3", top: "3.57 m", roof: "4 m" });
  });

  it("says when the small ball does not climb as high as it fell", async () => {
    renderWithProviders(<StackedballsPage />);
    await scene();
    setSlider(X.play.upper, 350);
    await said(S.lower, { drop: "1.50 m", climb: "1.37 m" });
  });

  it("takes a height typed beyond the slider back to its end", async () => {
    renderWithProviders(<StackedballsPage />);
    await scene();
    const field = screen.getByRole("textbox", { name: `${X.play.drop} (m)` });
    act(() => fireEvent.change(field, { target: { value: "77" } }));
    act(() => fireEvent.blur(field));
    await said(S.over, { drop: "2.50 m", climb: "8.32 m", times: "3.3", top: "8.56 m" });
  });

  it("sets up the check case in which the small ball takes everything", async () => {
    renderWithProviders(<StackedballsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await said(S.over, { drop: "1.50 m", climb: "6.00 m", times: "4.0", top: "6.24 m" });
  });

  it("previews the drop, no controls", async () => {
    renderWithProviders(<StackedballsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("house")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
