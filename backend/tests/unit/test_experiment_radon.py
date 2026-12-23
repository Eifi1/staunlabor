"""The cellar's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: radon's half-life
of 3.82 days, half gone or half made; the page's cellar at 437 Bq/m³, 56 at one
air change an hour, 6089 sealed; the airing that takes as much as the decay at one
air change in five and a half days, and 7 and 1.5 of a hundred atoms left to decay
in the house; an hour's airing, 14.6 Bq/m³ after it and over 300 again ten and a
half hours later; the children, equal to the radon in a sealed cellar; the atoms
behind the becquerels; the chain's half-lives; UNSCEAR's, Finland's and Kazakhstan's
houses; the exact solution against small steps; the refusals; the checks' figures.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import decay_chain, radon_after, radon_aired, radon_figures, radon_steady

pytestmark = pytest.mark.unit

PAGE = decay_chain.Cellar()
MONTH = replace(PAGE, days=30.0)
SEALED = replace(PAGE, air_per_h=0.0)
#: LNHB's tables: uranium-238 and radium-226 in years, radon-222 in days, lead-210 in years.
URANIUM_A = 4.468e9
RADIUM_A = 1600.0
LEAD_210_A = 22.23
YEAR_D = 365.2422
#: UNSCEAR 2000, annex B, table 21: radium in the model house's ground, Bq/kg, and the
#: share of the radon that gets out of the grains.
GROUND_BQ_KG = 50.0
EMANATION = 0.2
#: The same annex, tables 22 and 23: what enters UNSCEAR's model house and Finland's masonry house, Bq/(m³·h),
#: without the outdoor air: building and ground, then the water supply, then natural gas.
ENTRY = {46: ((10, 1, 10, 4, 20), 1, 0.3), 87: ((16, 66, 4), 1, 0)}
#: The Swiss reference value (the Federal Office of Public Health): Bq/m³, averaged over a year.
REFERENCE = 300.0
#: Spotar and others 2018, figure 5, read off by eye: before the fan ran, and from ten hours on.
KAZAKH = (3750.0, 330.0)


def stepped(cellar: decay_chain.Cellar, air: decay_chain.Air, hours: float, steps: int) -> list[float]:
    """The four equations as the page writes them, by classical Runge–Kutta."""
    rates = [math.log(2) / half for half in decay_chain.HALF_LIVES_H]
    v = cellar.air_per_h

    def slope(x: list[float]) -> list[float]:
        first = cellar.inflow_bq_m3_h + v * decay_chain.OUTSIDE_BQ_M3 - (v + rates[0]) * x[0]
        return [first] + [rates[i] * x[i - 1] - (rates[i] + v) * x[i] for i in (1, 2, 3)]

    x, h = list(air), hours / steps
    for _ in range(steps):
        a = slope(x)
        b = slope([p + h / 2 * q for p, q in zip(x, a, strict=True)])
        c = slope([p + h / 2 * q for p, q in zip(x, b, strict=True)])
        d = slope([p + h * q for p, q in zip(x, c, strict=True)])
        x = [p + h / 6 * (q + 2 * r + 2 * s + t) for p, q, r, s, t in zip(x, a, b, c, d, strict=True)]
    return x


def test_the_page_s_cellar_climbs_to_437_becquerels():
    start, end = radon_figures(PAGE), radon_figures(MONTH)
    assert (start.radon, start.polonium, start.decays) == (10.0, 0.0, 10.0)
    assert f"{start.final:.0f}" == f"{end.radon:.0f}" == "437"
    assert end.radon > REFERENCE
    assert f"{start.half_way_h:.1f}" == "6.4"
    # Two thousand decays a second in a cubic metre with the children, 208 million radon atoms.
    assert f"{end.decays:.0f}" == "2056" and f"{end.atoms_m3 / 1e6:.0f}" == "208"


def test_the_inflow_of_both_houses_holds_a_little_radon_from_the_water():
    for total, (solid, water, gas) in ENTRY.items():
        assert round(sum(solid) + water + gas) == total
        assert 0 < water / total < 0.03


def test_airing_beats_the_decay():
    levels = {v: radon_figures(replace(MONTH, air_per_h=v)) for v in (0.05, 0.1, 0.2, 0.5, 1.0)}
    assert [f"{f.radon:.0f}" for f in levels.values()] == ["808", "437", "231", "100", "56"]
    # Of a hundred atoms that come in, so many fall apart in the house; the others leave as gas.
    assert [f"{100 * f.decays_here:.1f}" for f in levels.values()] == ["13.1", "7.0", "3.6", "1.5", "0.7"]
    # As much is aired out as falls apart at one air change in 132 hours, five and a half days.
    even = 1 / (math.log(2) / decay_chain.HALF_LIVES_H[0])
    assert f"{even:.0f}" == "132" and f"{even / 24:.1f}" == "5.5"
    assert radon_figures(replace(PAGE, air_per_h=1 / even)).decays_here == pytest.approx(0.5)


def test_a_sealed_cellar_fills_for_a_month():
    f = radon_figures(replace(SEALED, days=30.0))
    assert f"{f.final:.0f}" == "6089" and f"{100 * f.radon / f.final:.1f}" == "99.6"
    assert f"{f.half_way_h / 24:.2f}" == "3.82"
    assert f"{f.final / radon_figures(PAGE).final:.0f}" == "14"
    assert f"{f.final / radon_figures(replace(PAGE, air_per_h=1.0)).final:.0f}" == "110"
    # Half of what is still missing comes in every 3.82 days.
    halves = [radon_figures(replace(SEALED, days=3.8232 * k)).radon for k in range(5)]
    gaps = [f.final - level for level in halves]
    assert [b / a for a, b in itertools.pairwise(gaps)] == pytest.approx([0.5] * 4)


def test_in_a_sealed_cellar_every_station_decays_as_often_as_the_radon():
    full = radon_steady(SEALED)
    assert full == pytest.approx([full[0]] * 4, rel=1e-12)
    # After three hours the last of them is well on its way, not there: 93 beside 146.
    early = radon_figures(replace(SEALED, days=0.125))
    assert (f"{early.radon:.0f}", f"{early.bismuth:.0f}") == ("146", "93")
    # Aired once an hour, part of them leave before their turn.
    aired = radon_figures(replace(MONTH, air_per_h=1.0))
    shares = [100 * a / aired.radon for a in (aired.polonium, aired.lead, aired.bismuth)]
    assert [f"{share:.0f}" for share in shares] == ["93", "57", "38"]
    # As UNSCEAR weights them (§122): 0.53 of the balance here, 0.4 typical in measured rooms.
    weighted = 0.105 * aired.polonium + 0.515 * aired.lead + 0.380 * aired.bismuth
    assert f"{weighted / aired.radon:.2f}" == "0.53"


def test_an_hour_s_airing_is_gone_by_the_next_morning():
    before = radon_steady(PAGE)
    fresh = radon_aired(PAGE, before)
    assert f"{fresh[0]:.1f}" == "14.6" and decay_chain.OPEN_PER_H == 10.0
    assert radon_after(PAGE, fresh, 10.4)[0] < REFERENCE < radon_after(PAGE, fresh, 10.5)[0]
    # One airing a day, from the level it settles at: that day's average stays just under the reference.
    course = [radon_after(PAGE, fresh, 23.0 * k / 2300)[0] for k in range(2301)]
    hour = [radon_after(replace(PAGE, air_per_h=10.0), before, k / 100)[0] for k in range(101)]
    assert (23 * sum(course) / 2301 + sum(hour) / 101) / 24 < REFERENCE


def test_becquerels_are_few_atoms_and_the_uranium_behind_them_many():
    # 300 Bq/m³: 143 million radon atoms in a cubic metre of air, one in a hundred thousand million million.
    atoms = REFERENCE * decay_chain.HALF_LIVES_H[0] * 3600 / math.log(2)
    assert f"{atoms / 1e6:.0f}" == "143"
    molecules = 101_325 / (1.380649e-23 * 293.15)
    assert molecules / atoms == pytest.approx(1.75e17, rel=0.01)
    # A litre of such air: one decay of radon in three seconds.
    assert f"{1000 / REFERENCE:.0f}" == "3"
    # In balance the stocks are as the half-lives: 430 thousand million of uranium for one of radon.
    assert f"{URANIUM_A * YEAR_D / 3.8232 / 1e9:.0f}" == "427"
    assert f"{RADIUM_A * YEAR_D / 3.8232:.0f}" == "152853"


def test_a_kilogram_of_the_model_house_s_ground_lets_ten_radon_atoms_go_a_second():
    assert f"{GROUND_BQ_KG * EMANATION:.0f}" == "10"


def test_the_chain_s_half_lives_are_the_evaluated_ones():
    radon, polonium, lead, bismuth = decay_chain.HALF_LIVES_H
    assert radon / 24 == pytest.approx(3.8232)
    assert [f"{60 * h:.1f}" for h in (polonium, lead, bismuth)] == ["3.1", "26.9", "19.8"]
    # Lead-210, made of what decays in the cellar's month, hardly decays in it.
    assert 1 - 2 ** (-30 / (LEAD_210_A * YEAR_D)) < 0.003


def test_the_half_lives_written_under_the_stations_are_lnhb_s():
    # LNHB's tables; thorium-230's is the one its uranium-234 table gives.
    years = {"U-238": 4.468e9, "U-234": 2.455e5, "Th-230": 7.538e4, "Ra-226": 1600.0}
    written = {"U-238": 4.5e9, "U-234": 2.46e5, "Th-230": 7.5e4, "Ra-226": 1600.0}
    assert all(written[name] == pytest.approx(years[name], rel=0.0072) for name in years)
    assert (f"{24.10:.0f}", f"{1.159:.1f}") == ("24", "1.2")  # thorium-234's days, protactinium-234m's minutes
    assert f"{0.1623:.2f}" == "0.16"  # polonium-214's milliseconds
    # Uranium-238 to lead-206: eight alphas take 32 off the number and 16 charges, six betas give six back.
    assert 238 - 4 * 8 == 206 and 92 - 2 * 8 + 6 == 82 and 8 + 6 == 14
    radon_rate = math.log(2) / decay_chain.HALF_LIVES_H[0]
    assert (f"{radon_rate:.4f}", f"{radon_rate:.5f}") == ("0.0076", "0.00755")


def test_unscear_s_leaving_out_the_decay_makes_three_quarters_of_a_percent():
    assert f"{100 * (1 - radon_figures(replace(MONTH, air_per_h=1.0)).radon / 56):.2f}" == "0.75"
    # Five decays a second for each of the radon's own, once the sealed cellar is full.
    full = radon_figures(replace(SEALED, days=365.0))
    assert full.decays / full.radon == pytest.approx(5.0)


def test_the_houses_measured_and_reckoned_come_out_near():
    assert f"{radon_figures(replace(MONTH, air_per_h=1.0)).radon:.1f}" == "55.6"
    masonry, wooden = (radon_figures(decay_chain.Cellar(s, 0.5, 30.0)).radon for s in (87.0, 67.0))
    # UNSCEAR's table 23: 180 and 140.
    assert (f"{masonry:.0f}", f"{wooden:.0f}") == ("181", "142")
    basement = radon_figures(decay_chain.Cellar(300.0, 0.8, 0.5)).radon
    assert f"{basement:.0f}" == "381" and basement / KAZAKH[1] - 1 == pytest.approx(0.16, abs=0.005)
    assert KAZAKH[0] / KAZAKH[1] > 10


def test_the_exact_solution_is_the_equations_own():
    air: decay_chain.Air = (437.0, 20.0, 407.0, 3.0)
    for cellar in (PAGE, SEALED, replace(PAGE, air_per_h=2.0), decay_chain.Cellar(0.0, 0.0)):
        for hours in (0.3, 4.0):
            assert radon_after(cellar, air, hours) == pytest.approx(stepped(cellar, air, hours, 4000), rel=1e-7)
        assert radon_after(cellar, air, 0.0) == pytest.approx(air)
        # Two stretches of time are one.
        twice = radon_after(cellar, radon_after(cellar, air, 1.7), 2.3)
        assert twice == pytest.approx(radon_after(cellar, air, 4.0), rel=1e-12)


def test_nothing_gets_below_the_outdoor_air_by_airing():
    for v in (0.5, 2.0, 20.0):
        assert radon_figures(replace(MONTH, air_per_h=v)).radon > decay_chain.OUTSIDE_BQ_M3


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"inflow_bq_m3_h": -1.0}, "the inflow is"),
        ({"inflow_bq_m3_h": math.nan}, "the inflow is"),
        ({"air_per_h": 20.5}, "the air changes"),
        ({"days": 3651.0}, "the days are"),
    ],
)
def test_what_no_cellar_is_gets_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_time_does_not_run_backwards():
    with pytest.raises(ValueError, match="the hours are not negative"):
        radon_after(PAGE, decay_chain.FRESH, -1.0)


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("radon")}
    assert list(by_key) == ["house", "finland", "basement", "half_life", "month", "chain"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    shown = {key: (f"{r.expected:.1f}", f"{r.measured:.1f}") for key, r in by_key.items()}
    assert shown == {
        "house": ("56.0", "55.6"),
        "finland": ("180.0", "181.3"),
        "basement": ("330.0", "381.4"),
        "half_life": ("5.0", "5.0"),
        "month": ("6062.8", "6062.9"),
        "chain": ("92.9", "92.9"),
    }
