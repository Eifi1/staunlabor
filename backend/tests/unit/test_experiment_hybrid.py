"""The picture that changes with distance: the engine against what its page states."""

from __future__ import annotations

import dataclasses
import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hybrid_image, hybrid_pictures
from staunlabor.domain.experiments.hybrid_image import Setup, contrasts, figures, gain, pictures, sensitivity

PAGE = Setup()


def test_the_page_changes_at_two_metres() -> None:
    f = figures(PAGE)
    assert f"{f.swap_m:.1f}" == "2.1" and f"{f.swap_deg:.1f}" == "2.2"
    assert f"{figures(Setup(pair='scowl_laugh')).swap_m:.1f}" == "1.9"
    assert f"{f.angle_deg:.1f}" == "9.1" and f"{f.near_share:.2f}" == "0.78"
    assert (f"{f.low_cpd:.1f}", f"{f.high_cpd:.1f}") == ("0.9", "2.6")
    far = figures(Setup(distance_m=5.0))
    assert f"{far.angle_deg:.1f}" == "0.9" and f"{far.near_share:.2f}" == "0.16"
    assert (f"{far.low_cpd:.1f}", f"{far.high_cpd:.0f}") == ("8.7", "26")
    assert (f"{far.low_sensitivity:.2f}", f"{far.high_sensitivity:.2f}") == ("0.98", "0.28")


def test_at_the_change_both_layers_have_the_same_contrast_and_nearer_the_near_one_wins() -> None:
    f = figures(PAGE)
    at = figures(Setup(distance_m=f.swap_m))
    assert at.near_share == pytest.approx(0.5, abs=1e-12) and at.contrast_far == pytest.approx(at.contrast_near)
    assert figures(Setup(distance_m=f.swap_m * 0.99)).near_share > 0.5 > figures(Setup(distance_m=2.2)).near_share


def test_twice_as_wide_changes_twice_as_far_out_at_the_same_angle() -> None:
    f = figures(PAGE)
    assert f"{figures(Setup(width_cm=16.0)).swap_m:.1f}" == "4.2"
    poster = figures(Setup(width_cm=40.0))
    assert f"{poster.swap_m:.1f}" == "10.5" and poster.swap_deg == f.swap_deg
    # A thumb at arm's length is about two degrees wide (O'Shea 1991, as Wikipedia has him).
    assert abs(f.swap_deg - 2.0) < 0.2 and abs(figures(Setup(pair="scowl_laugh")).swap_deg - 2.0) < 0.4


def test_an_eye_best_at_half_the_frequency_changes_at_half_the_distance(monkeypatch: pytest.MonkeyPatch) -> None:
    before = figures(PAGE)
    height, foot, scale, power = hybrid_image.EYE
    monkeypatch.setattr(hybrid_image, "EYE", (height, foot, 2 * scale, power))
    after = figures(PAGE)
    assert after.swap_deg == pytest.approx(2 * before.swap_deg, rel=1e-9)
    assert f"{after.swap_m:.1f}" == "1.1"


def test_the_eye_sees_best_near_eight_waves_a_degree() -> None:
    best = max((i / 100 for i in range(1, 6000)), key=sensitivity)
    assert f"{best:.1f}" == "7.9" and f"{sensitivity(best):.2f}" == "0.98"
    assert sensitivity(60.0) < 0.005 and f"{sensitivity(0.0):.2f}" == "0.05"
    assert gain(8.0, 8.0) == 0.5 and gain(16.0, 8.0) == 1 / 16 and gain(0.0, 8.0) == 1.0


def test_every_setting_changes_once() -> None:
    """At the bounds' corners the near layer stays ahead from the change to the largest angle, and behind before."""
    widest = hybrid_image.angle_deg(0.4, 0.5)
    for pair, low, high in itertools.product(hybrid_pictures.PAIRS, (4.0, 8.0, 32.0), (8.0, 24.0, 64.0)):
        setup = Setup(pair=pair, low_cut=low, high_cut=high)
        swap = figures(setup).swap_deg
        assert swap < 12
        for i in range(40):
            angle = 0.05 * (widest / 0.05) ** (i / 39)
            far, near = contrasts(setup, angle)
            assert (near >= far) == (angle >= swap), (setup, angle)


def test_a_later_cut_of_the_lines_brings_the_change_nearer() -> None:
    found = [figures(Setup(high_cut=cut)).swap_m for cut in (16.0, 24.0, 32.0, 48.0, 64.0)]
    assert found == sorted(found, reverse=True)
    paper = figures(Setup(low_cut=16.0, high_cut=48.0))
    assert f"{paper.swap_m:.1f}" == "0.9"


def test_the_pictures_are_their_layers_added_up() -> None:
    both, far, near = (pictures(Setup(distance_m=2.0, show=show)) for show in hybrid_image.SHOWS)
    for view in (0, 1):
        for at in range(0, len(both[view]), 997):
            assert both[view][at] == pytest.approx(far[view][at] + near[view][at], abs=1e-12)
    shown = figures(Setup(distance_m=2.0))
    for seen, contrast in ((far[1], shown.contrast_far), (near[1], shown.contrast_near)):
        assert abs(sum(seen)) / len(seen) < 1e-12
        assert math.sqrt(sum(v * v for v in seen) / len(seen)) == pytest.approx(contrast, rel=1e-9)


def test_the_picture_stands_the_right_way_round() -> None:
    """A transform there and back must not mirror it: the cat's ear is at the top, the fish looks left."""
    side = hybrid_pictures.SIDE
    far = pictures(Setup(show="far"))[0]
    ear, chin = far[40 * side + 60], far[250 * side + 60]
    assert ear < -0.3 and abs(chin) < 0.1
    near = pictures(Setup(show="near", high_cut=8.0))[0]
    eye = (round((1 - 0.04) * side / 2), round((1 - 0.58) * side / 2))
    assert near[eye[0] * side + eye[1]] < -0.5 and abs(near[eye[0] * side + side - eye[1]]) < 0.5


def test_without_a_cut_the_drawing_comes_back() -> None:
    drawn = hybrid_image.drawing(hybrid_pictures.PAIRS["fish_cat"][0])
    assert min(drawn) == -0.65 and max(drawn) == pytest.approx(0.65)
    far, _ = hybrid_image.powers("fish_cat")
    assert sum(far) == pytest.approx(sum(v * v for v in drawn) / len(drawn), rel=1e-9)
    assert len(far) == 182


def test_what_it_refuses() -> None:
    for change in (
        {"pair": "dog"},
        {"show": "all"},
        {"distance_m": 0.4},
        {"distance_m": math.nan},
        {"width_cm": 41.0},
        {"low_cut": 3.0},
        {"high_cut": 65.0},
    ):
        with pytest.raises(ValueError, match="is"):
            dataclasses.replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("hybrid")}
    assert set(found) == {"cut", "peak", "angle", "lines", "double", "points"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['peak'].measured:.2f}" == "0.98" and f"{found['angle'].measured:.3f}" == "0.573"
    assert f"{found['lines'].expected:.3f}" == "0.936"
    assert f"{found['points'].expected:.4f}" == f"{figures(Setup(distance_m=2.0)).contrast_near:.4f}"
