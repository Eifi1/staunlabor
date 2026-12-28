/**
 * The page of the fish counted by their marks against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; one more net, a lake begun anew, marks lost, a net without a mark, a count of one's own; a check
 * case's "Set it up" for the lake and for the own count; the preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import type { CapturefishRequest } from "@/shared/types/experiments";
import { CapturefishPage, CapturefishPreview } from "./capturefish-page";
import { estimate, haul } from "./simulate/capturefish";

const X = E.capturefish;
const P = X.play;
const S = X.status;
const START: CapturefishRequest = { fish: 1000, marked: 100, caught: 100, ready: 1, lost_pct: 0, seed: 22 };
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const drawn = () => screen.findByRole("img", { name: X.view });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: label });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const typed = (label: string) =>
  screen.getByRole<HTMLInputElement>("textbox", { name: label }).value.replaceAll(/\D/g, "");
const whole = (value: number) => formatNumber(value, 0, "en");
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
/** What the page must say after so many nets of a lake. */
function lineOf(setup: CapturefishRequest, nets = 1) {
  const { marked } = haul(setup, nets - 1);
  const guess = estimate(setup.marked, setup.caught, marked);
  const values = { number: whole(nets), found: whole(marked), caught: whole(setup.caught), fish: whole(guess ?? 0) };
  return `${fill(guess === null ? S.none : S.latest, values)} ${fill(S.truth, { fish: whole(setup.fish) })}`;
}

beforeEach(() => {
  mockExperiments();
});

describe("the fish counted by their marks", () => {
  it("draws the lake and the first net, whose ten marks make a thousand, every equation explained", async () => {
    renderWithProviders(<CapturefishPage />);
    expect(await drawn()).toBeInTheDocument();
    await says(lineOf(START));
    expect(lineOf(START)).toContain("10 of 100");
    expect(screen.getByRole("img", { name: X.nets.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.effort.view })).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("brings up another net, whose five marks make two thousand", async () => {
    renderWithProviders(<CapturefishPage />);
    await drawn();
    press(P.next);
    await says(lineOf(START, 2));
    expect(lineOf(START, 2)).toContain("5 of 100");
  });

  it("begins the nets anew once marks fall off or the lake changes", async () => {
    renderWithProviders(<CapturefishPage />);
    await drawn();
    press(P.next);
    setSlider(P.lost, 20);
    await says(lineOf({ ...START, lost_pct: 20 }));
    type(P.fish, "2000");
    await says(lineOf({ ...START, lost_pct: 20, fish: 2000 }));
  });

  it("marks and catches no more fish than the lake has", async () => {
    renderWithProviders(<CapturefishPage />);
    await drawn();
    type(P.marked, "500");
    type(P.fish, "200");
    await says(lineOf({ ...START, fish: 200, marked: 200 }));
    expect(typed(P.marked)).toBe("200");
  });

  it("gives no estimate for a net without a mark", async () => {
    renderWithProviders(<CapturefishPage />);
    await drawn();
    type(P.fish, "2000");
    type(P.marked, "20");
    type(P.caught, "20");
    const poor = { ...START, fish: 2000, marked: 20, caught: 20 };
    const bare = Array.from({ length: 20 }, (_, i) => i + 1).find((nets) => haul(poor, nets - 1).marked === 0) ?? 0;
    expect(bare).toBeGreaterThan(0);
    for (let nets = 1; nets < bare; nets++) press(P.next);
    await says(lineOf(poor, bare));
    expect(screen.getByText(X.figures.no_end)).toBeInTheDocument();
  });

  it("reckons with a count of the visitor's own", async () => {
    renderWithProviders(<CapturefishPage />);
    await drawn();
    type(X.own.found, "0");
    expect(await screen.findByText(X.own.no_mark)).toBeInTheDocument();
    // Fewer marked than were found again cannot be: the found ones follow.
    type(X.own.found, "10");
    type(X.own.marked, "4");
    await waitFor(() => expect(typed(X.own.found)).toBe("4"));
  });

  it("sets up a check case, the visitor's own count or the lake", async () => {
    renderWithProviders(<CapturefishPage />);
    await drawn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(typed(X.own.marked)).toBe("948"));
    expect([typed(X.own.caught), typed(X.own.found)]).toEqual(["421", "167"]);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.lost)).toMatch(/20/));
    await says(lineOf({ ...START, lost_pct: 20 }));
  });

  it("previews the nets, no controls", async () => {
    renderWithProviders(<CapturefishPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
