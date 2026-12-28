"""The ringing Earth (the page ``ringingearth``): the figures its texts state, the tones' shapes and their fading, the shape that moves west as
five tones side by side, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from datetime import date
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import ringingearth as checks
from staunlabor.domain.experiments.earth_free_oscillations import (
    MAX_DAYS,
    QUAKES,
    SPACING_UHZ,
    TONES,
    Listener,
    figures,
    left,
    legendre,
    moment,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/ringingearth"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Listener()
STILL = replace(PAGE, earth="still")


def test_the_tones_periods_are_those_the_page_names() -> None:
    said = {tone: f"{figures(replace(PAGE, tone=tone)).period_min:.0f}" for tone in TONES}
    assert said == {"football": "54", "pear": "36", "four": "26", "breathing": "20"}
    assert f"{figures(PAGE).period_min:.1f}" == "53.9"
    assert f"{figures(replace(PAGE, tone='breathing')).period_min:.1f}" == "20.5"
    # The slowest is the lowest, and a million seconds hold as many swings as it has microhertz.
    assert min(TONES, key=lambda tone: TONES[tone][1]) == "football"
    assert f"{TONES['football'][1]:.0f}" == "309"


@pytest.mark.parametrize(("tone", "seconds"), [("football", 3232), ("pear", 2134), ("four", 1545), ("breathing", 1227)])
def test_the_periods_agree_with_the_table_of_okal_and_stein(tone: str, seconds: float) -> None:
    assert 60 * figures(replace(PAGE, tone=tone)).period_min == pytest.approx(seconds, rel=1e-3)


def test_the_tones_die_away_as_the_texts_say() -> None:
    assert f"{figures(PAGE).half_days:.1f}" == "4.2"
    assert f"{24 * figures(PAGE).half_days:.0f}" == "101"
    assert f"{figures(replace(PAGE, tone='breathing')).half_days:.1f}" == "16.7"
    assert f"{1000 / TONES['breathing'][2]:.0f}" == "5319"
    assert left("football", 30) < 0.01
    assert f"{100 * left('breathing', 30):.0f}" == "29"
    for tone in TONES:
        assert left(tone, 0) == 1
        assert left(tone, figures(replace(PAGE, tone=tone)).half_days) == pytest.approx(0.5)
    # The breath outlasts the others by far.
    assert all(left("breathing", d) > left(tone, d) for d in (1, 10, 60) for tone in ("football", "pear", "four"))


def test_the_football_is_one_at_the_quake_and_opposite_and_still_on_two_rings() -> None:
    assert legendre(2, 1) == legendre(2, -1) == 1
    assert legendre(2, 0) == -0.5
    for angle in (54.7, 125.3):
        ring = math.degrees(math.acos(math.copysign(math.sqrt(1 / 3), 90 - angle)))
        assert f"{ring:.1f}" == f"{angle}"
        assert legendre(2, math.cos(math.radians(ring))) == pytest.approx(0, abs=1e-12)


@pytest.mark.parametrize("tone", list(TONES))
def test_the_degree_counts_the_lines_that_stand_still(tone: str) -> None:
    degree = TONES[tone][0]
    shape = [legendre(degree, math.cos(math.radians(angle / 10))) for angle in range(5, 1800, 10)]
    assert sum(a * b < 0 for a, b in pairwise(shape)) == degree


def test_the_breath_is_the_same_all_over_the_earth() -> None:
    places = [
        replace(PAGE, tone="breathing", lat_deg=lat, lon_deg=lon) for lat in (-90, 0, 47) for lon in (-180, 8, 96)
    ]
    assert {moment(place, 3).here for place in places} == {left("breathing", 3)}


def test_the_shape_goes_once_round_the_earth_in_sixty_hours_westward() -> None:
    assert f"{SPACING_UHZ:.2f}" == "4.62"
    hours = 1e6 / SPACING_UHZ / 3600
    assert f"{hours:.0f}" == "60"
    start = QUAKES["sumatra"][1]
    assert moment(PAGE, 0).axis_lon_deg == pytest.approx(start)
    assert moment(PAGE, hours / 24 / 4).axis_lon_deg == pytest.approx(start - 90)
    assert moment(PAGE, hours / 24).axis_lon_deg == pytest.approx(start)
    assert moment(STILL, 1).axis_lon_deg == pytest.approx(start)
    assert moment(replace(PAGE, tone="pear"), 1).axis_lon_deg == pytest.approx(start)


def test_the_moving_shape_is_five_tones_side_by_side_all_the_way_through_a_swing() -> None:
    """Not only the reach but the ground itself: five steady tones added up, with their own frequencies, second by second."""
    lat, lon = (math.radians(v) for v in QUAKES["chile"])
    listener = replace(PAGE, quake="chile")
    here, apart = math.radians(PAGE.lat_deg), math.radians(PAGE.lon_deg) - lon
    shapes = (
        lambda a: (3 * math.sin(a) ** 2 - 1) / 2,
        lambda a: 3 * math.sin(a) * math.cos(a),
        lambda a: 3 * math.cos(a) ** 2,
    )
    for days in (0.0, 0.013, 0.7, 1.9, 6.3):
        ground = 0.0
        for m in range(-2, 3):
            k = abs(m)
            a = math.factorial(2 - k) / math.factorial(2 + k) * shapes[k](lat) * shapes[k](here)
            ground += a * math.cos(2 * math.pi * (309.28 + m * SPACING_UHZ) * 1e-6 * days * 86400 + m * apart)
        now = moment(listener, days)
        assert ground * now.left == pytest.approx(now.here * now.swing, abs=1e-9)


def test_the_strength_in_zurich_swells_and_fades_and_at_a_pole_only_fades() -> None:
    assert f"{100 * abs(moment(PAGE, 1.25).here):.0f}" == "41"
    assert f"{100 * abs(moment(PAGE, 0.85).here):.0f}" == "3"
    for lat in (90.0, -90.0):
        pole = replace(PAGE, lat_deg=lat)
        shares = [moment(pole, d).here / moment(pole, d).left for d in (0, 0.3, 0.85, 1.25, 2)]
        assert max(shares) - min(shares) < 1e-12


def test_an_ear_a_million_times_faster_hears_a_day_in_a_tenth_of_a_second() -> None:
    assert f"{86400 / 1e6:.2f}" == "0.09"


def test_the_breath_of_2004_was_followed_for_three_months() -> None:
    """Rosat, Watada and Sato (EGU06-A-02505): "follow the time decay of 0S0 amplitude till the second Sumatra event on March 28th 2005"."""
    assert round((date(2005, 3, 28) - date(2004, 12, 26)).days / 30.4) == 3


def test_a_moment_is_nothing_but_the_shape_times_what_is_left() -> None:
    for tone, (degree, _, _) in TONES.items():
        still = replace(STILL, tone=tone)
        apart = math.cos(math.radians(figures(still).distance_deg))
        assert moment(still, 2).here == pytest.approx(left(tone, 2) * legendre(degree, apart))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"tone": "gong"}, "tone must be one of football, pear, four, breathing"),
        ({"quake": "moon"}, "quake must be one of sumatra, chile"),
        ({"lat_deg": 90.1}, "lat_deg must be -90 to 90"),
        ({"lat_deg": math.nan}, "lat_deg must be -90 to 90"),
        ({"lon_deg": -181}, "lon_deg must be -180 to 180"),
        ({"earth": "wobbles"}, "earth must be one of turns, still"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_it_refuses_a_day_before_the_quake_or_after_the_last_and_an_unknown_tone() -> None:
    for days in (-0.1, MAX_DAYS + 1, math.nan):
        with pytest.raises(ValueError, match="days must be 0 to 60"):
            moment(PAGE, days)
    with pytest.raises(ValueError, match="tone must be one of"):
        left("gong", 1)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("ringingearth")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["five"]
    said = {
        "slowest": "53.89",
        "breathing": "20.47",
        "half": "101.00",
        "long": "16.68",
        "turn": "60.09",
        "five": "-40.67",
    }
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == said
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in (
        "3232",
        "1227",
        "98.28 ± 5.60",
        "5579 ± 140",
        "60 ± 0.5",
        "299.97592",
        "318.46686",
        "309.28",
        "1.962",
    ):
        assert figure in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    said = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]
    words, cases = said["ringingearth"], said["checks"]["cases"]["ringingearth"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, computed, sweet = words["model"], words["computed"], words["sweet"]
    has(model["football"], "−0.5", "54.7", "125.3")
    has(model["turning"], "299.98", "318.47")
    has(model["round"], f"{SPACING_UHZ:.2f}", "60")
    has(model["pole"], "1.25", "41", "0.85", "3")
    has(computed["half"], "4.2", "16.7")
    has(computed["data"], "98", "101", "5579", "140", "5319")
    has(sweet["answer"], "309")
    has(sweet["fading"], "30", "1", "29")
    has(words["play"]["sound_hint"], "0.09")
    for tone in TONES:
        has(words["play"]["tones"][tone], f"{figures(replace(PAGE, tone=tone)).period_min:.0f}")
    has(cases["five"]["step"], "−0.155", "0.043", "0.171", "4.62", "30", "−0.407")
