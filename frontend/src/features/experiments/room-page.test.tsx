/**
 * The distorted room's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the two views and every equation
 * explained, the answer held until asked, the child seeming taller than the
 * adult, a rectangular room showing both as they are, the adult walked to the
 * near corner, the room distorted to the slider's end, and a check case's
 * "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RoomPage } from "./room-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const R = E.room;

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && !/\d/.test(node.textContent ?? "")) node = node.parentElement;
  return node?.textContent ?? "";
}

/** A status sentence with its numbers filled in, as the page says it. */
const said = (text: string, numbers: Record<string, string>) =>
  Object.entries(numbers).reduce((out, [name, value]) => out.replace(`{{${name}}}`, value), text);

describe("the distorted room", () => {
  it("shows the room through the peephole and from above, every equation explained", async () => {
    renderWithProviders(<RoomPage />);
    expect(await screen.findByRole("img", { name: R.view_peep })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_plan })).toBeInTheDocument();
    // The page's numbers, in the model's and the trick's words.
    expect(screen.getByText(R.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.broken)).toBeInTheDocument();
    // Six in the model, five check cases.
    expect(legends()).toHaveLength(11);
  });

  it("holds back who seems taller until asked, then says the child seems 1.60 m and the adult 1.20 m", async () => {
    renderWithProviders(<RoomPage />);
    await screen.findByRole("img", { name: R.view_peep });
    const answer = said(R.status.child_taller, { child: "1.60", adult: "1.20" });
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    expect(screen.queryByText(R.figures.child_seems)).not.toBeInTheDocument();
    // Where they really stand is no answer: 5.41 m and 2.70 m from the hole.
    expect(tile(R.figures.adult_distance)).toMatch(/5\.41/);
    expect(tile(R.figures.child_distance)).toMatch(/2\.70/);
    showAnswer();
    expect(await screen.findByText(answer)).toBeInTheDocument();
    expect(tile(R.figures.adult_seems)).toMatch(/1\.20/);
    expect(tile(R.figures.child_seems)).toMatch(/1\.60/);
    expect(tile(R.figures.child_over_adult)).toMatch(/1\.33/);
    // The room as built: twice as far, the wall turned 26.6°, the floor tilted 14.0°.
    expect(tile(R.figures.far)).toMatch(/5\.41/);
    expect(tile(R.figures.wall)).toMatch(/26\.6/);
    expect(tile(R.figures.floor)).toMatch(/14\.0/);
    expect(tile(R.figures.far_height)).toMatch(/4\.50/);
    expect(tile(R.figures.near_height)).toMatch(/2\.25/);
  });

  it("shows both as tall as they are once the room is really rectangular", async () => {
    renderWithProviders(<RoomPage />);
    await screen.findByRole("img", { name: R.view_peep });
    fireEvent.click(screen.getByRole("switch", { name: R.play.distorted }));
    await waitFor(() => expect(tile(R.figures.adult_seems)).toMatch(/1\.80/));
    expect(tile(R.figures.child_seems)).toMatch(/1\.20/);
    expect(screen.getByText(said(R.status.true, { adult: "1.80", child: "1.20" }))).toBeInTheDocument();
    expect(tile(R.figures.wall)).toMatch(/(^|\D)0\.0\s*°/);
  });

  it("lets the adult walk to the near corner and seem 2.40 m, taller than the child", async () => {
    renderWithProviders(<RoomPage />);
    await screen.findByRole("img", { name: R.view_peep });
    setSlider(R.play.adult, "4");
    await waitFor(() => expect(tile(R.figures.adult_seems)).toMatch(/2\.40/));
    expect(tile(R.figures.adult_distance)).toMatch(/2\.70/);
    expect(sliderText(R.play.adult)).toMatch(/^4\.00\b/);
  });

  it("distorts the room to the slider's end: the wall turned 36.9°, the near corner 2.00 m high", async () => {
    renderWithProviders(<RoomPage />);
    await screen.findByRole("img", { name: R.view_peep });
    setSlider(R.change.ratio, "3");
    await waitFor(() => expect(tile(R.figures.wall)).toMatch(/36\.9/));
    expect(tile(R.figures.near_height)).toMatch(/2\.00/);
    // The child in the near corner now seems 1.20 · 3/2 = 1.80 m, the adult 1.80 · 1/2 = 0.90 m.
    expect(tile(R.figures.child_seems)).toMatch(/1\.80/);
    expect(tile(R.figures.adult_seems)).toMatch(/0\.90/);
  });

  it("sets up the wall case at the slider's end, and the child case back at twice as far", async () => {
    renderWithProviders(<RoomPage />);
    await screen.findByRole("img", { name: R.view_peep });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[4]);
    await waitFor(() => expect(sliderText(R.change.ratio)).toMatch(/^3\.00\b/));
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(sliderText(R.change.ratio)).toMatch(/^2\.00\b/));
    expect(tile(R.figures.child_over_adult)).toMatch(/1\.33/);
  });
});
