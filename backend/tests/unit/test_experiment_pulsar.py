"""The engine of the star that becomes a top against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 1350 km to
12 km, 112.5 times smaller and 12,656 times as fast; half the radius, four times
as fast, the edge twice; a core of 100 s that ends at 127 turns a second, and
one of 1000 s at 13; where a core hangs, 28 km for one of 5 s, and that one
under 7.7 s never gets to 12 km; the Crab pulsar from a core of 213.2 s, 59
turns a second at birth and 30 after 937 years, its age by its brake 1257
years; the birth period by the measured index, 19 ms; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import collapsing_star as star
from staunlabor.domain.experiments import pulsar_figures

pytestmark = pytest.mark.unit

#: The Crab pulsar's period at birth as published, ms: Lyne et al. 2015 (58 turns a second), and Kaspi and
#: Helfand 2002, quoted by Ott et al.; and Lyne et al.'s mean braking index, glitches included.
LYNE_BIRTH_MS, KASPI_BIRTH_MS, CRAB_MEAN_INDEX = 17, 19, 2.342
#: The same paper's index between two glitches.
CRAB_INDEX = 2.5


def birth_period_s(index: float) -> float:
    """The period the Crab pulsar was born with, if its brake went by ``ν̇ ∝ −ν^index`` ever since:
    ``P·(1 − (index − 1)·(Ṗ/P)·t)^(1/(index − 1))``. The page's brake is the index 3's alone, so this
    stands here, not in the engine."""
    gone = (index - 1) * star.CRAB_SLOWER / star.CRAB_PER_S * star.CRAB_AGE_A * star.YEAR_S
    return (1 - gone) ** (1 / (index - 1)) / star.CRAB_PER_S


def at(core_s: float, radius_km: float = star.STAR_KM, age_a: float = 0.0) -> star.Figures:
    return pulsar_figures(star.Setup(core_s=core_s, radius_km=radius_km, age_a=age_a))


def test_the_core_starts_at_1350_km_turning_once_in_100_s():
    page = star.Setup()
    assert (page.core_s, page.radius_km, page.age_a) == (100.0, 1350.0, 0.0)
    f = pulsar_figures(page)
    assert f.state == "core" and f.period_s == 100.0 and f.times == 1.0
    assert f.longer_ns_d is None and f.brake_age_a is None
    # Four fifths of the Moon's radius (1737 km, `lunar_recession`).
    assert f"{star.CORE_KM / 1737.15:.2f}" == "0.78"


def test_shrunk_112_5_times_it_turns_12_656_times_as_fast():
    f = at(100.0)
    assert star.CORE_KM / star.STAR_KM == 112.5
    assert f.state == "star" and f"{f.times:.0f}" == "12656"
    assert f"{f.period_s * 1000:.1f}" == "7.9" and f"{f.per_s:.0f}" == "127"
    assert f"{at(1000.0).per_s:.0f}" == "13" and f"{at(50.0).per_s:.0f}" == "253"
    # One turn in 100 s and in 50 s, Ott et al.'s cores for the pulsars seen: 4 to 8 ms here.
    assert f"{at(50.0).period_s * 1000:.0f}" == "4" and f"{f.period_s * 1000:.0f}" == "8"


def test_half_the_radius_is_four_times_as_fast_and_the_edge_twice():
    whole, half, quarter = at(100.0, 1350.0), at(100.0, 675.0), at(100.0, 337.5)
    assert half.state == "shrinking"
    assert half.per_s == pytest.approx(4 * whole.per_s) and quarter.per_s == pytest.approx(16 * whole.per_s)
    assert half.edge_km_s == pytest.approx(2 * whole.edge_km_s)
    assert quarter.edge_km_s == pytest.approx(4 * whole.edge_km_s)
    # From 85 km a second at the core's edge to 9500 at the star's.
    assert f"{whole.edge_km_s:.0f}" == "85" and f"{at(100.0).edge_km_s / 100:.0f}" == "95"


def test_the_angular_momentum_stays_on_the_way_in():
    # Half the radius asks eight times as much of a gravity four times as strong.
    wide, half = at(100.0, 1000.0), at(100.0, 500.0)
    assert half.pull_share == pytest.approx(8 / 4 * wide.pull_share, rel=1e-12)
    kept = [at(100.0, r).per_s * at(100.0, r).radius_km ** 2 for r in (1350.0, 700.0, 90.0, 12.0)]
    assert kept == pytest.approx([kept[0]] * 4, rel=1e-12)


def test_what_the_turning_asks_grows_as_one_over_the_radius():
    wide, near = at(100.0, 1200.0), at(100.0, 120.0)
    assert near.pull_share == pytest.approx(10 * wide.pull_share, rel=1e-12)
    # By hand: ω²·R against G·M/R².
    f = at(20.0, 60.0)
    omega, r = 2 * math.pi * f.per_s, 60e3
    gravity = star.GM_SUN * star.MASS_SUNS / r**2
    assert f.pull_share == pytest.approx(omega**2 * r / gravity, rel=1e-12)
    assert f.pull_share == pytest.approx(f.hang_km / 60.0, rel=1e-12)


def test_a_core_too_fast_hangs_and_never_becomes_a_neutron_star():
    f = at(5.0)
    assert f.state == "hung" and f"{f.radius_km:.0f}" == "28"
    assert f.pull_share == pytest.approx(1.0) and f.per_s == pytest.approx(f.breakup_per_s)
    assert f.longer_ns_d is None and f.brake_age_a is None
    assert at(5.0, 29.0).state == "shrinking"
    # The edge between the two: 7.7 s gets there, 7.6 s does not.
    assert at(7.7).state == "star" and at(7.6).state == "hung"
    # The fastest core of the slider hangs halfway already; its age does not count.
    assert f"{at(1.0).radius_km:.0f}" == "706" and at(1.0, age_a=900.0) == at(1.0)
    # At 12 km the limit is 1650 turns a second; with the bulge and relativity 1045 for 1833, so 941.
    assert f"{at(100.0).breakup_per_s:.0f}" == "1650"
    assert f"{at(100.0).breakup_per_s * 1045 / 1833:.0f}" == "941"


def test_a_core_of_213_s_gives_the_crab_pulsar():
    born, now = at(star.CRAB_CORE_S), at(star.CRAB_CORE_S, age_a=star.CRAB_AGE_A)
    assert star.CRAB_CORE_S == 213.2 and star.CRAB_AGE_A == 1991 - 1054 == 937
    assert f"{born.per_s:.0f}" == "59" and f"{born.period_s * 1000:.1f}" == "16.8"
    assert now.state == "braked" and f"{now.per_s:.0f}" == "30" and f"{now.period_s * 1000:.1f}" == "33.4"
    assert now.per_s == pytest.approx(star.CRAB_PER_S, rel=1e-4)
    assert f"{now.longer_ns_d:.1f}" == "36.4"
    # Its age by its brake is 320 years too great: those it would have needed to slow down to its birth.
    assert f"{now.brake_age_a:.0f}" == "1257" and f"{born.brake_age_a:.0f}" == "320"
    assert now.brake_age_a == pytest.approx(born.brake_age_a + 937, rel=1e-12)
    # The brake evens out: a core of 100 s would turn 33 times a second at that age.
    assert f"{at(100.0, age_a=937.0).per_s:.0f}" == "33"


def test_the_brake_is_the_crab_s_measured_one():
    assert pytest.approx(star.CRAB_SLOWER / star.CRAB_PER_S**3) == star.BRAKE_S
    # Stepped by hand, Ṗ = K/P, against the closed form.
    period, step = at(50.0).period_s, star.YEAR_S / 100
    for _ in range(100_000):
        half = period + star.BRAKE_S / period * step / 2
        period += star.BRAKE_S / half * step
    assert at(50.0, age_a=1000.0).period_s == pytest.approx(period, rel=1e-6)


def test_with_the_measured_index_the_crab_was_born_at_19_ms():
    assert f"{birth_period_s(3) * 1000:.1f}" == "16.8"
    assert f"{birth_period_s(CRAB_INDEX) * 1000:.0f}" == "19"
    assert f"{birth_period_s(CRAB_MEAN_INDEX) * 1000:.1f}" == "19.9"
    # Published: 17 to 19 ms; the page's 16.8 lies under both.
    assert f"{1000 / 58:.0f}" == str(LYNE_BIRTH_MS)
    assert birth_period_s(3) * 1000 < LYNE_BIRTH_MS < KASPI_BIRTH_MS
    # The page's core is the one that gives this birth period.
    assert f"{birth_period_s(3) * 112.5**2:.1f}" == "213.2"


def test_the_engine_refuses_what_the_page_cannot_be():
    for bad in (0.5, 1001.0, math.nan):
        with pytest.raises(ValueError, match="the core turns once in"):
            star.Setup(core_s=bad)
    for bad in (11.0, 1351.0, math.nan):
        with pytest.raises(ValueError, match="the core shrinks from"):
            star.Setup(radius_km=bad)
    for bad in (-1.0, 5001.0, math.nan):
        with pytest.raises(ValueError, match="years old"):
            star.Setup(radius_km=12.0, age_a=bad)
    with pytest.raises(ValueError, match="once it has formed"):
        star.Setup(radius_km=13.0, age_a=1.0)


def test_the_six_checks_hold():
    found = results("pulsar")
    assert [r.key for r in found] == ["times", "simulated", "breakup", "crab_age", "longer", "birth"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [True, False, False, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("pulsar")}
    assert f"{found['times'].expected:.0f}" == "12656"
    assert f"{found['simulated'].measured * 1000:.2f}" == "0.83"
    assert f"{found['breakup'].expected:.0f}" == f"{found['breakup'].measured:.0f}" == "1650"
    assert f"{found['crab_age'].expected:.0f}" == f"{found['crab_age'].measured:.0f}" == "1257"
    assert f"{found['longer'].measured:.1f}" == "36.4"
    assert f"{found['birth'].measured * 1000:.1f}" == "16.8"
    assert f"{found['simulated'].expected * 1000:.2f}" == "1.30" and found["longer"].expected == 38.0
    assert found["birth"].expected == KASPI_BIRTH_MS / 1000
    # 36, 4 and 11 % under their sources.
    less = {key: 1 - found[key].measured / found[key].expected for key in ("simulated", "longer", "birth")}
    assert {key: f"{100 * v:.0f}" for key, v in less.items()} == {"simulated": "36", "longer": "4", "birth": "11"}
