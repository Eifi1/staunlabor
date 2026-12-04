/**
 * The soap film's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the film between the rings, the two
 * discs past 1.055 radii, the tear past 1.3255 and the distance it is held
 * back until then, and a new dip.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FilmPage } from "./film-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const least = (area: string, discs: string) => E.film.play.least.replace("{{area}}", area).replace("{{discs}}", discs);
const held = (area: string, discs: string) => E.film.play.held.replace("{{area}}", area).replace("{{discs}}", discs);

describe("the soap film between two rings", () => {
  it("starts with the rings a centimetre apart and the film the least area, with its equations", async () => {
    renderWithProviders(<FilmPage />);
    expect(await screen.findByRole("group", { name: E.film.view })).toBeInTheDocument();
    expect(screen.getByText(least("31.4", "157.1"))).toBeInTheDocument();
    // The distance it tears at is the page's question: held back.
    expect(screen.queryByText(E.film.figures.tear)).not.toBeInTheDocument();
    expect(legends()).toHaveLength(10);
  });

  it("is no longer the least area past 1.055 radii, and still holds", async () => {
    renderWithProviders(<FilmPage />);
    await screen.findByRole("group", { name: E.film.view });
    setSlider(E.film.play.distance, "5.2");
    expect(screen.getByText(least("155.1", "157.1"))).toBeInTheDocument();
    setSlider(E.film.play.distance, "5.4");
    expect(screen.getByText(held("160.2", "157.1"))).toBeInTheDocument();
  });

  it("tears when the ring is drawn past 6.63 cm, stays torn when pushed back, and is whole again when dipped", async () => {
    renderWithProviders(<FilmPage />);
    const ring = await screen.findByRole("slider", { name: E.film.play.ring });
    for (let i = 0; i < 5; i++) fireEvent.keyDown(ring, { key: "ArrowRight", shiftKey: true });
    for (let i = 0; i < 6; i++) fireEvent.keyDown(ring, { key: "ArrowRight" });
    expect(ring).toHaveAttribute("aria-valuenow", "6.6");
    expect(screen.queryByText(E.film.play.torn)).not.toBeInTheDocument();
    fireEvent.keyDown(ring, { key: "ArrowRight" });
    expect(screen.getByText(E.film.play.torn)).toBeInTheDocument();
    // Torn, the reader has found the distance: now it is shown.
    expect(screen.getByText(E.film.figures.tear)).toBeInTheDocument();
    fireEvent.keyDown(ring, { key: "ArrowLeft", shiftKey: true });
    expect(screen.getByText(E.film.play.torn)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: E.film.play.dip }));
    expect(screen.getByText(least("31.4", "157.1"))).toBeInTheDocument();
  });

  it("lets a finger take the ring without scrolling the page, and draws the ring to it", async () => {
    // On a phone the page scrolled under the finger and took the drag away
    // (Marcel, 2026-12-04): a touch on the handle is now the drag's alone.
    renderWithProviders(<FilmPage />);
    const ring = await screen.findByRole("slider", { name: E.film.play.ring });
    const handle = ring.querySelector("rect")!;
    expect(fireEvent.touchStart(handle)).toBe(false);
    // The drawing's centimetres a hundred pixels each, its top left at the box's.
    const view = screen.getByRole("group", { name: E.film.view });
    const [x0, y0, w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
    const box = { left: 0, top: 0, width: w * 100, height: h * 100, right: w * 100, bottom: h * 100, x: 0, y: 0 };
    vi.spyOn(view, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
    const at = (x: number) => ({ clientX: (x - x0) * 100, clientY: (0 - y0) * 100, pointerId: 1 });
    fireEvent.pointerDown(handle, at(1));
    fireEvent.pointerMove(handle, at(3));
    expect(ring).toHaveAttribute("aria-valuenow", "3");
    fireEvent.pointerMove(handle, at(4.5));
    expect(ring).toHaveAttribute("aria-valuenow", "4.5");
    fireEvent.pointerUp(handle, at(4.5));
    fireEvent.pointerMove(handle, at(2));
    expect(ring).toHaveAttribute("aria-valuenow", "4.5");
  });

  it("tears at once when the rings are made smaller than the distance allows", async () => {
    renderWithProviders(<FilmPage />);
    await screen.findByRole("group", { name: E.film.view });
    setSlider(E.film.play.distance, "4.5");
    setSlider(E.film.play.radius, "3");
    expect(screen.getByText(E.film.play.torn)).toBeInTheDocument();
  });
});
