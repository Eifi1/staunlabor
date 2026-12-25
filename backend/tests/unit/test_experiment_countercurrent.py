"""The engine of the duck's leg, against the physics its page states.

Every figure in the page's sentences is asserted here: what the feet cost with the vessels apart, side by side the same
way and against each other, the half and the four fifths, the measured half watt, the frost, and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import astuple, replace

import pytest

from staunlabor.domain.checks import countercurrent as checks
from staunlabor.domain.experiments import counter_current as e

pytestmark = pytest.mark.unit

PAGE = e.Leg()


def at(arrangement: str, **changes: float) -> e.LegFigures:
    return e.figures(replace(PAGE, arrangement=arrangement, **changes))


def every_leg() -> list[e.Leg]:
    flows, grounds = (1.0, 3.0, 5.0, 20.0, 50.0), (-10.0, 0.0, 20.0)
    legs = itertools.product(e.ARRANGEMENTS, (0.0, 0.3, 3.0, 10.0), flows, grounds)
    return [e.Leg(*leg) for leg in legs]


def test_the_page_starts_with_the_vessels_apart_and_warm_feet_that_cost_nine_watts():
    assert astuple(PAGE) == ("apart", 3.0, 5.0, 0.0)
    f = e.figures(PAGE)
    assert f"{f.loss_w:.1f}" == "9.0" and f.loss_w == f.apart_w and f.saved == 0
    assert f.arrives_c == 40 and f"{f.returns_c:.0f}" == "11"


def test_against_each_other_an_eighth_is_left():
    f = at("opposite")
    assert f"{f.loss_w:.1f}" == "1.1" and f"{f.loss_w:.2f}" == "1.12"
    assert f"{1 / (1 - f.saved):.0f}" == "8" and f"{100 * f.saved:.0f}" == "88"
    assert f"{100 * f.exchanged:.0f}" == "91"
    # The blood reaches the foot at 5 °C, leaves it at 1.4 and comes home at 36.
    assert (f"{f.arrives_c:.1f}", f"{f.leaves_c:.1f}", f"{f.returns_c:.0f}") == ("5.0", "1.4", "36")
    # Between the vessels it is 3.6 °C everywhere.
    assert {f"{artery - vein:.1f}" for _, artery, vein in e.profile(replace(PAGE, arrangement="opposite"))} == {"3.6"}


def test_the_same_way_it_is_half_at_most():
    f = at("same")
    assert f"{100 * f.exchanged:.0f}" == "50" and f"{f.loss_w:.1f}" == "5.2"
    assert f"{f.arrives_c:.0f}" == f"{f.returns_c:.0f}" == "23"
    for contact in (0.3, 3.0, 10.0):
        for flow in (1.0, 5.0, 50.0):
            same, opposite = (at(a, contact_w_k=contact, flow_ml_min=flow) for a in ("same", "opposite"))
            assert same.exchanged <= 0.5 and same.saved <= 0.5
            assert opposite.exchanged > same.exchanged and opposite.loss_w < same.loss_w
    # More contact hardly helps any more: 5.2 W stay, against each other they go on falling, to 0.4.
    assert f"{at('same', contact_w_k=10).loss_w:.1f}" == "5.2"
    assert f"{at('opposite', contact_w_k=10).loss_w:.1f}" == "0.4"


def test_a_gill_takes_more_than_the_same_way_could():
    # Over 80 % of the oxygen (Wikipedia, "Fish gill"): out of reach one way, four units of contact the other.
    assert e.exchanged("same", 1e6) == 0.5
    assert e.exchanged("opposite", 4) == pytest.approx(0.8, rel=1e-12)


def test_the_measured_half_watt_wants_more_contact_or_less_blood():
    assert f"{e.MEASURED_W:.2f}" == "0.49"
    # The page's start against each other loses some twice as much.
    assert f"{at('opposite').loss_w / e.MEASURED_W:.1f}" == "2.3"
    assert at("opposite", contact_w_k=7.4).loss_w == pytest.approx(e.MEASURED_W, rel=0.005)
    assert at("opposite", flow_ml_min=3.2).loss_w == pytest.approx(e.MEASURED_W, rel=0.01)
    # Five per cent of the duck's warmth, says Ducks Unlimited Canada: the whole duck makes some ten watts.
    assert f"{e.MEASURED_W / 0.05:.0f}" == "10"


def test_less_blood_spares_twice():
    # Against each other: 5 to 2 ml a minute, two fifths of the blood, and hardly more than a sixth of the loss.
    much, little = at("opposite"), at("opposite", flow_ml_min=2)
    assert f"{little.loss_w:.1f}" == "0.2" and f"{much.loss_w / little.loss_w:.1f}" == "5.7"
    # Apart it falls less than the blood does.
    assert at("apart").loss_w / at("apart", flow_ml_min=2).loss_w < 2


def test_below_zero_the_cheap_foot_would_freeze():
    cheap = at("opposite", ground_c=-10)
    assert f"{cheap.leaves_c:.0f}" == "-8" and f"{cheap.loss_w:.1f}" == "1.4"
    # 12 ml a minute keep it just above zero, for 5.8 W.
    warm = at("opposite", ground_c=-10, flow_ml_min=12)
    assert 0 < warm.leaves_c < 1 and f"{warm.loss_w:.1f}" == "5.8"
    assert at("opposite", ground_c=-10, flow_ml_min=11).leaves_c < 0
    # More blood always warms the foot, with every arrangement and contact.
    for arrangement, contact in itertools.product(e.ARRANGEMENTS, (0.0, 3.0, 10.0)):
        feet = [at(arrangement, contact_w_k=contact, ground_c=-10, flow_ml_min=v).leaves_c for v in (1, 2, 5, 12, 50)]
        assert feet == sorted(feet) and feet[0] < 0 < feet[-1]
        # And it always costs more.
        costs = [at(arrangement, contact_w_k=contact, ground_c=-10, flow_ml_min=v).loss_w for v in (1, 2, 5, 12, 50)]
        assert costs == sorted(costs)


def test_the_steps_of_the_checks():
    f = at("opposite")
    assert f"{f.stream_w_k:.3f}" == "0.309" and f"{100 * f.given:.1f}" == "72.6"
    # The first round, begun with 0 °C in the vein, and what the foot leaves of it.
    assert f"{40 - f.exchanged * 40:.1f}" == "3.7" and f"{100 * (1 - f.given):.1f}" == "27.4"
    assert f"{f.arrives_c:.2f}" == "4.97" and f"{f.leaves_c:.2f}" == "1.36"
    assert f"{100 * f.exchanged:.1f}" == "90.7" and f"{100 * at('same', contact_w_k=0.3).exchanged:.1f}" == "42.8"
    assert f"{at('apart').loss_w:.2f}" == "8.98"
    units = [10 / at("same", flow_ml_min=1).stream_w_k, 0.3 / f.stream_w_k, 3 / f.stream_w_k]
    assert [f"{n:.2f}" for n in units] == ["161.73", "0.97", "9.70"]


def test_what_the_body_loses_is_what_the_ground_gets():
    for leg in every_leg():
        f = e.figures(leg)
        assert f.loss_w == pytest.approx(f.stream_w_k * (e.BODY_C - f.returns_c), rel=1e-9, abs=1e-9)
        assert f.loss_w == pytest.approx(f.stream_w_k * (f.arrives_c - f.leaves_c), rel=1e-9, abs=1e-9)
        assert leg.ground_c <= f.leaves_c <= f.arrives_c <= e.BODY_C
        assert f.leaves_c <= f.returns_c <= e.BODY_C
        # What is spared does not depend on the ground.
        assert f.saved == e.figures(replace(leg, ground_c=0.0)).saved


def test_the_profile_solves_the_two_balances():
    for leg in every_leg():
        if leg.arrangement == "apart":
            continue
        f, points = e.figures(leg), e.profile(leg)
        assert len(points) == e.STEPS + 1
        first, last = points[0], points[-1]
        assert first[1] == e.BODY_C and last[1] == pytest.approx(f.arrives_c, abs=1e-9)
        ends = (first[2], last[2]) if leg.arrangement == "same" else (last[2], first[2])
        assert ends == pytest.approx((f.leaves_c, f.returns_c), abs=1e-9)
        # Stepped from the body's end by the balances themselves, both streams meet the drawn curves at the foot.
        units, sign = leg.contact_w_k / f.stream_w_k, 1 if leg.arrangement == "same" else -1
        steps = 20_000
        artery, vein = first[1], first[2]
        for _ in range(steps):
            # The midpoint rule for the gap, which alone drives both.
            gap = artery - vein
            middle = gap - units * (1 + sign) * gap / (2 * steps)
            artery -= units * middle / steps
            vein += sign * units * middle / steps
        assert (artery, vein) == pytest.approx(last[1:], abs=1e-3)


def test_apart_nothing_crosses_over_whatever_the_contact():
    assert at("apart", contact_w_k=10) == at("apart", contact_w_k=0)
    assert e.profile(PAGE)[0][1:] == e.profile(PAGE)[-1][1:]
    for arrangement in e.ARRANGEMENTS:
        assert at(arrangement, contact_w_k=0).loss_w == at("apart").loss_w


def test_what_the_page_does_not_take_is_refused():
    with pytest.raises(ValueError, match="apart, same, opposite"):
        e.Leg("crossed")
    for change, message in (
        ({"contact_w_k": 10.5}, "0 to 10 W/K"),
        ({"flow_ml_min": 0.5}, "1 to 50 ml"),
        ({"ground_c": -11}, "-10 to 20 °C"),
        ({"ground_c": math.nan}, "-10 to 20 °C"),
    ):
        with pytest.raises(ValueError, match=message):
            replace(PAGE, **change)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
