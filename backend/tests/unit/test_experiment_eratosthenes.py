"""How big is the earth? The engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: Cleomedes'
fiftieth and 250,000 stadia; Syene's 6 mm of shadow in 240 BC and Alexandria's
13.1 cm, 7.11° apart, 787.7 km of ground, 39,893 km of girth, 0.3 % short; the
843 km from place to place and their 42,706 km; the stadion from 150 to 210 m;
Lugano and Hamburg on any day of the year; the reading's 5 mm; the wider the
sticks stand apart, the better; the disc's sun, 6311 km up and at another height
every season, and the third stick that gives it away, as far as the reading lets it; the rays' 1.1″; the
meridian against Wikipedia's series and its own quarter; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eratosthenes, eratosthenes_figures

pytestmark = pytest.mark.unit

PAGE = eratosthenes.Trial()
#: Lugano and Hamburg at an equinox, the third stick in Aswan.
SWISS = eratosthenes.Trial(46.005, 53.55, 1.0475, 24.0889, 0.0)
CLEOMEDES = eratosthenes.Trial(24.0, 31.2, 0.0, 53.55, 24.0, measure="stadia")


def km(metres: float | None) -> int:
    assert metres is not None
    return round(metres / 1000)


def test_a_fiftieth_of_the_circle_and_5000_stadia_make_250_000():
    f = eratosthenes_figures(CLEOMEDES)
    assert f.apart_deg == pytest.approx(7.2, rel=1e-12) and f.parts == pytest.approx(50, rel=1e-12)
    assert f.south_shadow_m == 0 and f.noon_later_min == 0
    assert f.girth_m / CLEOMEDES.stadion_m == pytest.approx(250_000, rel=1e-12)
    assert f"{100 * f.north_shadow_m:.1f}" == "12.6"


def test_in_240_bc_a_metre_s_stick_in_syene_threw_6_mm_and_in_alexandria_13_cm():
    # 23.44° now, 46.8″ a century more, 22.39 centuries back.
    assert f"{23.44 + 46.8 / 3600 * 22.39:.2f}" == "23.73" == f"{PAGE.sun_deg}"
    f = eratosthenes_figures(PAGE)
    assert round(1000 * f.south_shadow_m) == 6
    assert f"{100 * f.north_shadow_m:.1f}" == "13.1"
    assert f"{f.south_z_deg:.2f}" == "0.36" and f"{f.north_z_deg:.2f}" == "7.47"
    assert f"{f.apart_deg:.2f}" == "7.11" and f"{f.parts:.1f}" == "50.6"


def test_from_syene_and_alexandria_the_girth_is_39_893_km_0_3_percent_short():
    f = eratosthenes_figures(PAGE)
    assert f"{f.north_m / 1000:.1f}" == "787.7" and f.ground_m == f.north_m
    assert km(f.girth_m) == 39_893
    assert f"{f.meridian_m / 1000:.3f}" == "40007.863"
    assert f"{100 * f.off:.1f}" == "-0.3"
    # The disc's sun, and Alexandria's noon 12 minutes after Syene's.
    assert km(f.disc_sun_m) == 6311 and f.noon_later_min == 12


def test_the_way_from_place_to_place_is_843_km_and_gives_nearly_7_percent_too_much():
    f = eratosthenes_figures(replace(PAGE, measure="direct"))
    assert km(f.ground_m) == km(f.direct_m) == 843
    assert km(f.girth_m) == 42_706
    assert f"{100 * f.off:.1f}" == "6.7"
    # On one meridian the two ways are the same but for the flattening.
    one = eratosthenes_figures(replace(PAGE, east_deg=0.0))
    assert one.direct_m == pytest.approx(one.north_m, rel=0.004)


def test_the_stadion_decides_250_000_stadia_are_37_500_to_52_500_km():
    assert [km(250_000 * m) for m in (150, 157, 185, 210)] == [37_500, 39_250, 46_250, 52_500]
    # The meridian is as long as 250,000 stadia of 160 m.
    assert round(eratosthenes.MERIDIAN_M / 250_000) == 160
    f = eratosthenes_figures(replace(PAGE, measure="stadia", stadion_m=157.0))
    assert f.ground_m == 785_000 and km(f.girth_m) == 39_755
    assert km(eratosthenes_figures(replace(PAGE, measure="stadia")).girth_m) == 46_845


def test_the_day_drops_out_lugano_and_hamburg_give_40_041_km_all_year():
    for sun in (-23.44, 0.0, 12.3, 23.44):
        f = eratosthenes_figures(replace(SWISS, sun_deg=sun))
        assert km(f.girth_m) == 40_041 and f"{f.apart_deg:.3f}" == "7.545"
    f = eratosthenes_figures(SWISS)
    assert km(f.north_m) == 839 and km(f.direct_m) == 842
    assert f"{f.south_shadow_m:.2f}" == "1.04" and f"{f.north_shadow_m:.2f}" == "1.35"
    # At an equinox the shadow's angle is the latitude; Hamburg's noon is 4 minutes earlier.
    assert f.north_z_deg == SWISS.north_deg and round(f.noon_later_min) == -4


def test_shadows_read_to_5_mm_leave_the_girth_between_36_942_and_43_359_km():
    f = eratosthenes_figures(PAGE)
    assert km(f.girth_low_m) == 36_942 and km(f.girth_high_m) == 43_359
    assert f.girth_high_m is not None
    assert [f"{100 * (g / f.girth_m - 1):.0f}" for g in (f.girth_low_m, f.girth_high_m)] == ["-7", "9"]
    # Shadow ends blurred over 9 mm by the sun's disc, 0.533° across.
    assert round(1000 * f.blur_m) == 9
    assert f"{2 * math.degrees(math.asin(eratosthenes.SUN_RADIUS_M / eratosthenes.AU_M)):.3f}" == "0.533"
    exact = eratosthenes_figures(replace(PAGE, error_mm=0.0))
    assert exact.girth_low_m == exact.girth_m == exact.girth_high_m
    # Nothing but the shadows is needed to find the range again.
    wide = math.degrees(math.atan(f.north_shadow_m + 0.005) - math.atan(f.south_shadow_m - 0.005))
    assert f.girth_low_m == pytest.approx(f.ground_m * 360 / wide, rel=1e-12)


def test_further_apart_is_better_syene_and_hamburg_leave_under_2_percent():
    near, far = (eratosthenes_figures(replace(PAGE, north_deg=lat)) for lat in (31.1975, 53.55))
    assert near.girth_high_m is not None and far.girth_high_m is not None
    assert near.girth_high_m / near.girth_m - 1 > 0.08
    assert far.girth_high_m / far.girth_m - 1 < 0.02 and 1 - far.girth_low_m / far.girth_m < 0.02
    # A degree apart and read to 20 mm, the two shadows could be the same.
    assert eratosthenes_figures(eratosthenes.Trial(40.0, 41.0, sun_deg=5.0, error_mm=20.0)).girth_high_m is None


def test_a_near_sun_over_a_disc_throws_the_same_two_shadows_and_the_third_stick_tells():
    f = eratosthenes_figures(PAGE)
    # The disc fits both sticks, by construction.
    assert eratosthenes.disc_shadow_m(PAGE, PAGE.south_deg) == pytest.approx(f.south_shadow_m, rel=1e-12)
    assert eratosthenes.disc_shadow_m(PAGE, PAGE.north_deg) == pytest.approx(f.north_shadow_m, rel=1e-12)
    # In St Petersburg the ball throws 73.2 cm, the disc 63.7, 95 mm between them.
    assert f"{59 + 56 / 60 + 15 / 3600:.4f}" == "59.9375" == f"{PAGE.third_deg}"
    assert f"{100 * f.third_shadow_m:.1f}" == "73.2" and f"{100 * f.disc_third_m:.1f}" == "63.7"
    assert round(1000 * (f.third_shadow_m - f.disc_third_m)) == 95
    # Wrong readings of 5 mm explain at most 51 mm of them.
    assert round(1000 * f.disc_slack_m) == 51 and f.disc_fails
    # In Hamburg it is a close call: 57.3 against 52.4 cm, 49 mm, of which they explain 42.
    h = eratosthenes_figures(replace(PAGE, third_deg=53.55))
    assert f"{100 * h.third_shadow_m:.1f}" == "57.3" and f"{100 * h.disc_third_m:.1f}" == "52.4"
    assert round(1000 * (h.third_shadow_m - h.disc_third_m)) == 49 and round(1000 * h.disc_slack_m) == 42
    # Close by, the two cannot be told apart.
    close = eratosthenes_figures(replace(PAGE, third_deg=32.0))
    assert abs(close.third_shadow_m - close.disc_third_m) < 0.001 and not close.disc_fails
    # From Lugano and Hamburg at an equinox, Aswan: 44.7 against 11.4 cm.
    g = eratosthenes_figures(SWISS)
    assert f"{100 * g.third_shadow_m:.1f}" == "44.7" and f"{100 * g.disc_third_m:.1f}" == "11.4"


@pytest.mark.parametrize(
    ("third", "most_mm"), [(53.55, 5.86), (59.9375, 9.39), (24.0889, 0.0), (31.1975, 0.0), (0.0, 1.57)]
)
def test_the_disc_is_refuted_only_beyond_what_wrong_readings_explain(third: float, most_mm: float):
    # The largest error at which one straight line still runs through all three shadows, each
    # read wrong by that much: tried at every corner, without the engine's formula.
    t = replace(PAGE, third_deg=third, error_mm=0.0)
    s1, s2, s3 = (eratosthenes.shadow_m(lat - t.sun_deg) for lat in (t.south_deg, t.north_deg, third))
    a = eratosthenes.meridian_m(t.south_deg, third) / eratosthenes.meridian_m(t.south_deg, t.north_deg)

    def fits(e: float) -> bool:
        corners = [
            (1 - a) * (s1 + i * e) + a * (s2 + j * e) - (s3 + k * e) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)
        ]
        return min(corners) <= 1e-12 and max(corners) >= -1e-12

    for error_mm in (0.0, 1.0, 5.0, 5.8, 5.9, 9.3, 9.5, 20.0):
        f = eratosthenes_figures(replace(t, error_mm=error_mm))
        assert f.disc_fails is not fits(error_mm / 1000), error_mm
        assert f.disc_fails is (error_mm < most_mm), error_mm


def test_the_disc_s_sun_would_stand_at_another_height_every_season():
    heights = [km(eratosthenes_figures(replace(SWISS, sun_deg=s)).disc_sun_m) for s in (23.44, 0.0, -23.44)]
    assert heights == [5105, 2637, 505]


def test_the_sun_s_real_distance_adds_1_1_arcseconds_and_takes_under_2_km_off_the_girth():
    f = eratosthenes_figures(PAGE)
    assert f"{3600 * f.ray_spread_deg:.1f}" == "1.1"
    less = f.girth_m - eratosthenes.girth_m(f.ground_m, f.apart_deg + f.ray_spread_deg)
    assert f"{less / 1000:.1f}" == "1.7"
    # The sun's parallax of 8.794143″ at the equator's radius, by its own geometry.
    parallax = math.asin(eratosthenes.AXIS_M / eratosthenes.AU_M)
    assert 3600 * math.degrees(parallax) == pytest.approx(8.794143, rel=1e-6)


def test_the_meridian_is_wikipedia_s_quarter_and_a_degree_is_longer_towards_the_pole():
    assert eratosthenes.meridian_m(0, 90) == pytest.approx(10_001_965.729, rel=1e-10)
    assert pytest.approx(6_367_449.146, rel=1e-9) == eratosthenes.RADIUS_M
    assert km(eratosthenes.RADIUS_M) == 6367 and f"{eratosthenes.AU_M / 1e9:.1f}" == "149.6"
    assert f"{eratosthenes.FLATTENING * (2 - eratosthenes.FLATTENING):.5f}" == "0.00669"
    back = eratosthenes.meridian_m(53.55, 46.005)
    assert back == pytest.approx(-eratosthenes.meridian_m(46.005, 53.55), rel=1e-12)
    first, last = eratosthenes.meridian_m(0, 1), eratosthenes.meridian_m(64, 65)
    assert f"{first / 1000:.1f}" == "110.6" and f"{last / 1000:.1f}" == "111.5"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"third_deg": 65.1}, "up to 65° from the equator"),
        ({"south_deg": math.nan}, "up to 65° from the equator"),
        ({"north_deg": 25.0}, "at least a degree north"),
        ({"east_deg": 61.0}, "60° of longitude apart"),
        ({"sun_deg": 24.5}, "overhead up to 24°"),
        ({"error_mm": -1.0}, "within naught to 50 mm"),
        ({"measure": "miles"}, "one of north, direct, stadia"),
        ({"stadion_m": 149.0}, "150 to 210 m"),
    ],
)
def test_it_refuses_what_no_stick_can_do(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize(("ground", "apart"), [(0.0, 7.0), (800.0, 0.0), (math.inf, 7.0)])
def test_a_girth_needs_ground_and_an_angle(ground: float, apart: float):
    with pytest.raises(ValueError, match="above naught"):
        eratosthenes.girth_m(ground, apart)


def test_its_checks_hold_and_say_the_figures_of_their_words():
    found = {r.key: r for r in results("eratosthenes")}
    assert list(found) == ["cleomedes", "syene", "ground", "crow", "disc", "meridian"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [k for k, r in found.items() if r.derived] == ["syene", "disc"]
    assert found["cleomedes"].expected == 250_000
    assert f"{1000 * found['syene'].expected:.3f}" == "6.245"
    assert f"{1000 * eratosthenes_figures(PAGE).south_shadow_m:.2f}" == "6.26"
    assert km(found["ground"].expected) == 839 and km(found["crow"].expected) == 843
    assert km(found["disc"].expected) == 6316
    assert f"{eratosthenes.meridian_m(24, 31.2) / 1000:.2f}" == "797.86"
    assert km(found["meridian"].expected) == 40_008
