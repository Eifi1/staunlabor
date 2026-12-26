/**
 * The arm that reckons backwards, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the reader's own two joints; every sentence of the status with a setting that gives it; the turn from one answer to the
 * other on faked frames; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RobotarmPage, RobotarmPreview } from "./robotarm-page";

const X = E.robotarm;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const table = () => screen.findByRole("img", { name: X.view_table });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the arm that reckons backwards", () => {
  it("opens with the reader's hand beside the cup, both drawings and every equation explained", async () => {
    renderWithProviders(<RobotarmPage />);
    expect(await table()).toBeInTheDocument();
    expect(screen.getByLabelText(X.view_trick)).toBeInTheDocument();
    // Five in the model, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.you.miss, { miss: "43.8" });
  });

  it("lets the reader find the cup by turning both joints", async () => {
    renderWithProviders(<RobotarmPage />);
    await table();
    slide(P.shoulder, 90);
    slide(P.elbow, -90);
    says(P.status.you.hit, { miss: "0.0" });
    press(P.beyond);
    pick(P.whos.you);
    says(P.status.you.far, { gap: "57.3" });
  });

  it("lets the fork hold a cup up to 2 cm outside the ring", async () => {
    renderWithProviders(<RobotarmPage />);
    await table();
    slide(P.x, 0);
    slide(P.y, 71);
    slide(P.shoulder, 90);
    slide(P.elbow, 0);
    says(P.status.you.hit, { miss: "1.0" });
    slide(P.shoulder, 0);
    says(P.status.you.miss, { miss: "99.7" });
    slide(P.y, 72.5);
    says(P.status.you.far, { gap: "2.5" });
    slide(P.y, 7.5);
    says(P.status.you.near, { gap: "2.5" });
  });

  it("gives two answers in the ring, one on its rims and none beyond", async () => {
    renderWithProviders(<RobotarmPage />);
    await table();
    pick(P.whos.arm);
    says(P.status.arm.inside, { shoulder: "90.0", elbow: "-90.0", other_shoulder: "16.3", other_elbow: "90.0" });
    press(P.rim);
    says(P.status.arm.stretched, { shoulder: "90.0" });
    press(P.beyond);
    says(P.status.arm.far, { gap: "57.3" });
    slide(P.x, 0);
    slide(P.y, 10);
    says(P.status.arm.folded, { shoulder: "90.0" });
    slide(P.y, 4);
    says(P.status.arm.near, { gap: "6.0" });
    slide(P.y, 0);
    slide(P.fore, 40);
    says(P.status.arm.centre);
  });

  it("turns from one answer to the other and stands there", async () => {
    renderWithProviders(<RobotarmPage />);
    const view = await table();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    pick(P.whos.arm);
    pick(P.sides.right);
    for (let frame = 0; frame < 100; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toContain(`${P.shoulder} 16.3°`);
    expect(plain(view.textContent)).toContain(`${P.elbow} 90.0°`);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<RobotarmPage />);
    await table();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(P.status.arm.near, { gap: "10.0" });
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("radio", { name: P.whos.you })).toBeChecked();
    says(P.status.you.miss, { miss: "22.6" });
  });

  it("previews the arm, no controls", async () => {
    renderWithProviders(<RobotarmPreview paused />);
    expect(await table()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
