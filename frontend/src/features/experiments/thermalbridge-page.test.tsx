/**
 * The page of the wall with a gap, its start the real engine's (`src/test/experiments.ts`): the cut, the three bars and
 * the charts, every equation explained; 10 cm more wool against the closed gap; the steel plate's cold place; the wooden
 * post that keeps warmer than a wall without wool; water in a damp room; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThermalbridgePage, ThermalbridgePreview } from "./thermalbridge-page";

const T = E.thermalbridge;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what saves more, and the coldest place inside. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_wall });
const MORE = fill(T.play.more, { cm: "10" });

beforeEach(() => {
  mockExperiments();
});

describe("the wall with a gap in its wool", () => {
  it("draws the cut, the bars and the charts, every equation explained, the slab through the wall", async () => {
    renderWithProviders(<ThermalbridgePage />);
    await scene();
    for (const name of [T.view_help, T.view_face, T.view_loss]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(S.closing, { closing: "23.2", wool: "12.9" });
    await says(S.damp, { t: "11.4" });
    expect(screen.getByTestId("coldest")).toHaveTextContent("11.4 °C");
    expect(screen.getByTestId("help-now")).toHaveTextContent("44.9 W");
    expect(screen.getByTestId("help-closed")).toHaveTextContent("21.6 W");
    for (const line of [T.model.gap, T.model.steel, T.model.mould, T.sweet.trick, T.sweet.same])
      expect(screen.getByText(line)).toBeInTheDocument();
  });

  it("adds wool, closes the gap and goes back to the start", async () => {
    renderWithProviders(<ThermalbridgePage />);
    await scene();
    press(MORE);
    await waitFor(() => expect(sliderText(T.play.wool)).toMatch(/^20\b/));
    expect(screen.getByTestId("help-now")).toHaveTextContent("32.0 W");
    await says(S.dry, { t: "13.0" });
    press(T.play.close);
    await says(S.none, { wool: "3.7" });
    expect(screen.queryByTestId("strip")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: T.play.close })).toBeDisabled();
    press("Start again");
    await says(S.closing, { closing: "23.2", wool: "12.9" });
    setSlider(T.play.wool, "31");
    await waitFor(() => expect(screen.getByRole("button", { name: MORE })).toBeDisabled());
  });

  it("puts a steel plate of one centimetre through the wall, and a wooden post", async () => {
    renderWithProviders(<ThermalbridgePage />);
    await scene();
    pick(T.play.bridges.steel);
    await waitFor(() => expect(sliderText(T.play.width)).toMatch(/^1\b/));
    await says(S.closing, { closing: "16.0", wool: "11.1" });
    await says(S.damp, { t: "9.8" });
    pick(T.play.bridges.wood);
    await says(S.wool, { wool: "10.2", closing: "0.5" });
    // Without wool the post holds heat back better than the stones beside it.
    setSlider(T.play.wool, "0");
    await waitFor(() => expect(status()).toHaveTextContent(/the strip holds heat back better/));
  });

  it("drops water on the cold place when the room is damp", async () => {
    renderWithProviders(<ThermalbridgePage />);
    await scene();
    setSlider(T.play.humidity, "70");
    await says(S.wet, { t: "11.4" });
  });

  it("sets up the wall that Wikipedia works out, and the steel plate", async () => {
    renderWithProviders(<ThermalbridgePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.none, { wool: "23.0" });
    await says(S.dry, { t: "18.0" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.closing, { closing: "16.0", wool: "11.1" });
  });

  it("previews the wall, no controls", async () => {
    renderWithProviders(<ThermalbridgePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
