/**
 * The sunflower's spirals against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the florets and the spirals the port's
 * (held to the engine by `simulate.test.ts`): the head, its charts and every
 * equation explained; the angle by button and by slider; one set of spirals
 * numbered at the rim; the head growing, begun again and floret by floret; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SunflowerPage, SunflowerPreview } from "./sunflower-page";
import { useTried } from "./tried";

const S = E.sunflower;
const P = S.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const head = () => screen.findByRole("img", { name: S.view_head });
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";
const two = (a: number, way_a: "left" | "right", b: number, way_b: "left" | "right") =>
  fill(P.status.two, { a, way_a: P.status[way_a], b, way_b: P.status[way_b] });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the sunflower's spirals", () => {
  it("draws the head and its charts, every equation explained, 34 and 55 at the rim", async () => {
    renderWithProviders(<SunflowerPage />);
    await head();
    for (const name of [S.view_rim, S.view_room, S.view_room_close, S.view_settle, S.view_counted])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(two(34, "right", 55, "left"));
    expect(tile(S.figures.room)).toContain("84");
    expect(tile(S.figures.room)).toContain(fill(S.figures.room_note, { a: 1, b: 4 }));
    expect(tile(S.figures.turn)).toContain(fill(S.figures.turn_note, { n: "2.618" }));
  });

  it("opens gaps a fifth of a degree beside the golden angle, and three arms at a third of a turn", async () => {
    renderWithProviders(<SunflowerPage />);
    await head();
    choose(fill(S.angle_label, { angle: "137.6" }));
    await waitFor(() => expect(status()).toBe(fill(P.status.arms, { a: 34, way: P.status.right })));
    expect(tile(S.figures.room)).toContain("52");
    choose(fill(S.angle_label, { angle: "120" }));
    await waitFor(() => expect(status()).toBe(fill(P.status.arms, { a: 3, way: P.status.straight })));
    choose(fill(S.angle_label, { angle: "99.5" }));
    await waitFor(() => expect(status()).toBe(two(47, "right", 76, "left")));
    setSlider(P.angle, 137.3);
    await waitFor(() => expect(tile(S.figures.room)).toContain("58"));
  });

  it("numbers the spirals of one set round the rim", async () => {
    renderWithProviders(<SunflowerPage />);
    const drawing = await head();
    expect(within(drawing).queryByText("34")).toBeNull();
    choose("34");
    await waitFor(() => expect(within(drawing).getByText("34")).toBeInTheDocument());
    expect(drawing.querySelectorAll("text")).toHaveLength(34);
    choose("55");
    await waitFor(() => expect(drawing.querySelectorAll("text")).toHaveLength(55));
    choose(P.none);
    await waitFor(() => expect(drawing.querySelectorAll("text")).toHaveLength(0));
  });

  it("keeps drawing the one set there is when the other is gone", async () => {
    renderWithProviders(<SunflowerPage />);
    const drawing = await head();
    choose("55");
    choose(fill(S.angle_label, { angle: "120" }));
    await waitFor(() => expect(drawing.querySelectorAll("text")).toHaveLength(3));
  });

  it("begins again small, adds a floret and shows the angle it turned by", async () => {
    renderWithProviders(<SunflowerPage />);
    const drawing = await head();
    press("Start again");
    await waitFor(() => expect(within(drawing).getByText(fill(S.angle_label, { angle: "137.5" }))).toBeInTheDocument());
    // It grows from ten; one more by hand stops it.
    press("Pause");
    const florets = () =>
      Number((screen.getByRole("slider", { name: new RegExp(P.florets) }) as HTMLInputElement).value);
    const before = florets();
    expect(before).toBeGreaterThanOrEqual(10);
    expect(before).toBeLessThan(500);
    press(P.step);
    await waitFor(() => expect(florets()).toBe(before + 1));
    setSlider(P.florets, 1500);
    await waitFor(() => expect(screen.getByRole("button", { name: P.step })).toBeDisabled());
    expect(status()).toBe(two(89, "right", 144, "left"));
  });

  it("sets up the cases: the Lucas numbers' angle, then a fifth of a degree beside", async () => {
    renderWithProviders(<SunflowerPage />);
    await head();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(two(47, "right", 76, "left")));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(tile(S.figures.room)).toContain(fill(S.figures.room_note, { a: 172, b: 193 })));
  });

  it("previews the head, without the controls", async () => {
    renderWithProviders(<SunflowerPreview paused />);
    await head();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
