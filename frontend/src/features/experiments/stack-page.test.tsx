/**
 * The floating ring magnets' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the stack, the chart and the
 * trick's picture, every equation explained; five ferrite rings, the top gap
 * 27.4 mm, 2.04 times the bottom one's 13.4 mm; a ring more and two less;
 * a push of 1 N, the second gap the smallest, and 20 N, every ring shut;
 * neodymium; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { checkCases } from "./checks";
import { StackPage, StackPreview } from "./stack-page";
import { useTried } from "./tried";

const S = E.stack;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const places = S.play.status.places;
/** The play's line over the sliders: which gap is the largest, and by how much. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.tagName === "P" && element.classList.contains("text-primary"))
    ?.textContent;
const spread = (large: string, largeMm: string, ratio: string, small: string, smallMm: string) =>
  fill(S.play.status.spread, { large, large_mm: largeMm, ratio, small, small_mm: smallMm });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_scene });
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the floating ring magnets", () => {
  it("draws the stack, the chart and the trick, every equation explained, the top gap 2.04 times the bottom", async () => {
    renderWithProviders(<StackPage />);
    await scene();
    expect(screen.getByRole("img", { name: S.view_chart })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, and each check case's.
    expect(checkCases("stack")).toHaveLength(5);
    expect(legends()).toHaveLength(6 + 5);
    expect(status()).toBe(spread(places.top, "27.4", "2.04", places.bottom, "13.4"));
    expect(screen.getByText(S.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(S.model.stack)).toBeInTheDocument();
  });

  it("adds a ring, then takes them off down to two, which float 29.6 mm apart", async () => {
    renderWithProviders(<StackPage />);
    await scene();
    press(S.play.add);
    await waitFor(() => expect(status()).toBe(spread(places.top, "27.6", "2.35", places.bottom, "11.8")));
    for (let k = 0; k < 4; k++) press(S.play.remove);
    await waitFor(() => expect(status()).toBe(fill(S.play.status.two, { gap: "29.6" })));
    expect(screen.getByRole("button", { name: S.play.remove })).toBeDisabled();
    press(S.play.again);
    await waitFor(() => expect(status()).toBe(spread(places.top, "27.4", "2.04", places.bottom, "13.4")));
  });

  it("pressed with 1 N the second gap is the smallest, and with 20 N every ring rests on the next", async () => {
    renderWithProviders(<StackPage />);
    await scene();
    typeIn(S.play.push, "N", "1");
    await waitFor(() => expect(status()).toBe(spread(places.top, "9.5", "1.27", fill(places.n, { n: "2" }), "7.48")));
    typeIn(S.play.push, "N", "20");
    await waitFor(() => expect(status()).toBe(S.play.status.all_shut));
  });

  it("neodymium rings float 37.6 to 60.8 mm apart", async () => {
    renderWithProviders(<StackPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: S.play.neodymium })));
    await waitFor(() => expect(status()).toBe(spread(places.top, "60.8", "1.62", places.bottom, "37.6")));
  });

  it("sets up Vokoun's two cylinders, the upper floating 15.9 mm over the lower", async () => {
    renderWithProviders(<StackPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(S.play.status.two, { gap: "15.9" })));
  });

  it("previews rings set on the rod, no controls", async () => {
    renderWithProviders(<StackPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
