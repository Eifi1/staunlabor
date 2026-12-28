"""The skin as a screen (``cuttlefish_skin.py``): every figure the page's words state, and the model's limits."""

import json
import math
import re
from pathlib import Path

import pytest

from staunlabor.domain.checks.camouflage import CASES
from staunlabor.domain.experiments import cuttlefish_skin as engine
from staunlabor.domain.experiments.cuttlefish_skin import Setup, change_s, difference, figures, lab, match, moved, skin

pytestmark = pytest.mark.unit

REST = Setup()
OPEN = Setup(100.0, 100.0, 100.0)
FRONTEND = Path(__file__).parents[3] / "frontend/src"
#: Muscles round a sac: "approximately 10–15 radial muscles" in *Sepia officinalis* (Ukrow and others 2025, methods), "15–25" (Renard
#: and others 2026, introduction and discussion).
MUSCLES = ((10, 15), (15, 25))
#: "a subset of 10 active chromatophores" was timed (Renard and others 2026).
TIMED = 10


def words(part: str, key: str) -> str:
    """The page's words in German, with plain spaces."""
    text = (FRONTEND / "shared/i18n/locales/exhibits/camouflage/de-CH.json").read_text(encoding="utf-8")
    found: str = json.loads(text.replace("\u00a0", " "))["experiments"]["camouflage"][part][key]
    return found


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_page_holds_to_its_sources(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_a_dot_is_122_micrometres_across_at_rest_and_300_wide_open() -> None:
    assert [round(wide) for wide in figures(REST).wide_um] == [122, 122, 122]
    assert figures(OPEN).wide_um == pytest.approx((300, 300, 300))
    # Six times the area; half the way in area is more than half in width.
    assert (300 / figures(REST).wide_um[0]) ** 2 == pytest.approx(6)
    assert round(figures(Setup(50.0)).wide_um[0]) == 229


def test_the_dots_number_42_within_the_35_to_50_counted() -> None:
    assert engine.DOTS == (11, 11, 20)
    assert 35 <= sum(engine.DOTS) == 42 <= 50


def test_at_rest_the_dots_cover_39_per_cent_and_wide_open_95() -> None:
    assert round(100 * figures(REST).covered) == 39
    assert round(100 * figures(OPEN).covered) == 95
    # Their areas alone would be 49 and 297 per cent: they lie over each other.
    areas = [42 * math.pi * (wide / 2000) ** 2 for wide in (figures(REST).wide_um[0], 300)]
    assert [round(100 * area) for area in areas] == [49, 297]


def test_the_skin_goes_from_56_per_cent_of_the_light_to_11() -> None:
    assert round(100 * figures(REST).light) == 56
    assert round(100 * figures(OPEN).light) == 11
    assert figures(REST).light / figures(OPEN).light == pytest.approx(5, abs=0.05)


@pytest.mark.parametrize(
    ("ground", "shares", "apart", "looks", "at_rest"),
    [
        ("sand", (79, 6, 0), 0.4, "same", (13.7, "tint")),
        ("gravel", (100, 21, 71), 0.8, "same", (30.5, "lighter")),
        ("rock", (100, 98, 92), 1.0, "same", (41.4, "lighter")),
        ("weed", (100, 0, 90), 24.2, "tint", (43.7, "lighter")),
    ],
)
def test_three_grounds_are_met_and_the_green_one_is_not(ground, shares, apart, looks, at_rest) -> None:
    best = figures(match(ground))
    assert match(ground).shares == shares
    assert (round(best.difference, 1), best.looks) == (apart, looks)
    rest = figures(Setup(ground=ground))
    assert (round(rest.difference, 1), rest.looks) == at_rest


def test_no_opening_in_steps_of_five_comes_nearer_than_the_match() -> None:
    for ground, aim in engine.GROUNDS.items():
        fives = [(y, r, b) for y in range(0, 101, 5) for r in range(0, 101, 5) for b in range(0, 101, 5)]
        assert min(difference(skin(shares), aim) for shares in fives) >= figures(match(ground)).difference


def test_every_word_of_the_status_line_has_a_setting() -> None:
    assert figures(OPEN).looks == "darker"
    assert figures(Setup(100.0, 100.0, 100.0, "sand")).looks == "darker"
    assert figures(Setup(100.0, 100.0, 100.0, "rock")).looks == "same"


def test_the_skin_never_throws_back_more_green_than_red() -> None:
    """Why the weed is out of reach: every pigment lets more red through than green, more green than blue."""
    for red, green, blue in engine.PIGMENTS:
        assert red > green > blue
    now = skin(match("weed").shares)
    assert now[0] > now[1]
    assert engine.GROUNDS["weed"][1] > engine.GROUNDS["weed"][0]


def test_an_opening_takes_0_22_seconds_and_a_closing_0_30() -> None:
    assert change_s(REST, OPEN) == pytest.approx(0.2205)
    assert change_s(OPEN, REST) == pytest.approx(0.295)
    assert change_s(Setup(50.0, 0.0, 50.0), Setup(100.0, 0.0, 0.0)) == pytest.approx(0.295)
    assert change_s(REST, REST) == 0
    assert change_s(OPEN, REST) < 1


def test_the_words_about_the_muscles_and_the_ten_dots_timed() -> None:
    caption = words("sweet", "caption")
    assert f"{MUSCLES[0][0]} bis {MUSCLES[1][1]} Muskeln, je nach Quelle; gezeichnet sind 15" in caption
    assert "denselben 70 Körnern" in caption
    drawn = (FRONTEND / "features/experiments/camouflage-views.tsx").read_text(encoding="utf-8")
    assert re.findall(r"const (?:MUSCLES|GRAINS) = Array\.from\({ length: (\d+) }", drawn) == ["15", "70"]
    assert TIMED == 10 and "Teilstücken von zehn viel kleineren Punkten" in words("computed", "change")


def test_a_change_moves_the_area_evenly_and_stops_at_its_end() -> None:
    assert moved(REST, OPEN, 0.0) == REST
    half = moved(REST, OPEN, 0.2205 / 2)
    assert half.shares == pytest.approx((50, 50, 50))
    assert moved(REST, OPEN, 0.2205) == moved(REST, OPEN, 9.0) == OPEN
    # The opening is over before the closing, and the ground is the new one's.
    on_the_way = moved(Setup(0.0, 100.0, 40.0), Setup(100.0, 0.0, 40.0, "sand"), 0.25)
    assert on_the_way.yellow == 100
    assert 0 < on_the_way.red < 100
    assert (on_the_way.brown, on_the_way.ground) == (40, "sand")


def test_the_colour_is_linear_mixing_by_hand() -> None:
    """One kind alone: the free skin's light and that through the dots, share by share."""
    cover = [1 - math.exp(-n * math.pi * 0.15**2 / 6) for n in (11, 11, 20)]
    green = (
        0.8 * (1 - cover[0] + 0.62 * cover[0]) * (1 - cover[1] + 0.16 * cover[1]) * (1 - cover[2] + 0.045 * cover[2])
    )
    assert skin((0.0, 0.0, 0.0))[1] == pytest.approx(green)


def test_white_is_white_and_greys_have_no_colour() -> None:
    assert lab((1.0, 1.0, 1.0)) == pytest.approx((100, 0, 0), abs=1e-9)
    assert lab((0.3, 0.3, 0.3))[1:] == pytest.approx((0, 0), abs=1e-9)
    assert engine.JUST == 2.3


def test_what_cannot_be_is_refused() -> None:
    for wrong in (-1.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="0 to 100 per cent"):
            Setup(yellow=wrong)
    with pytest.raises(ValueError, match="the ground is one of"):
        Setup(ground="snow")
    with pytest.raises(ValueError, match="not negative"):
        moved(REST, OPEN, -0.1)
