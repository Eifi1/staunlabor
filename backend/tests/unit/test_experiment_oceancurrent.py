"""Two states of one ocean: the engine against what its page states.

Every figure in the page's sentences is asserted here: the start at 18.0 Sv; the end at 0.80 Sv
of fresh water with 8.5 Sv still running and the return below 0.36 Sv; the two rests at 0.60 Sv;
the simplest version without the exchange; the slow growth that overshoots the end by the sea's
slowness; salt against degrees; what the sources say of the size of the current; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import oceancurrent_figures
from staunlabor.domain.experiments import thermohaline as e

pytestmark = pytest.mark.unit

PAGE = e.Sea()
BETWEEN = replace(PAGE, fresh_sv=0.6)
PLAIN = replace(PAGE, mixing_sv=0.0)
#: Rahmstorf 1996: "a volume transport of about 17 Sv"; his fresh water grew by "0.05 Sv per 1000 years".
ATLANTIC_SV = 17.0
SLOW_SV = 0.05
#: Barham and Grooms 2017: "approximately 219 years" for the diffusion, "approximately 35 years" for the flow.
MIXING_YEARS, FLOW_YEARS = 219.0, 35.0


def flow(sea: e.Sea, let_go_psu: float) -> float:
    return e.flow_sv(sea, e.rest_psu(sea, let_go_psu))


def swept(sea: e.Sea, salt: float, ramp: int, until) -> tuple[e.Sea, float, float]:
    """The sea as the fresh water changes slowly, ten years at a time, until ``until`` holds; and the years it took."""
    for i in itertools.count(1):
        fresh, salt = e.advance(sea, salt, 10.0, ramp)
        sea = replace(sea, fresh_sv=fresh)
        if until(sea, salt):
            return sea, salt, 10.0 * i
    raise AssertionError


def test_the_page_starts_about_as_strong_as_the_atlantics_overturning():
    assert (PAGE.fresh_sv, PAGE.contrast_k, PAGE.mixing_sv) == (0.25, 20.0, 3.0)
    assert f"{flow(PAGE, 0.0):.1f}" == "18.0"
    assert abs(flow(PAGE, 0.0) - ATLANTIC_SV) < 1.5
    # So little fresh water has one rest only, wherever it is let go from.
    assert flow(PAGE, e.SALT_PSU) == flow(PAGE, 0.0)
    # The exchange's share of the flow is of the size the source's two times have.
    assert e.FLOW_SV_K * 20 / PAGE.mixing_sv == pytest.approx(MIXING_YEARS / FLOW_YEARS, rel=0.1)


def test_it_stops_at_0_80_and_returns_below_0_36_not_even_half_as_much():
    f = oceancurrent_figures(PAGE, 0.0)
    assert f"{f.stop_sv:.2f}" == "0.80" and f"{f.restart_sv:.2f}" == "0.36"
    assert f.restart_sv < f.stop_sv / 2
    assert f"{f.weakest_sv:.1f}" == "8.5" and f.thermal_sv == 20.0
    just_before, just_after = (replace(PAGE, fresh_sv=f.stop_sv + d) for d in (-1e-9, 1e-9))
    assert flow(just_before, 0.0) == pytest.approx(f.weakest_sv, abs=1e-3)
    assert -3 < flow(just_after, 0.0) < -2.5
    below, above = (replace(PAGE, fresh_sv=f.restart_sv + d) for d in (-1e-9, 1e-9))
    assert flow(below, e.SALT_PSU) > 16 and flow(above, e.SALT_PSU) == pytest.approx(0, abs=1e-3)


def test_at_0_60_two_rests_are_possible_and_the_weak_one_moves_a_ninth_of_the_water():
    running, stopped = flow(BETWEEN, 0.0), flow(BETWEEN, e.SALT_PSU)
    assert f"{running:.1f}" == "14.3" and f"{stopped:.1f}" == "-1.6"
    # The temperatures are fixed: the heat goes with the water.
    assert round(running / -stopped) == 9
    # The exchange carries heat as it carries salt: with it a good quarter still arrives.
    assert 0.25 < (-stopped + BETWEEN.mixing_sv) / (running + BETWEEN.mixing_sv) < 0.27
    f = oceancurrent_figures(BETWEEN, 0.0)
    assert (f.running_sv, f.stopped_sv) == pytest.approx((running, stopped))
    # Between them the tipping point: a hair to either side goes to the one or the other.
    assert f.tipping_sv is not None
    tips = (f.thermal_sv - f.tipping_sv) / e.BRAKE_SV_PSU
    assert flow(BETWEEN, tips - 1e-6) == running and flow(BETWEEN, tips + 1e-6) == stopped


@pytest.mark.parametrize("sea", [PAGE, BETWEEN, PLAIN, replace(PAGE, fresh_sv=1.2), replace(BETWEEN, contrast_k=25.0)])
@pytest.mark.parametrize("salt", [0.0, 1.0, 3.5, 8.0])
def test_the_years_lead_to_the_rest_the_closed_form_names(sea: e.Sea, salt: float):
    assert e.advance(sea, salt, 40_000.0, 0) == pytest.approx((sea.fresh_sv, e.rest_psu(sea, salt)), abs=1e-6)
    # At rest nothing changes: what arrives is carried away.
    assert e.carried_sv(sea, e.rest_psu(sea, salt)) == pytest.approx(sea.fresh_sv, abs=1e-12)


def test_without_the_exchange_it_ends_at_0_61_at_half_the_flow_and_stays_stopped():
    f = oceancurrent_figures(PLAIN, 0.0)
    assert f"{f.stop_sv:.2f}" == "0.61" and f.weakest_sv == 10.0 == f.thermal_sv / 2
    assert f.restart_sv == 0.0
    for fresh in (0.01, 0.1, 0.5):
        assert flow(replace(PLAIN, fresh_sv=fresh), e.SALT_PSU) < 0


def test_slowly_added_it_turns_round_at_0_87_for_the_sea_takes_centuries():
    assert e.RAMP_SV == SLOW_SV
    salt = e.rest_psu(PAGE, 0.0)
    turned, salt, years = swept(PAGE, salt, 1, lambda sea, s: e.flow_sv(sea, s) < 0)
    assert f"{turned.fresh_sv:.2f}" == "0.87" and turned.fresh_sv > e.stop_sv(PAGE)
    assert years == pytest.approx((turned.fresh_sv - PAGE.fresh_sv) / SLOW_SV * 1000, abs=1e-6)
    # Taken away again it is still down at 0.60 and runs again at the page's start.
    down, salt, _ = swept(turned, salt, -1, lambda sea, _: sea.fresh_sv <= 0.6)
    assert e.flow_sv(down, salt) < 0
    back, salt, _ = swept(down, salt, -1, lambda sea, _: sea.fresh_sv <= 0.25)
    assert e.flow_sv(back, salt) == pytest.approx(18.0, abs=0.1)
    # Let go a little off its rest, two thirds of the way back take the better part of a century.
    off = e.advance(BETWEEN, e.rest_psu(BETWEEN, 0.0) + 0.1, 100.0, 0)[1] - e.rest_psu(BETWEEN, 0.0)
    assert 0.02 < off < 0.06


def test_a_gram_of_salt_counts_as_much_as_4_7_degrees():
    assert f"{e.BETA_PSU / e.ALPHA_K:.1f}" == "4.7"
    assert e.flow_sv(PAGE, 1.0) == pytest.approx(e.flow_sv(replace(PAGE, contrast_k=20 - e.BETA_PSU / e.ALPHA_K), 0.0))
    assert e.SALT_PSU == 35.0 and e.BOX_M3 == 1e17 and e.SVERDRUP_M3_S == 1e6


def test_the_step_is_fine_enough():
    salt = e.rest_psu(BETWEEN, 0.0) + 1.3
    whole = e.advance(BETWEEN, salt, 200.0, 1)[1]
    parts = salt
    for i in range(400):
        sea = replace(BETWEEN, fresh_sv=0.6 + i * 0.5 * e.RAMP_SV / 1000)
        parts = e.advance(sea, parts, 0.5, 1)[1]
    assert whole == pytest.approx(parts, abs=1e-6)


def test_the_fresh_water_stays_within_its_bounds():
    assert e.advance(replace(PAGE, fresh_sv=1.49), 5.0, 1000.0, 1)[0] == 1.5
    assert e.advance(replace(PAGE, fresh_sv=0.01), 0.1, 1000.0, -1)[0] == 0.0
    assert e.advance(PAGE, 0.3, 0.0, 1) == (0.25, 0.3)


def test_every_sea_the_sliders_reach_has_its_two_states():
    for contrast, mixing in itertools.product(e.CONTRASTS_K, e.MIXINGS_SV):
        f = oceancurrent_figures(e.Sea(0.25, contrast, mixing), 0.0)
        assert f.restart_sv < f.stop_sv < e.FRESH_SV[1] and f.weakest_sv > 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"fresh_sv": -0.1}, "the fresh water, Sv, is 0 to 1.5"),
        ({"fresh_sv": math.nan}, "the fresh water"),
        ({"contrast_k": 26.0}, "difference in temperature, degrees, is 10 to 25"),
        ({"mixing_sv": 6.1}, "the other exchange, Sv, is 0 to 6"),
    ],
)
def test_it_refuses_a_sea_out_of_bounds(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_salt_years_and_ramps_that_make_no_sense():
    for ask in (lambda: e.rest_psu(PAGE, -1.0), lambda: e.figures(PAGE, 36.0), lambda: e.advance(PAGE, 36.0, 1.0, 0)):
        with pytest.raises(ValueError, match="difference in salt is 0 to 35"):
            ask()
    with pytest.raises(ValueError, match="the time is 0 to 100000 years"):
        e.advance(PAGE, 0.3, -1.0, 0)
    with pytest.raises(ValueError, match="falls, stays or grows"):
        e.advance(PAGE, 0.3, 1.0, 2)


def test_every_check_holds():
    found = {r.key: r for r in results("oceancurrent")}
    assert list(found) == ["running", "stops", "half", "reversed", "stops_mixed", "restarts"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {"running": "17.7", "half": "10.0", "reversed": "-1.9"}
    assert {key: f"{found[key].expected:.1f}" for key in said} == said
    ends = {"stops": "0.61", "stops_mixed": "0.80", "restarts": "0.36"}
    assert {key: f"{found[key].expected:.2f}" for key in ends} == ends
    assert [key for key, r in found.items() if r.derived] == ["stops_mixed", "restarts"]
