"""The bulb at switching on, against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the cold and the hot
hundred-watt lamp; how fast its current falls; the thin place that melts after 21 ms and
would last at 3054 K in steady light; the thinness a cold start and steady light bear;
the other lamps; the slow rise and the warm start; the wear; the millimetre heat creeps;
the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.experiments import filament_inrush as f

pytestmark = pytest.mark.unit

PAGE = f.Setup()
EVEN = replace(PAGE, thinner=0.0)


def test_cold_the_lamp_has_a_fifteenth_of_its_resistance_and_takes_13_amperes():
    shown = f.figures(EVEN)
    assert f"{shown.cold_ohm:.1f}" == "9.2" and f"{shown.hot_ohm:.0f}" == "144"
    assert f"{shown.peak_a:.1f}" == "13.0" and f"{shown.steady_a:.2f}" == "0.83"
    assert f"{shown.peak_a / shown.steady_a:.1f}" == "15.6"
    assert f"{f.VOLTS * shown.peak_a:.0f}" == "1558" and f"{shown.steady_k:.0f}" == "2814"
    # Within 10 ms the wire is at some 1400 K and the current at 2.4 times the steady one.
    _, wire, _ = min(f.switch_on(EVEN).points, key=lambda p: abs(p[0] - 0.01))
    assert 1350 < wire < 1400
    assert f"{f.current_a(EVEN, 0.01, wire) / shown.steady_a:.1f}" == "2.4"
    # Tungsten itself (52.8 nΩm at 20 °C, Wikipedia) would give this wire 8.6 Ω.
    lamp = f.LAMPS[100]
    assert f"{52.8e-9 * lamp.length_m / (math.pi * lamp.diameter_m**2 / 4):.1f}" == "8.6"


def test_a_place_a_tenth_thinner_melts_at_the_start_and_would_last_in_steady_light():
    shown = f.figures(PAGE)
    assert shown.melts_s is not None and f"{1000 * shown.melts_s:.0f}" == "21"
    assert f"{shown.wire_then_k:.0f}" == "1849" and shown.lit_s is None
    assert f"{shown.spot_steady_k:.0f}" == "3054" and f.MELTS_K == 3695
    assert f"{100 * shown.limit:.1f}" == "9.6" and f"{100 * shown.steady_limit:.0f}" == "30"
    # The rest of the wire is still far from bright: under two hundredths of its light.
    assert 0.005 < f.light_share(100, shown.wire_then_k) < 0.02
    # Heated 1/d² as hard, d² of the matter: 1.5 times as fast at first.
    assert f"{0.9**-4:.1f}" == "1.5"
    # Once open, the wire only cools and the thin place stays at the melting point.
    run = f.switch_on(PAGE)
    late = [p for p in run.points if p[0] > shown.melts_s]
    assert all(b[1] < a[1] for a, b in pairwise(late)) and {p[2] for p in late} == {f.MELTS_K}
    assert run.points[-1][0] == f.LAMPS[100].span_s


def test_the_limits_divide_what_holds_from_what_melts():
    assert f.switch_on(replace(PAGE, thinner=0.096)).melts_s is None
    assert f.switch_on(replace(PAGE, thinner=0.097)).melts_s is not None
    assert f.steady_spot_k(replace(PAGE, thinner=0.295)) < f.MELTS_K < f.steady_spot_k(replace(PAGE, thinner=0.296))
    # The thick wires bear the least.
    limits = {w: f"{100 * f.limit(f.Setup(w)):.0f}" for w in f.LAMPS}
    assert limits == {10: "15", 100: "10", 500: "9", 1000: "8"}


def test_a_place_5_percent_thinner_overshoots_and_wears_each_time():
    shown = f.figures(replace(PAGE, thinner=0.05))
    assert f"{shown.spot_peak_k:.0f}" == "3151" and f"{shown.spot_steady_k:.0f}" == "2929"
    assert f"{1000 * shown.spot_peak_s:.0f}" == "52" and shown.melts_s is None
    assert f"{shown.steady_wear:.1f}" == "3.6" and f"{shown.peak_wear:.0f}" == "34"
    assert f"{100 * shown.life:.0f}" == "26"
    assert f"{0.95 / 3.6:.2f}" == f"{shown.life:.2f}" == "0.26"
    # The thinner it gets, the hotter it is in steady light.
    assert f.steady_spot_k(replace(PAGE, thinner=0.06)) > shown.spot_steady_k
    # An even wire has no such place.
    even = f.figures(EVEN)
    assert even.spot_peak_k <= even.steady_k and even.life == 1 and even.steady_wear == 1


def test_a_cold_start_wears_a_thin_place_only_like_half_a_second_more_of_burning():
    run = f.switch_on(replace(PAGE, thinner=0.05))
    steady = f.steady_spot_k(replace(PAGE, thinner=0.05))
    worn = sum(
        (t1 - t0) * (f.wear(k0, steady) + f.wear(k1, steady)) / 2 for (t0, _, k0), (t1, _, k1) in pairwise(run.points)
    )
    # Seconds of steady light: 0.7 worn in the 0.3 s shown.
    assert f"{run.points[-1][0]:.1f}" == "0.3" and f"{worn:.1f}" == "0.7"
    assert 0.4 < worn - run.points[-1][0] < 0.5


def test_a_slow_rise_or_a_warm_wire_saves_the_same_lamp():
    slow, warm = f.figures(replace(PAGE, ramp_s=0.5)), f.figures(replace(PAGE, start_k=800.0))
    assert slow.melts_s is None and warm.melts_s is None
    assert f"{slow.spot_peak_k:.0f}" == "3061" and f"{slow.peak_a:.1f}" == "1.1" and f"{100 * slow.limit:.0f}" == "24"
    assert f"{warm.spot_peak_k:.0f}" == "3291" and f"{warm.peak_a:.1f}" == "3.8" and f"{100 * warm.limit:.0f}" == "15"


def test_the_light_comes_within_a_fifth_of_the_measured_times():
    measured = {10: 0.06, 100: 0.13, 500: 0.38, 1000: 0.67}
    ours = {w: f.figures(f.Setup(w, 0.0)).lit_s for w in measured}
    assert [f"{s:.2f}" for s in ours.values()] == ["0.06", "0.11", "0.38", "0.54"]
    assert all(0.8 < ours[w] / s < 1 for w, s in measured.items())


def test_every_lamp_burns_as_hot_as_the_source_has_it():
    for watts, lamp in f.LAMPS.items():
        assert f.steady_k(watts) == pytest.approx(lamp.hot_k, rel=3e-3)
        assert f.shone_w(lamp, f.steady_k(watts)) == pytest.approx(watts, rel=1e-2)


def test_heat_creeps_only_a_millimetre_in_the_time_it_takes_to_melt():
    # √(λt/ρc) with Wikipedia's 173 W/(m·K) at room temperature.
    reach = math.sqrt(173 * 0.0206 / (f.DENSITY * f.capacity(f.ROOM_K)))
    assert f"{1000 * reach:.0f}" == "1"


def test_shorter_steps_change_nothing_the_page_shows(monkeypatch):
    before = f.figures(PAGE)
    monkeypatch.setattr(f, "STEP_K", 2.0)
    monkeypatch.setattr(f, "STEPS", 4000)
    after = f.switch_on(PAGE)
    assert after.melts_s == pytest.approx(before.melts_s, rel=1e-4)


def test_the_trick_climbs_from_the_even_wire_to_the_melting_point():
    # The page's chart: a point for every fiftieth of the diameter gone, up to two fifths.
    places = [replace(PAGE, thinner=k * 0.02) for k in range(21)]
    points = [(s.thinner, max(k for _, _, k in f.switch_on(s).points), f.steady_spot_k(s)) for s in places]
    assert all(peak >= steady for d, peak, steady in points if 0 < d < 0.29)
    assert max(peak for _, peak, _ in points) == f.MELTS_K


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"power_w": 60}, "10, 100, 500 or 1000"),
        ({"thinner": -0.01}, "naught to half"),
        ({"thinner": 0.51}, "naught to half"),
        ({"thinner": math.nan}, "naught to half"),
        ({"ramp_s": 2.1}, "naught to 2 s"),
        ({"start_k": 292.0}, "293 to 2000 K"),
        ({"start_k": 2001.0}, "293 to 2000 K"),
    ],
)
def test_it_refuses_lamps_it_does_not_hold(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_its_checks_hold():
    from staunlabor.domain.checks import inrush

    assert len(inrush.CASES) == 6
    for case in inrush.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
