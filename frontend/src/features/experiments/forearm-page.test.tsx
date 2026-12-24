/**
 * The page of the forearm as a lever against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the pull with the load, its place and the
 * muscle's; nothing to hold; the warning when the muscle would need too much way;
 * the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ForearmPage, ForearmPreview } from "./forearm-page";

const X = E.forearm;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_arm });
const start = fill(S.pull, { force: "1,039", mass: "106", joint: "917" });

beforeEach(() => {
  mockExperiments();
});

describe("ten kilos in the hand, over a hundred in the arm", () => {
  it("draws the arm and the bargain, every equation explained", async () => {
    renderWithProviders(<ForearmPage />);
    await scene();
    expect(await screen.findByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(start);
    expect(screen.getByTestId("force-load")).toHaveTextContent("98 N");
    expect(screen.getByTestId("force-muscle")).toHaveTextContent("1,039 N");
    expect(screen.getByTestId("force-joint")).toHaveTextContent("917 N");
  });

  it("pulls less for a load nearer to the elbow, and not at all for nothing", async () => {
    renderWithProviders(<ForearmPage />);
    await scene();
    typeIn(X.play.reach, "cm", "19");
    expect(screen.getByTestId("force-muscle")).toHaveTextContent("569 N");
    typeIn(X.play.load, "kg", "0");
    typeIn(X.play.arm, "kg", "0");
    expect(status()).toContain(S.nothing);
  });

  it("says when the muscle would have to shorten by more than its fibres are long", async () => {
    renderWithProviders(<ForearmPage />);
    await scene();
    typeIn(X.play.attach, "cm", "8");
    expect(screen.getByTestId("force-muscle")).toHaveTextContent("533 N");
    expect(status()).toContain(fill(S.too_far, { way: "13.7", fibre: "12.8" }));
    typeIn(X.play.attach, "cm", "7");
    expect(status()).not.toContain("12.8");
  });

  it("sets up the weightlifter of the textbook", async () => {
    renderWithProviders(<ForearmPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByTestId("force-muscle")).toHaveTextContent("1,818 N");
    expect(sliderText(X.play.angle)).toMatch(/^60\b/);
  });

  it("previews the arm, no controls", async () => {
    renderWithProviders(<ForearmPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
