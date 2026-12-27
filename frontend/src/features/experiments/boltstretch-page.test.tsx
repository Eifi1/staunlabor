/**
 * The page of the long spanner against the engine's defaults (`src/test/experiments.ts`): the scene and the trick's bars, every equation
 * explained; the bolt that holds, that the load opens, that stretches for good and that snaps, a bolt too weak for the load and a load no
 * torque is right for; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BoltstretchPage, BoltstretchPreview } from "./boltstretch-page";

const M = E.boltstretch;
const S = M.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the bolt: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(plain(fill(line, values))),
  );
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const HOLDS = { clamp: "17.3", tonnes: "1.8", load: "10.0", joint: "8.9" };

beforeEach(() => {
  mockExperiments();
});

describe("the long spanner", () => {
  it("draws the bolt, its window and the trick's bars, every equation explained, and holds", async () => {
    renderWithProviders(<BoltstretchPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_friction })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(S.holds, HOLDS);
    expect(screen.getByTestId("bolt-whole")).toBeInTheDocument();
    expect(screen.getByTestId("joint-closed")).toBeInTheDocument();
    expect(screen.queryByTestId("pipe")).not.toBeInTheDocument();
    // The same torque on six frictions: the oiled bolt gives, the driest is too loose.
    expect(screen.getAllByTestId("friction-holds")).toHaveLength(4);
    expect(screen.getByTestId("friction-gives")).toBeInTheDocument();
    expect(screen.getByTestId("friction-opens")).toBeInTheDocument();
  });

  it("stretches for good with a little more spanner, and snaps with a pipe", async () => {
    renderWithProviders(<BoltstretchPage />);
    await scene();
    setSlider(M.play.spanner_cm, "17");
    await says(S.gives, { nm: "25.5", give: "25.2", snap: "31.9" });
    expect(screen.getByTestId("bolt-drawn-out")).toBeInTheDocument();
    expect(screen.getByTestId("pipe")).toBeInTheDocument();
    setSlider(M.play.spanner_cm, "22");
    await says(S.snaps, { nm: "33.0", snap: "31.9" });
    expect(screen.getByTestId("bolt-snapped")).toBeInTheDocument();
    expect(screen.getByTestId("joint-open")).toBeInTheDocument();
  });

  it("is opened by the load when the hand is weak, and closed without a load", async () => {
    renderWithProviders(<BoltstretchPage />);
    await scene();
    setSlider(M.play.hand_n, "60");
    await says(S.opens, { nm: "9.0", least: "10.9", load: "10.0" });
    expect(screen.getByTestId("joint-open")).toBeInTheDocument();
    expect(screen.getByTestId("bolt-whole")).toBeInTheDocument();
    setSlider(M.play.load_kn, "0");
    await says(S.holds, { clamp: "6.9", tonnes: "0.70", load: "0.0", joint: "6.9" });
    expect(screen.getByTestId("joint-closed")).toBeInTheDocument();
  });

  it("says when no torque is right, and when the bolt is too weak for the load", async () => {
    renderWithProviders(<BoltstretchPage />);
    await scene();
    setSlider(M.play.hand_n, "100");
    setSlider(M.play.load_kn, "22");
    await says(S.none, { least: "23.9", give: "19.6", load: "22.0" });
    choose("4.6");
    await says(S.weak, { load: "22.0" });
    expect(screen.getByTestId("bolt-snapped")).toBeInTheDocument();
  });

  it("sets up a case over the reader's bolt", async () => {
    renderWithProviders(<BoltstretchPage />);
    await scene();
    choose("10.9");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.holds, { clamp: "19.3", tonnes: "2.0", load: "0.0", joint: "19.3" });
  });

  it("previews the pipe that snaps the bolt, no controls", async () => {
    renderWithProviders(<BoltstretchPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("bolt-snapped")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
