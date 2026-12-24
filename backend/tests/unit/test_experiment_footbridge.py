"""The footbridge's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the north span's 113 tonnes that
swing 1.03 times a second and lose 0.75 per cent of critical damping; the critical 148 and the 149 from which it
sways; the sway that remains at 160, 200 and 300 people and the time in which it grows; twice the
damping, twice the people, and a fifth of critical; the engineers' 73; the page's first crowd
through the crowd test, and another that takes longer; the time loop against the growth and the
steady sway of a large crowd; and what the sources measured, as constants.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace
from datetime import date
from functools import cache
from statistics import NormalDist

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import footbridge_figures, walking_bridge

pytestmark = pytest.mark.unit

e = walking_bridge
PAGE = e.Setup()
REST = e.State(0.0, 0.0, ())

#: "a critical value (about 165 pedestrians on the London Millennium Bridge [18])" (I. V. Belykh, R. Jeter,
#: V. N. Belykh, "Foot force models of crowd dynamics on a wobbly bridge", arXiv:1610.05366).
SEEN_PEOPLE = 165
#: "Fitting the formula (25) to the observed value of Nc … yields, as a first estimate, that C ≈ 15 m⁻¹s⁻¹ …
#: a value of C closer to 16 or 17 gives results that more faithfully reproduce the experimental data" (Strogatz et al., SI).
#: "it took about 60 seconds for the vibration amplitude to reach a level of 20 mm after the critical crowd size
#: had been exceeded, whereas our simulation … predicts a time scale 2-3 times longer" (the same).
#: "the maximum displacements observed on opening day were about 70 mm on the center span, and 50 mm on the
#: south span, though with considerably larger numbers of pedestrians" (the same).
SEEN_CENTRE_MM, SEEN_SOUTH_MM = 70, 50
#: "≤20% synchronised pedestrians estimated from video analysis" (Toda Park Bridge, Japan, 1993; Belykh et al.
#: 2021, table 1); "observations on almost 30 bridges" (the same, introduction).
SEEN_IN_STEP = 0.20
#: "The damping for each mode was measured at around 0.6 to 0.8% of critical."; "damping levels in excess of 20% of
#: critical"; "a lateral frequency of less than approximately 1.3 Hz" (Dallard et al. 2001).
MEASURED_DAMPING = (0.006, 0.008)
RETROFIT = 0.20
#: "The bridge opened on 10 June 2000 … caused the bridge to be closed on 12 June for modifications … the bridge
#: was reopened on 22 February 2002" (Wikipedia, "Millennium Bridge, London").
CLOSED, REOPENED = date(2000, 6, 12), date(2002, 2, 22)


def mm(people: int, **change: float) -> float:
    return 1000 * footbridge_figures(replace(PAGE, people=people, **change)).steady_m


def test_the_page_opens_with_a_hundred_people_on_the_north_span():
    assert (PAGE.people, PAGE.damping, PAGE.spread_hz) == (100, 0.0075, 0.1)
    assert e.MASS_KG == 113_000 and e.PUSH_N == 30
    assert f"{e.OMEGA / (2 * math.pi):.2f}" == "1.03" and f"{e.OMEGA:.2f}" == "6.47"
    # A push of 30 N is the weight of about 3 kg.
    assert f"{e.PUSH_N / e.GRAVITY:.0f}" == "3"
    assert MEASURED_DAMPING[0] < PAGE.damping < MEASURED_DAMPING[1]
    # The paper's B is the same damping: B = 2ζ·√(K·M).
    assert 2 * PAGE.damping * math.sqrt(e.STIFF_N_M * e.MASS_KG) == pytest.approx(1.10e4, rel=0.005)


def test_a_large_crowd_sways_from_149_people_on():
    f = footbridge_figures(PAGE)
    assert f"{f.critical:.0f}" == "148" and f.least == 149
    assert not f.sways and f.steady_m == 0 and f.growth_s is None
    assert not footbridge_figures(replace(PAGE, people=148)).sways
    first = footbridge_figures(replace(PAGE, people=149))
    assert first.sways and first.steady_m > 0 and first.growth_s is not None
    # The number seen on the bridge is a ninth higher; the paper fitted C to it, less for a test that adds
    # people faster than the sway can follow.
    assert 1.10 < SEEN_PEOPLE / f.critical < 1.12


def test_the_sway_that_remains_grows_with_the_crowd():
    assert [f"{mm(n):.0f}" for n in (160, 200, 300)] == ["31", "66", "119"]
    grown = [footbridge_figures(replace(PAGE, people=n)).growth_s or 0 for n in (160, 200, 300)]
    assert [f"{s / 60:.1f}" for s in grown] == ["4.6", "1.1", "0.4"]
    # Three hundred on the north span alone would sway further than anything seen: there the model goes too far.
    assert mm(300) > SEEN_CENTRE_MM > mm(200) > SEEN_SOUTH_MM
    assert f"{e.milli_g(footbridge_figures(replace(PAGE, people=200)).steady_m):.0f}" == "283"


def test_twice_the_damping_carries_twice_the_people():
    f = footbridge_figures(replace(PAGE, damping=0.015))
    assert f.critical == pytest.approx(2 * footbridge_figures(PAGE).critical, rel=1e-12)
    assert f.least == 297
    # A third more, the second line of the trick's chart.
    assert footbridge_figures(replace(PAGE, damping=0.01)).least == 198
    assert footbridge_figures(replace(PAGE, damping=RETROFIT)).least == 3953
    # With dampers that take as much, the bridge reopened twenty months after it was closed.
    assert 20 < (REOPENED - CLOSED).days / 30.44 < 21
    # Rhythms twice as far apart do the same as twice the damping.
    assert footbridge_figures(replace(PAGE, spread_hz=0.2)).critical == pytest.approx(f.critical, rel=1e-12)


def test_the_engineers_limit_is_73_and_twice_that_is_the_model_s():
    f = footbridge_figures(PAGE)
    assert f"{f.arup:.0f}" == "73"
    # All in the middle of the span they push twice as well as spread evenly.
    assert 1.9 < f.critical / f.arup < 2.1


def test_the_model_has_nine_in_ten_in_step_where_a_fifth_were_seen():
    """The share of a bell curve within ``C·A`` of the bridge's rhythm at 200 people's sway."""
    reach = e.SHIFT * footbridge_figures(replace(PAGE, people=200)).steady_m / (2 * math.pi * PAGE.spread_hz)
    share = 2 * NormalDist().cdf(reach) - 1
    assert 0.90 < share < 0.92
    assert share > 4 * SEEN_IN_STEP


def _even() -> tuple[walking_bridge.Walker, ...]:
    """Three hundred walkers mixed as evenly as can be: thirty rhythms, each in ten places of the step, which
    together do not push at all."""
    offs = [NormalDist().inv_cdf((i + 0.5) / 30) for i in range(30)]
    return tuple(e.Walker(off, 2 * math.pi * k / 10) for k in range(10) for off in offs)


def test_an_evenly_mixed_crowd_grows_and_settles_as_the_large_crowd_s_formulas_say():
    setup = replace(PAGE, people=300)
    crowd = _even()
    rest = e.advance(setup, crowd, REST, 5.0)
    assert e.sway_m(rest) < 1e-9
    # Their steps stay scattered: the mean of e^{iΘ} is naught.
    assert abs(sum(cmath.exp(1j * phase) for phase in rest.phases)) / len(rest.phases) < 1e-9
    f = footbridge_figures(setup)
    early = e.advance(setup, crowd, e.State(0.001, 0.0, ()), 20.0)
    later = e.advance(setup, crowd, early, 20.0)
    assert 20 / math.log(e.sway_m(later) / e.sway_m(early)) == pytest.approx(f.growth_s, rel=0.05)
    settled = e.advance(setup, crowd, e.State(f.steady_m, 0.0, ()), 60.0)
    assert e.sway_m(settled) == pytest.approx(f.steady_m, rel=0.05)
    assert e.carried(setup, crowd, e.sway_m(settled)) > 0.9


def test_a_bridge_left_alone_swings_out_as_its_damping_says():
    """Ten walkers' push taken away by pairs: what is left is ``e^{−ζΩ₀t}``."""
    pairs = tuple(e.Walker(0.0, math.pi * k) for k in range(10))
    setup = replace(PAGE, people=10, damping=0.2)
    after = e.advance(setup, pairs, e.State(1e-6, 0.0, ()), 5.0)
    assert e.sway_m(after) < 1e-6 * 3 * math.exp(-0.2 * e.OMEGA * 5)


@cache
def _crowd_test(seed: int) -> dict[int, tuple[float, float]]:
    """The page's crowd test: 100 people, ten more every minute up to 200; the most the bridge swayed in each
    minute, looked at every five seconds, and the sway at its end, mm."""
    walkers, state, seen = e.crowd(seed), REST, {}
    for people in range(100, 201, 10):
        most = 0.0
        for _ in range(12):
            state = e.advance(replace(PAGE, people=people), walkers, state, 5.0)
            most = max(most, 1000 * e.sway_m(state))
        seen[people] = most, 1000 * e.sway_m(state)
    return seen


def test_the_page_s_first_crowd_barely_stirs_up_to_150_and_sways_5_cm_at_200():
    seen = _crowd_test(e.SEED)
    assert max(seen[n][0] for n in range(100, 151, 10)) < 7
    assert seen[160][1] < 10 < seen[170][1]
    assert f"{seen[200][1] / 10:.0f}" == "5"


def test_another_crowd_never_sways_more_than_5_mm_in_the_same_test():
    assert max(most for most, _ in _crowd_test(3).values()) < 5


def test_a_crowd_is_drawn_round_the_bridge_s_beat():
    walkers = e.crowd(e.SEED)
    assert len(walkers) == 300 and walkers == e.crowd(e.SEED) != e.crowd(e.SEED + 1)
    mean = sum(w.off for w in walkers) / 300
    assert abs(mean) < 0.2 and 0.85 < sum((w.off - mean) ** 2 for w in walkers) / 300 < 1.15
    assert all(0 <= w.phase < 2 * math.pi for w in walkers)


def test_people_step_on_and_off_and_the_others_keep_their_step():
    walkers = e.crowd(e.SEED)
    state = e.advance(PAGE, walkers, REST, 3.0)
    more = e.advance(replace(PAGE, people=120), walkers, state, 0.0)
    assert more.phases[:100] == state.phases and more.phases[100:] == tuple(w.phase for w in walkers[100:120])
    assert e.advance(replace(PAGE, people=90), walkers, more, 0.0).phases == state.phases[:90]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"people": 9}, "10 to 300"),
        ({"people": 301}, "10 to 300"),
        ({"people": 100.5}, "10 to 300"),
        ({"damping": 0.004}, "0.5 to 20"),
        ({"damping": math.nan}, "0.5 to 20"),
        ({"spread_hz": 0.3}, "0.05 to 0.2"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_wrong_seed_and_time_backwards():
    with pytest.raises(ValueError, match="whole number"):
        e.crowd(-1)
    with pytest.raises(ValueError, match="forwards"):
        e.advance(PAGE, e.crowd(1), REST, -1.0)


def test_the_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("footbridge")}
    assert list(found) == ["beat", "critical", "onset", "steady", "arup", "swing"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["steady", "arup"]
    assert f"{found['critical'].measured:.1f}" == "148.2"
    assert f"{found['onset'].expected:.0f}" == "200" and f"{found['onset'].measured:.0f}" == "206"
    assert f"{found['steady'].expected:.1f}" == "66.2" and f"{found['arup'].expected:.1f}" == "73.1"
    assert f"{found['swing'].measured:.0f}" == "85"
    # Eighty thousandths of gravity are 18.7 mm.
    assert f"{0.080 * e.GRAVITY / e.OMEGA**2 * 1000:.1f}" == "18.7"
