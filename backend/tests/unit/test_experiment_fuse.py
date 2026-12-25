"""The wire that gives itself up (``fuse``): every figure its page states, the heat balance against a sum in small steps,
and what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import blowing_fuse as e


def _figures(wire_mm: float = 0.5, current_a: float = 60.0, cable_mm2: float = 1.5) -> e.FuseFigures:
    return e.figures(e.Setup(wire_mm, cable_mm2, current_a))


def _near(value: float | None, stated: float, digits: int) -> None:
    """The page prints ``stated`` with so many digits after the point."""
    assert value is not None
    assert round(value, digits) == stated


def test_the_page_starts_with_a_wire_that_melts_after_a_second() -> None:
    shown = _figures()
    assert shown.first == "wire"
    _near(shown.melt_s, 1.0, 1)
    _near(shown.cable_s, 16.6, 1)
    _near(e.temperatures(e.Setup(), shown.over_s)[1], 28.0, 0)


def test_a_little_too_much_takes_long_and_a_lot_a_hundredth_of_a_second() -> None:
    _near(_figures().wire_bears_a, 28.3, 1)
    assert _figures(current_a=28.0).melt_s is None
    _near(_figures(current_a=29.0).melt_s, 18.0, 0)
    _near(_figures(current_a=566.0).melt_s, 0.010, 3)
    # Twenty times what it bears.
    _near(566 / _figures().wire_bears_a, 20.0, 0)


def test_twice_the_current_melts_it_in_a_quarter_of_the_time_in_a_short_circuit() -> None:
    short, twice = _figures(current_a=500.0), _figures(current_a=1000.0)
    assert short.melt_s and twice.melt_s and short.melt_a2s and twice.melt_a2s
    assert short.melt_s / twice.melt_s == pytest.approx(4, rel=0.002)
    # The integral: some 3200 A²s for the wire, some 50 000 for the cable.
    _near(short.melt_a2s, 3200.0, -2)
    _near(twice.melt_a2s, 3200.0, -2)
    _near(short.cable_a2s, 50_000.0, -3)
    _near(twice.cable_a2s, 50_000.0, -3)
    # At a small overload the wire takes far more, as most of the heat gets away.
    _near(_figures(current_a=29.0).melt_a2s, 15_100.0, -2)


def test_the_cable_gets_too_warm_for_good_below_the_wires_current() -> None:
    shown = _figures(current_a=25.0)
    _near(shown.cable_lasting_a, 21.8, 1)
    _near(shown.cable_bears_a, 32.1, 1)
    _near(_figures(cable_mm2=2.5).cable_lasting_a, 28.0, 0)
    assert shown.first == "none"
    _near(shown.cable_rest_c, 90.0, 0)
    _near(shown.wire_rest_c, 454.0, 0)
    assert e.temperatures(e.Setup(current_a=25.0), 1000.0) == (shown.wire_rest_c, shown.cable_rest_c)


def test_too_thick_a_wire_guards_a_short_circuit_and_not_the_middle() -> None:
    thick = _figures(0.8, 40.0)
    assert thick.first == "cable" and thick.melt_s is None
    _near(thick.cable_s, 52.0, 0)
    _near(thick.wire_bears_a, 57.3, 1)
    _near(e.temperatures(e.Setup(0.8, 1.5, 40.0), 52.0)[0], 185.0, 0)
    lost = [amps for amps in range(5, 1001) if _figures(0.8, float(amps)).first == "cable"]
    assert lost == list(range(33, 63))
    assert _figures(0.8, 500.0).first == "wire"
    _near(_figures(0.8, 500.0).melt_s, 0.085, 3)
    # The page's wire goes first at every current that would harm the cable.
    assert all(_figures(0.5, float(amps)).first != "cable" for amps in range(5, 1001))


def test_the_middle_is_lost_from_a_little_over_half_a_millimetre_on() -> None:
    assert e.preece_a(0.54) < _figures().cable_bears_a < e.preece_a(0.55)


def test_in_a_short_circuit_the_wire_may_have_about_half_the_cables_copper() -> None:
    hot, warm = math.log(1 + 0.00393 * 1064.62), math.log(1 + 0.00393 * 140)
    # The metal's fixed number up to the melting point, A²s/mm⁴: density, heat, resistivity and its rise.
    fixed = 8935 * 24.440 / 0.063546 * 58.0e6 / 0.00393 / 1e12
    _near(fixed * hot, 83_000.0, -3)
    share = math.sqrt(warm / hot)
    # The page: a little over half.
    assert 0.5 < share < 0.52
    area = math.pi / 4 * 0.98**2
    assert area / 1.5 < share and _figures(0.98, 1000.0).first == "wire"
    assert _figures(1.0, 1000.0).first == "cable"


def test_preeces_number_is_eighty_for_millimetres() -> None:
    _near(e.preece_a(1.0), 80.0, 0)


def test_melting_it_through_takes_a_quarter_more() -> None:
    more = _figures().melting_more
    _near(more, 0.25, 2)
    # Worked out from the heats: the heat of fusion over the power at the melting point, over the time to get there.
    hot = 1 + 0.00393 * 1064.62
    warming = 24.440 * 1064.62 * math.log(hot) / (hot - 1)
    assert more == pytest.approx(13_260 / hot / warming, rel=1e-9)


def test_a_real_fuse_is_slower_at_first_and_quicker_at_the_end_than_a_bare_wire() -> None:
    # A 25 A fuse must hold 52 A for 10 s and be open after 0.1 s at 260 A (Mersen, after IEC 60269); 1.6 times 25 A
    # must open it in the end.
    _near(e.preece_a(0.63), 1.6 * 25, 0)
    held, opened = _figures(0.63, 52.0).melt_s, _figures(0.63, 260.0).melt_s
    assert held and opened and held < 10 and opened > 0.1
    _near(held, 5.1, 1)
    _near(opened, 0.12, 2)


@pytest.mark.parametrize("amps", [20.0, 28.0, 29.0, 40.0, 1000.0])
def test_the_closed_form_is_the_heat_balance_summed_in_small_steps(amps: float) -> None:
    setup = e.Setup(current_a=amps)
    end = e.figures(setup).over_s / 2
    for body, found in zip((e.wire(setup), e.cable(setup)), e.temperatures(setup, end), strict=True):
        warm, n = 0.0, 4000
        h = end / n

        def rate(th: float, body: e.Body = body) -> float:
            return (amps * amps * body.ohm * (1 + e.RISE * th) - body.loss * th) / body.heat

        for _ in range(n):
            k1 = rate(warm)
            k2 = rate(warm + h / 2 * k1)
            k3 = rate(warm + h / 2 * k2)
            warm += h / 6 * (k1 + 2 * k2 + 2 * k3 + rate(warm + h * k3))
        assert found == pytest.approx(e.ROOM_C + warm, rel=1e-7)


def test_a_current_at_which_the_loss_just_keeps_step_is_solved_too() -> None:
    body = e.wire(e.Setup())
    # The first warming goes on evenly where the growing resistance makes up for the loss.
    amps = math.sqrt(body.loss / (e.RISE * body.ohm))
    pace = amps * amps * body.ohm / body.heat
    assert e.time_to(body, amps, e.MELTS_C) == pytest.approx((e.MELTS_C - e.ROOM_C) / pace, rel=1e-9)
    assert e.warmth(body, amps, 0.5) == pytest.approx(e.ROOM_C + pace / 2, rel=1e-9)


def test_every_run_ends_and_none_passes_its_end() -> None:
    for wire_mm in (0.3, 0.5, 0.8, 1.0, 1.5):
        for cable_mm2 in e.CABLES:
            for amps in range(5, 1001):
                setup = e.Setup(wire_mm, cable_mm2, float(amps))
                shown = e.figures(setup)
                # The chart runs from a tenth of a millisecond to a thousand seconds.
                assert 1e-4 < shown.over_s < 1000
                hot, warm = e.temperatures(setup, shown.over_s)
                assert hot <= e.MELTS_C + 1e-6 and warm <= e.SHORT_C + 1e-6


def test_what_makes_no_sense_is_refused() -> None:
    for wire_mm in (0.29, 1.51, math.nan):
        with pytest.raises(ValueError, match=r"0\.3 to 1\.5 mm"):
            e.Setup(wire_mm=wire_mm)
    with pytest.raises(ValueError, match=r"1\.5 or 2\.5"):
        e.Setup(cable_mm2=4.0)
    for amps in (4.9, 1001.0, math.inf):
        with pytest.raises(ValueError, match="5 to 1000 A"):
            e.Setup(current_a=amps)
    for seconds in (-1.0, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            e.temperatures(e.Setup(), seconds)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("fuse")}
    assert list(found) == ["preece", "onderdonk", "second", "sixteen", "lasting", "double"]
    for r in found.values():
        assert abs(r.deviation) <= r.tolerance, r.key
    _near(found["preece"].expected, 28.3, 1)
    _near(found["onderdonk"].expected, 3.2, 1)
    _near(found["lasting"].expected, 32.1, 1)
    _near(found["double"].expected, 1.2, 1)
    # The ratio the derivation names, and what the case sets.
    _near(1 + e.RISE * 140, 1.55, 3)
    assert pytest.approx(1.197, abs=0.0006) == 1 + e.RISE * 50
    assert _figures(current_a=33.0).cable_s
