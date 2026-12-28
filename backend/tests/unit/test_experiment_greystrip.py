"""One colour, two colours (``greystrip``): the colours against CIELAB and the screen's bounds, the match worked out another way,
and every figure the page's words state."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.greystrip import CASES
from staunlabor.domain.experiments.simultaneous_colour import (
    CAR_SATURATION,
    CAR_SHARE,
    LEAST_APART,
    PEOPLE,
    PLAIN_SATURATION,
    PLAIN_SHARE,
    ROUNDS,
    WHITE,
    Setup,
    colour,
    figures,
    fullest,
    mean_of,
    name_of,
)


def lab_of(rgb: tuple[int, int, int]) -> tuple[float, float, float]:
    """A screen colour's L*, a*, b*, forward: sRGB's curve and matrix, then CIELAB."""
    r, g, b = (c / 255 / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in rgb)
    xyz = (
        0.4124 * r + 0.3576 * g + 0.1805 * b,
        0.2126 * r + 0.7152 * g + 0.0722 * b,
        0.0193 * r + 0.1192 * g + 0.9505 * b,
    )
    fx, fy, fz = (
        t ** (1 / 3) if t > (6 / 29) ** 3 else t / (3 * (6 / 29) ** 2) + 4 / 29
        for t in (v / w for v, w in zip(xyz, WHITE, strict=True))
    )
    return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)


def every_setup() -> list[Setup]:
    return [
        Setup(hue_left, hue_right, left=left, right=right, share=share)
        for hue_left in range(0, 360, 20)
        for hue_right in range(0, 360, 20)
        for left, right, share in ((0.05, 0.25, 0.0), (-0.05, -0.1, 0.0))
    ]


def test_the_screens_numbers_are_the_colours_asked_for() -> None:
    shown = figures(Setup(left=0.05, right=0.25, share=0.2))
    for part in (shown.ground_left, shown.ground_right, shown.strip_left, shown.strip_right, shown.seen_left):
        light, a, b = lab_of(part.rgb)
        # Whole numbers of 255 steps: within a unit of CIELAB.
        assert light == pytest.approx(60, abs=0.5)
        assert (a, b) == pytest.approx((part.a, part.b), abs=1)


def test_a_ground_is_the_fullest_the_screen_can_show() -> None:
    for hue in range(0, 360, 10):
        chroma = fullest(hue)
        at = [
            colour(q * chroma * math.cos(math.radians(hue)), q * chroma * math.sin(math.radians(hue)))
            for q in (1, 1.05)
        ]
        assert min(at[0].rgb) == 0 or max(at[0].rgb) == 255
        assert lab_of(at[0].rgb)[1:] == pytest.approx((at[0].a, at[0].b), abs=1.2)
        # Five per cent more is no longer the colour asked for.
        assert math.dist(lab_of(at[1].rgb), (60, at[1].a, at[1].b)) > 1


def test_no_strip_leaves_the_screens_colours() -> None:
    for s in every_setup():
        shown = figures(s)
        for strip in (shown.strip_left, shown.strip_right):
            assert lab_of(strip.rgb) == pytest.approx((60, strip.a, strip.b), abs=1.2)


def test_equal_strips_are_one_colour_and_do_not_look_it() -> None:
    shown = figures(Setup())
    assert shown.strip_left == shown.strip_right
    assert shown.strip_left.rgb == (145, 145, 145)
    # The lightness 60 is 28 % of white's light.
    light = ((60 + 16) / 116) ** 3
    assert light == pytest.approx(0.28, abs=0.005)
    assert shown.seen_left.rgb == (140, 146, 146)
    assert shown.seen_right.rgb == (147, 144, 146)
    # Without a share nothing is taken away.
    plain = figures(Setup(share=0.0))
    assert plain.seen_left == plain.strip_left
    assert plain.seen_apart == 0


def test_with_the_tint_asked_for_both_look_alike_whatever_the_grounds() -> None:
    for hue_left, hue_right, strength in ((30, 150, 1), (90, 270, 1), (0, 40, 0.3), (200, 210, 0.7)):
        for left in (-0.05, 0.0, 0.03):
            asked = figures(Setup(hue_left, hue_right, strength, left, 0.0, 0.129)).asked
            shown = figures(Setup(hue_left, hue_right, strength, left, asked, 0.129))
            assert asked - left == pytest.approx(0.129)
            assert math.dist((shown.seen_left.a, shown.seen_left.b), (shown.seen_right.a, shown.seen_right.b)) < 1e-9
            assert shown.seen_apart < 1e-9
            assert shown.strip_left.rgb != shown.strip_right.rgb or shown.apart < LEAST_APART


def test_how_far_apart_the_strips_look_is_the_distance_of_the_two_colours() -> None:
    shown = figures(Setup(right=0.05, share=0.129))
    distance = math.dist((shown.seen_left.a, shown.seen_left.b), (shown.seen_right.a, shown.seen_right.b))
    assert shown.seen_apart == pytest.approx(distance)
    assert figures(Setup()).apart == pytest.approx(120, abs=0.1)
    assert figures(Setup()).seen_apart == pytest.approx(3.2, abs=0.05)
    assert figures(Setup(share=CAR_SHARE)).seen_apart == pytest.approx(15.5, abs=0.05)


def test_the_shares_are_set_to_the_measured_saturations() -> None:
    assert (PLAIN_SATURATION, CAR_SATURATION, PEOPLE) == (0.03, 0.14, 30)
    for share, measured in ((PLAIN_SHARE, PLAIN_SATURATION), (CAR_SHARE, CAR_SATURATION)):
        shown = figures(Setup(share=share))
        assert (shown.seen_left.saturation + shown.seen_right.saturation) / 2 == pytest.approx(measured, abs=0.0005)
    assert (PLAIN_SHARE, CAR_SHARE) == (0.027, 0.129)
    shown = figures(Setup())
    assert (shown.car_left.rgb, shown.car_right.rgb) == ((123, 149, 153), (154, 141, 152))
    assert shown.car_left == figures(Setup(share=CAR_SHARE)).seen_left


def test_red_turns_a_grey_towards_turquoise_and_green_towards_pink() -> None:
    shown = figures(Setup())
    assert (shown.seen_left.hue, shown.seen_right.hue) == pytest.approx((210, 330))
    assert [name_of(h) for h in (30, 150, 210, 330)] == ["red", "green", "turquoise", "pink"]
    assert [name_of(h) for h in (0, 60, 90, 270, 300, 359)] == ["pink", "orange", "yellow", "blue", "violet", "pink"]
    # The two fullest grounds: red is the stronger one.
    assert (shown.ground_left.chroma, shown.ground_right.chroma) == pytest.approx((74.8, 63.6), abs=0.05)


def test_the_page_can_match_from_every_round() -> None:
    for left, right in ROUNDS:
        assert figures(Setup(left=left, right=right)).seen_apart > 5
        # Even a share of 0.2 can be matched on the slider.
        Setup(left=left, right=left + 0.2)


def test_the_mean_of_several_matches_carries_its_error() -> None:
    three = mean_of([0.03, 0.05, 0.10])
    assert three.share == pytest.approx(0.06)
    # The squares 9, 1 and 16 add up to 26: √(26/2) = 3.606 points, over √3.
    assert three.error == pytest.approx(math.sqrt(13 / 3) / 100)
    assert mean_of([0.04]).error is None
    with pytest.raises(ValueError, match="at least one"):
        mean_of([])


def test_what_the_page_cannot_set_is_refused() -> None:
    for wrong in (
        {"hue_left": -1.0},
        {"hue_right": 360.0},
        {"strength": 0.1},
        {"left": 0.06},
        {"right": 0.26},
        {"share": 0.21},
        {"share": math.nan},
    ):
        with pytest.raises(ValueError, match=next(iter(wrong))):
            Setup(**wrong)


def test_the_checks_hold() -> None:
    assert [case.key for case in CASES] == ["grey", "plain", "car", "opposite", "mean", "pale"]
    assert all(result.deviation <= result.tolerance for result in results("greystrip"))
    expected = {case.key: case.expected() for case in CASES}
    assert expected["grey"] == pytest.approx(144.6, abs=0.05)
    assert expected["mean"] == pytest.approx(2.08, abs=0.005)
    assert expected["pale"] == pytest.approx(4.82, abs=0.005)
