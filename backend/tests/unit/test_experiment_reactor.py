"""The chain reaction on a leash's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 6.5 latecomers on a
thousand, 13 seconds late on average, six groups with half-lives from 0.23 to almost 56
seconds, some 850 waiting nuclei for each free neutron; with 1001 on 1000 a doubling in
38 s with them and in 0.07 s without, 994.5 at once, the jump to 1.18 times, 148 times
after half a second; 0.9 s at 1005 and no waiting from a little over 1006.5; a little
under a quarter with the rods all the way in, and no halving faster than 56 s; the brake
of warmth at 1.2 times. Beside that the run through time against the sum of the inhour
equation's seven roots, which no step of the engine uses; the quoted figures of the
sources; the ends; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chain_reaction as e
from staunlabor.domain.experiments import reactor_figures

pytestmark = pytest.mark.unit


def _at(next_per_1000: float, mode: str = "late", seconds: float = 1.0, start: e.State | None = None) -> e.State:
    return e.advance(start or e.even(), e.Chain(next_per_1000, mode), round(seconds / e.STEP_S))


def _roots(rho: float) -> list[float]:
    """All seven roots of the inhour equation, by halving between its poles −λ_i."""
    poles = sorted(-decay for decay, _ in e.GROUPS)

    def f(s: float) -> float:
        return s * e.GENERATION_S + sum(share * s / (s + decay) for decay, share in e.GROUPS) - rho

    roots = []
    for low, high in zip([-1e6, *poles], [*poles, 1e6], strict=True):
        a = low + 1e-13 * max(1, abs(low)) if low != -1e6 else low
        b = high - 1e-13 * max(1, abs(high)) if high != 1e6 else high
        assert f(a) < 0 < f(b)
        for _ in range(200):
            middle = (a + b) / 2
            a, b = (middle, b) if f(middle) < 0 else (a, middle)
        roots.append((a + b) / 2)
    return roots


def _exact(rho: float, t: float) -> float:
    """The power after a step to ``rho`` from an even chain: the seven roots' sum,
    ``Σ ρ·e^{s·t}/(s·(Λ + Σ β_i·λ_i/(s + λ_i)²))``."""
    total = 0.0
    for s in _roots(rho):
        slope = e.GENERATION_S + sum(share * decay / (s + decay) ** 2 for decay, share in e.GROUPS)
        total += rho * math.exp(s * t) / (s * slope)
    return total


def test_six_or_seven_of_a_thousand_neutrons_come_late_by_13_seconds_on_average():
    assert f"{1000 * e.BETA:.1f}" == "6.5" and f"{100 * e.BETA:.2f}" == "0.65"
    assert f"{e.mean_delay_s():.0f}" == "13"
    halves = [math.log(2) / decay for decay, _ in e.GROUPS]
    assert f"{min(halves):.2f}" == "0.23" and 55.5 < max(halves) < 56
    assert e.PER_FISSION == 2.43
    # Most of the 2.43 are lost where one follows on one.
    assert (e.PER_FISSION - 1) / e.PER_FISSION > 0.5


def test_some_850_nuclei_wait_for_each_free_neutron():
    assert round(e.waiting_per_neutron(), -1) == 850
    assert e.GENERATION_S == 1e-4


def test_with_1001_on_1000_the_power_doubles_in_38_seconds_and_without_latecomers_in_7_hundredths():
    shown = reactor_figures(e.Chain(1001))
    assert f"{shown.at_once:.1f}" == "994.5" and f"{shown.late:.1f}" == "6.5" and shown.waits
    assert f"{shown.twofold_s:.0f}" == "38" and f"{shown.bare_twofold_s:.2f}" == "0.07"
    assert f"{shown.jump:.2f}" == "1.18"
    # Once the first jump is over the run doubles in that time.
    early = _at(1001, seconds=120)
    assert _at(1001, seconds=38.2, start=early).power / early.power == pytest.approx(2, rel=0.01)
    # A jump within hundredths of a second: most of it after two of them.
    assert _at(1001, seconds=0.02).power - 1 > 0.6 * (shown.jump - 1)
    assert _at(1001, seconds=0.1).power == pytest.approx(shown.jump, rel=0.01)


def test_if_all_came_at_once_half_a_second_would_make_148_times_as_many():
    assert f"{1.001**5000:.0f}" == "148"
    assert _at(1001, "none", 0.5).power == pytest.approx(math.exp(5000 * e.reactivity(1.001)), rel=1e-6)


def test_the_leash_snaps_a_little_over_1006_5():
    assert 1006.5 < 1000 * e.prompt_next() < 1006.6
    assert reactor_figures(e.Chain(1006.5)).waits and not reactor_figures(e.Chain(1006.6)).waits
    assert reactor_figures(e.Chain(1006.6)).jump is None
    assert f"{reactor_figures(e.Chain(1005)).twofold_s:.1f}" == "0.9"
    # Past it the two times to double draw closer.
    near, far = reactor_figures(e.Chain(1001)), reactor_figures(e.Chain(1010))
    assert near.twofold_s / near.bare_twofold_s > 500 and far.twofold_s / far.bare_twofold_s < 3
    # Without the latecomers a chain that waits for them dies out.
    assert e.at_once(1.001) < 1 < e.at_once(1.0066)


def test_with_the_rods_all_the_way_in_it_drops_to_under_a_quarter_and_then_only_slowly():
    assert 0.23 < _at(e.LOWEST, seconds=0.1).power < 0.25
    assert reactor_figures(e.Chain(e.LOWEST)).twofold_s > 56
    # However deep: never faster than the slowest group.
    assert f"{math.log(2) / e.GROUPS[0][0]:.0f}" == "56"
    for rho in (-0.01, -0.1, -1.0):
        assert -e.GROUPS[0][0] < e.rate(rho) < 0
    # The waiting nuclei go on after the neutrons are gone.
    later = _at(e.LOWEST, seconds=60)
    assert later.waiting[0] > 0.4 and later.power < 0.03


def test_every_move_of_the_rods_makes_a_quick_step_up_too_where_the_chain_still_dies_out():
    # From 980 out to 995: fewer than a thousand follow, and yet the power first jumps up.
    deep = _at(980, seconds=10)
    out = _at(995, seconds=0.05, start=deep)
    assert out.power / deep.power == pytest.approx(2.33, abs=0.01)
    assert _at(995, seconds=300, start=deep).power < out.power
    # Further in, it drops as quickly.
    shallow = _at(995, seconds=10)
    assert _at(980, seconds=0.05, start=shallow).power / shallow.power < 0.5


@pytest.mark.parametrize("next_per_1000", [980.0, 995.0, 1001.0, 1004.0, 1007.0])
def test_the_run_through_time_is_the_sum_of_the_seven_roots(next_per_1000: float):
    rho = e.reactivity(next_per_1000 / 1000)
    for seconds in (0.01, 0.1, 0.5):
        assert _at(next_per_1000, seconds=seconds).power == pytest.approx(_exact(rho, seconds), rel=1e-3)
    if next_per_1000 < 1002:
        assert _at(next_per_1000, seconds=20).power == pytest.approx(_exact(rho, 20), rel=1e-4)
    roots = _roots(rho)
    assert len(roots) == 7 and max(roots) == pytest.approx(e.rate(rho), rel=1e-9)


def test_an_even_chain_stays_even_in_every_mode():
    for mode in ("late", "none", "warm"):
        state = _at(1000, mode, 10)
        assert (state.power, state.warmth) == (1, 1) and state.waiting == (1,) * 6
    shown = reactor_figures(e.Chain())
    assert shown.twofold_s is None and shown.bare_twofold_s is None and shown.jump == 1 and shown.settles == 1


def test_the_brake_of_warmth_brings_1001_to_rest_at_1_2_times():
    shown = reactor_figures(e.Chain(1001))
    assert f"{shown.settles:.1f}" == "1.2"
    assert (e.BRAKE, e.WARM_S) == (0.005, 5)
    state = _at(1001, "warm", 240)
    assert state.power == pytest.approx(shown.settles, rel=2e-3) and state.warmth == pytest.approx(
        state.power, rel=1e-3
    )
    # From past the edge too, after a flash; and far in, cooling is not enough.
    assert _at(1010, "warm", 240).power == pytest.approx(reactor_figures(e.Chain(1010)).settles, rel=0.01)
    assert reactor_figures(e.Chain(995)).settles == 0 < reactor_figures(e.Chain(995.1)).settles


def test_the_model_stops_at_a_thousand_times_and_at_a_thousandth():
    away = _at(1001, "none", 5)
    assert away.ended and away.power >= e.AWAY and 0.65 < away.t_s < 0.75
    assert e.advance(away, e.Chain(980), 100) == away
    out = _at(980, "late", 600)
    assert out.ended and out.power <= e.OUT and 200 < out.t_s < 230
    assert not e.even().ended


def test_the_inhour_equation_gives_the_sources_figures():
    # Wikipedia, "Inhour equation": 2.3·10⁻⁵ for a period of an hour.
    assert e.reactivity_for(1 / 3600) == pytest.approx(2.3e-5, rel=0.02)
    # And for any rate back and forth.
    for per_s in (-0.0123, -0.001, 0.001, 1.0, 50.0):
        assert e.rate(e.reactivity_for(per_s)) == pytest.approx(per_s, rel=1e-6)


def test_the_figures_quoted_from_the_sources_stand_as_the_page_gives_them():
    assert e.OKLO_YEARS == 1.7e9 and (e.OKLO_ON_MIN, e.OKLO_REST_MIN) == (30, 150)
    assert e.AFTERHEAT == (0.05, 0.06) and e.AFTERHEAT_HOUR == 0.01


@pytest.mark.parametrize(
    ("next_per_1000", "mode"), [(979.9, "late"), (1010.1, "late"), (math.nan, "late"), (1000, "cold")]
)
def test_a_chain_outside_the_bounds_is_refused(next_per_1000: float, mode: str):
    with pytest.raises(ValueError):
        e.Chain(next_per_1000, mode)


def test_bad_questions_are_refused():
    for bad in (
        lambda: e.reactivity(0),
        lambda: e.reactivity_for(-0.0124),
        lambda: e.rate(1),
        lambda: e.rate(0.001, 0),
        lambda: e.advance(e.even(), e.Chain(), -1),
        lambda: e.advance(e.even(), e.Chain(), True),
    ):
        with pytest.raises(ValueError):
            bad()


def test_the_checks_hold_and_say_what_the_page_says():
    held = {result.key: result for result in results("reactor")}
    assert set(held) == {"generations", "period", "jump", "delay", "shutdown", "brake"}
    assert all(result.deviation <= result.tolerance for result in held.values())
    assert f"{held['generations'].expected:.0f}" == "148" and f"{held['jump'].expected:.2f}" == "1.44"
    assert f"{held['delay'].expected:.0f}" == "13" and f"{held['brake'].expected:.1f}" == "1.2"
    # The example's 0.45 s without the latecomers.
    assert pytest.approx(0.45, abs=0.006) == 1e-3 / 0.0022
