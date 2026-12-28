"""The highest possible mountain: the engine against the numbers its page states and against what others reckoned and measured.

Every figure in the page's sentences is asserted here: the limits on Earth, Mars and the Moon, the stress under thirty kilometres, Everest,
Olympus Mons and Mauna Kea beside them, the bodies drawn and the size from which they are round; the refusals; the check cases.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import highestmountain_figures as figures
from staunlabor.domain.experiments.mountain_height_limit import ROCK_KG_M3, Setup, limit_km, relief_share

pytestmark = pytest.mark.unit

PAGE = Setup()
MARS, MOON, VENUS = 3.73, 1.62, 8.87
#: Heights from foot to top, km (Wikipedia, "List of tallest mountains in the Solar System"), Everest over the sea; how much of Mauna Kea
#: stands over the sea, and sea water, kg/m³.
EVEREST, OLYMPUS, MAUNA_KEA, MOONS, VENUS_TOP, IO_TOP = 8.849, 21.9, 10.2, 7.0, 6.4, 17.5
#: The same list: Olympus Mons "21.9 to 26 km" by where its foot is put, Everest 3.6 to 4.6 km from its own.
OLYMPUS_MOST, EVEREST_FROM_FOOT = 26.0, (3.6, 4.6)
#: What others give as the limit, km: Melosh, § 3.3.3, for the Earth, Mars and the Moon; OpenStax for the Earth ("10 kilometers is about the limit").
MELOSH, OPENSTAX = (8.0, 24.0, 50.0), 10.0
MAUNA_KEA_DRY, SEA_KG_M3 = 4.2, 1025.0


def test_the_limit_is_eight_kilometres_on_earth_twenty_on_mars_and_forty_six_on_the_moon():
    limits = [round(limit_km(100.0, g), 1) for g in (PAGE.gravity, MARS, MOON)]
    assert limits == [7.5, 19.9, 45.7]
    assert round(limits[0]) == 8 and round(limits[1]) == 20
    assert round(figures(replace(PAGE, gravity=MARS)).times_earth, 1) == 2.6


def test_thirty_kilometres_would_ask_four_times_what_granite_can_bear():
    stress = figures(replace(PAGE, height=30.0)).stress_mpa
    assert round(stress) == 398 and round(stress, 1) == 397.7
    assert round(stress / 100) == 4
    assert pytest.approx(795_420_000) == ROCK_KG_M3 * 9.82 * 30_000
    # One megapascal is some ten times the pressure of the air.
    assert pytest.approx(10, rel=0.02) == 1e6 / 101_325


def test_everest_and_olympus_mons_lie_a_little_above_their_limits_and_two_and_a_half_times_apart():
    assert 1 < EVEREST / limit_km(100.0, PAGE.gravity) < 1.2
    assert 1 < OLYMPUS / limit_km(100.0, MARS) < 1.15
    assert pytest.approx(2.5, abs=0.05) == OLYMPUS / EVEREST


def test_from_its_own_foot_everest_is_only_some_four_kilometres():
    assert round(sum(EVEREST_FROM_FOOT) / 2) == 4
    assert OLYMPUS < OLYMPUS_MOST
    # So foot against foot Olympus Mons is far more than two and a half times as high.
    assert OLYMPUS / EVEREST_FROM_FOOT[1] > 4


def test_melosh_and_openstax_reckon_a_little_more_than_the_page():
    ours = [limit_km(100.0, gravity) for gravity in (PAGE.gravity, MARS, MOON)]
    assert all(1 < theirs / own < 1.25 for theirs, own in zip(MELOSH, ours, strict=True))
    assert 1 < OPENSTAX / ours[0] < 1.4


def test_the_moon_venus_and_io_stay_below_theirs():
    assert limit_km(100.0, MOON) / 6 > MOONS
    assert limit_km(100.0, VENUS) > VENUS_TOP
    assert limit_km(100.0, 1.8) / 2 > IO_TOP


def test_mauna_kea_weighs_like_eight_kilometres_on_land():
    wet = MAUNA_KEA - MAUNA_KEA_DRY
    assert round(wet) == 6
    assert round(MAUNA_KEA_DRY + wet * (1 - SEA_KG_M3 / ROCK_KG_M3)) == 8


def test_twice_the_strength_is_twice_the_height():
    for gravity in (1.0, MARS, 12.0):
        assert limit_km(200.0, gravity) == pytest.approx(2 * limit_km(100.0, gravity))


def test_under_a_mountain_at_its_limit_the_stress_is_the_strength():
    for gravity in (3.73, 9.82, 12.0):
        at = Setup(limit_km(100.0, gravity), gravity)
        assert figures(at).stress_mpa == pytest.approx(100)
        assert figures(at).stands_km == pytest.approx(at.height)


def test_what_is_piled_up_over_the_limit_does_not_stand():
    assert figures(PAGE).stands_km == 3.0
    over = figures(replace(PAGE, height=20.0))
    assert over.stands_km == over.limit_km


def test_melosh_reckons_with_a_gravity_of_nine_point_two():
    gravity = 4 / 3 * math.pi * 6.6743e-11 * 5200 * 6.34e6
    assert round(gravity, 1) == 9.2
    assert round(limit_km(100.0, gravity)) == 8


def test_small_bodies_may_be_potatoes_and_large_ones_are_round():
    bumps = {radius: relief_share(radius, 10.0) for radius in (150.0, 300.0, 1000.0)}
    assert [round(share * radius) for radius, share in bumps.items()] == [65, 33, 10]
    assert bumps[150.0] > 0.4 and bumps[1000.0] < 0.01
    # On a body small enough the highest bump comes near the radius itself.
    assert relief_share(100.0, 10.0) > 0.9
    assert relief_share(100.0, 10.0) == pytest.approx(100 * relief_share(1000.0, 10.0))
    assert round(figures(replace(PAGE, strength=10.0)).round_km) == 313
    assert round(figures(PAGE).round_km) == 991
    assert relief_share(313.3, 10.0) == pytest.approx(0.1, rel=1e-3)


def test_the_potato_paper_itself_arrives_at_two_hundred_and_forty():
    # Their Eq. 8 with f = 1.1, 10 MPa and 2500 kg/m³.
    radius = math.sqrt(10e6 / (2 * math.pi / 3 * 6.6743e-11 * 2500**2 * (1.1**2 - 1)))
    assert radius / 1000 == pytest.approx(240, rel=0.05)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"height": 0.9}, "1 to 60"),
        ({"height": math.nan}, "1 to 60"),
        ({"gravity": 12.1}, "1 to 12"),
        ({"strength": 9.0}, "10 to 300"),
        ({"strength": math.inf}, "10 to 300"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_a_body_without_a_size_is_refused():
    for radius in (0.0, math.nan):
        with pytest.raises(ValueError, match="more than naught"):
            relief_share(radius, 10.0)


def test_every_check_case_holds():
    held = {r.key: r for r in results("highestmountain")}
    assert set(held) == {"granite", "moon", "olympus", "round", "thirty", "mars"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['mars'].expected:.3f} {held['thirty'].expected:.1f}" == "2.633 397.7"
