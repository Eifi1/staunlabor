"""The stars that are too fast (``darkmatter``): every figure the page states, and the engine against its sources.

The outermost ring of NGC 3198: 149 km/s where stars and gas alone would hold 65; 5.3 times the pull; 228 thousand
million suns inside it, where stars and gas come to 34; heavy stars that would do outside but not inside; the halo
that misses least, held to a search over every step and its mass to a sum over shells; how little the curve says about
the stars; the other law; laps, light years; the table's shape; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.darkmatter import CASES
from staunlabor.domain.experiments import darkmatter_figures
from staunlabor.domain.experiments import rotation_curve as e

pytestmark = pytest.mark.unit

PAGE = e.Model()
BEST = e.Model(mode="halo", halo_km_s=143.0, core_kpc=2.7)
#: Light years in a parsec.
LY_PC = 3.26156


def test_the_table_has_43_rings_from_the_middle_to_44_kpc():
    assert len(e.RINGS) == 43
    assert [r for r, *_ in e.RINGS] == sorted(r for r, *_ in e.RINGS)
    assert e.RINGS[0] == (0.32, 24.4, 35.9, 0.0, 63.28) and e.RINGS[-1] == (44.08, 149.0, 3.0, 47.84, 61.63)
    # 44 kpc are some 144 000 light years, a kiloparsec 3262, the galaxy 45 million off (13.8 Mpc).
    assert round(e.RINGS[-1][0] * LY_PC) == 144 and f"{1000 * LY_PC:.0f}" == "3262"
    assert round(13.8 * LY_PC) == 45


def test_far_out_the_measured_speed_hardly_changes():
    # From 10 kpc on between 146 and 157 km/s, while the distance grows more than fourfold.
    outer = [v for r, v, *_ in e.RINGS if r > 10]
    assert (min(outer), max(outer)) == (146.0, 157.0)
    assert e.RINGS[-1][0] / 10.04 > 4


def test_the_outermost_ring_goes_more_than_twice_as_fast_as_stars_and_gas_hold():
    f = darkmatter_figures(PAGE)
    assert (f.r_kpc, f.measured_km_s, f.error_km_s) == (44.08, 149.0, 3.0)
    assert f"{f.seen_km_s:.1f}" == f"{f.model_km_s:.1f}" == "64.7"
    assert f"{f.pull:.1f}" == "5.3" and f.measured_km_s / f.seen_km_s > 2
    assert f"{f.mass_gsun:.0f}" == "228" and f"{f.seen_gsun:.1f}" == "33.6"
    assert f"{f.mass_gsun / f.seen_gsun:.1f}" == "6.8" and f.halo_gsun == 0
    assert f"{f.miss:.1f}" == "27.6"
    # The gas alone holds 48, the stars alone 44.
    assert round(e.RINGS[-1][3]) == 48 and round(math.sqrt(0.5) * e.RINGS[-1][4]) == 44
    # A lap of 1.8 thousand million years.
    assert f"{f.lap_myr:.0f}" == "1818"


def test_the_weight_goes_on_growing_where_the_light_has_ended():
    at = {r: darkmatter_figures(replace(PAGE, ring=k)).mass_gsun for k, (r, *_) in enumerate(e.RINGS, start=1)}
    assert f"{at[14.05]:.0f}" == "81" and f"{at[44.08] / at[14.05]:.1f}" == "2.8"
    # SPARC's surface brightness at 14.05 kpc and in the middle, 6.42 and 1084.92 suns per square parsec.
    assert 6.42 / 1084.92 < 0.01
    # A smooth disc of the table's scale length has 94 % of its light inside that ring.
    x = 14.05 / e.DISC_KPC
    assert round(100 * (1 - (1 + x) * math.exp(-x))) == 94


def test_heavier_stars_do_outside_what_they_undo_inside():
    assert f"{e.stars_needed(43):.2f}" == "5.24"
    heavy = replace(PAGE, stars=5.2)
    f = darkmatter_figures(heavy)
    assert abs(f.model_km_s - 149) < f.error_km_s
    inner = darkmatter_figures(replace(heavy, ring=21))
    assert (inner.r_kpc, inner.measured_km_s) == (6.74, 144.0) and f"{inner.model_km_s:.0f}" == "325"
    assert f"{f.miss:.0f}" == "61"
    # No weight of the stars does it alone: at best 15 error bars off.
    least = min(e.miss(replace(PAGE, stars=k / 10)) for k in range(1, 61))
    assert 15 < least < 16


def test_the_best_halo_misses_by_about_one_error_bar():
    assert e.fit(0.5) == (143.0, 2.7)
    f = darkmatter_figures(BEST)
    assert f"{f.miss:.1f}" == "1.1" and f"{f.model_km_s:.0f}" == "151"
    assert f"{f.halo_gsun:.0f}" == "190" and f"{f.halo_gsun / f.seen_gsun:.1f}" == "5.7"
    # By the measurement alone the halo weighs 185.
    assert f"{e.mass_gsun(44.08, math.sqrt(149.0**2 - f.seen_km_s**2)):.0f}" == "185"


@pytest.mark.parametrize("stars", [0.5, 0.9])
def test_no_step_of_the_sliders_is_better_than_the_fit(stars: float):
    speed, core = e.fit(stars)
    least = e.miss(e.Model("halo", stars, speed, core))
    for v in range(100, 201, 4):
        for c in range(5, 201, 5):
            assert e.miss(e.Model("halo", stars, float(v), c / 10)) >= least


def test_a_halo_of_another_shape_fits_about_as_well():
    """Navarro, Frenk and White's, ``M ∝ ln(1 + x) − x/(1 + x)``, with a scale of 16.8 kpc and stars of 0.5."""
    far, scale = 288.0, 16.8
    total = 0.0
    for k, (r, measured, error, *_) in enumerate(e.RINGS, start=1):
        x = r / scale
        halo_squared = far**2 * (math.log(1 + x) - x / (1 + x)) / x
        total += ((math.sqrt(e.seen_squared(k, 0.5) + halo_squared) - measured) / error) ** 2
    assert f"{math.sqrt(total / 43):.1f}" == "1.2"


def test_the_curve_alone_hardly_tells_how_heavy_the_stars_are():
    # From 0.3 to 0.7 a halo can be found that misses by at most one and a half error bars or so.
    offs = {s: e.miss(e.Model("halo", s, *e.fit(s))) for s in (0.3, 0.4, 0.5, 0.6, 0.7)}
    assert max(offs.values()) < 1.55 and min(offs, key=offs.__getitem__) == 0.5
    assert e.fit(0.3) == (144.0, 1.6) and e.fit(0.7) == (144.0, 4.6)


def test_the_halo_s_speed_is_that_of_its_shells_summed():
    far, core = 143.0, 2.7
    density = far**2 / (4 * math.pi * e.G * core**2)
    for r in (1.0, 10.04, 44.08):
        n = 20_000
        step = r / n
        mass = sum(
            4 * math.pi * s * s * density / (1 + (s / core) ** 2) * step for s in ((k + 0.5) * step for k in range(n))
        )
        assert e.mass_gsun(r, e.halo_km_s(r, far, core)) == pytest.approx(mass / 1e9, rel=1e-6)


def test_at_the_core_the_halo_is_half_as_dense_as_in_the_middle_and_deep_inside_about_evenly():
    far, core = 143.0, 2.7

    def density(r: float) -> float:
        """What a thin shell at ``r`` adds to the mass, over its volume."""
        low, high = r * 0.999, r * 1.001
        shell = e.mass_gsun(high, e.halo_km_s(high, far, core)) - e.mass_gsun(low, e.halo_km_s(low, far, core))
        return shell / (4 / 3 * math.pi * (high**3 - low**3))

    middle = density(core / 100)
    assert density(core) / middle == pytest.approx(0.5, abs=0.001)
    assert density(core / 5) / middle > 0.95
    # Far out it thins with the square of the distance.
    assert density(40 * core) / density(20 * core) == pytest.approx(1 / 4, rel=0.01)


def test_the_other_law_comes_near_without_a_halo_and_has_its_own_misses():
    f = darkmatter_figures(replace(PAGE, mode="law"))
    assert f"{f.model_km_s:.0f}" == "168" and f"{f.miss:.1f}" == "3.7" and f.halo_gsun == 0
    # Where the pull is strong it is Newton's, where weak the root of pull times scale.
    assert e.law_km_s(0.01, 500.0) == pytest.approx(500.0, rel=1e-6)
    r, seen = 1e6, 10.0
    pull = (seen * 1000) ** 2 / (r * e.KPC_KM * 1000)
    weak = math.sqrt(math.sqrt(pull * e.LAW_M_S2) * r * e.KPC_KM * 1000) / 1000
    assert e.law_km_s(r, seen) == pytest.approx(weak, rel=1e-3)


def test_in_the_outermost_ring_s_lap_what_is_seen_would_come_not_half_round():
    f = darkmatter_figures(PAGE)
    assert e.turns(f.r_kpc, f.measured_km_s, f.lap_myr) == pytest.approx(1)
    assert f"{e.turns(f.r_kpc, f.seen_km_s, f.lap_myr):.2f}" == "0.43"


def test_the_inner_rings_need_no_halo_and_none_is_negative():
    assert darkmatter_figures(replace(PAGE, ring=1)).pull < 1
    for ring in range(1, 44):
        for stars in e.STARS:
            assert e.seen_squared(ring, stars) > 0


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"mode": "magic"}, "what is seen, a halo"),
        ({"stars": 0.0}, "0.1 to 6 suns"),
        ({"stars": math.nan}, "0.1 to 6 suns"),
        ({"halo_km_s": 201.0}, "0 to 200 km/s"),
        ({"core_kpc": 0.4}, "0.5 to 20 kpc"),
        ({"ring": 0}, "one of the 43"),
        ({"ring": 44}, "one of the 43"),
        ({"ring": 1.5}, "one of the 43"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        e.Model(**change)


def test_the_checks_hold_and_have_the_figures_their_words_state():
    by_hand = {case.key: case.expected() for case in CASES}
    shown = {key: f"{value:.2f}" for key, value in by_hand.items()}
    assert shown == {
        "weight": "227.54",
        "seen": "64.71",
        "core": "11.27",
        "heavy": "5.24",
        "law": "168.21",
        "missing": "184.62",
    }
    assert all(r.deviation <= r.tolerance for r in results("darkmatter"))
