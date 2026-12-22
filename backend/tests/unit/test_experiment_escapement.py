"""The clock's escapement's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the seconds
pendulum, 0.994 m, its 15 lb bob, 6.80 kg; the 12 lb weight, 5.44 kg, falling
5 ft, 1.52 m, in eight days, 118 µW, about 1/8500 W, 2.2 µm and 118 µJ a beat,
a quarter of it, 29.4 µJ, to the pendulum, where Wikipedia's 3° at Q 10,000
needs 24 %; the weight unhooked, 1/e after 3183 swings, 1 h 46 min; the steady
swing of 3.05°, its 93.6 mJ, reached within a hundredth 3.9 h after a hand's
5°; the clock losing 15.26 s a day, all of it the circular error, 1.53 s more
with a tenth more weight; a push a degree before the middle, 1.50 s a day
gained, each beat 17 µs early, after it 1.50 s lost; the anchor, 6.32 s gained
by the escapement, 8.94 lost in all, 1.08 s more a tenth heavier, with 2 kg
0.01 s against the deadbeat's 0.56; at Q 2000 a push before the middle gains
20.3 s, and the anchor stops; the circular error, 14.80 s a day at 3°, a
percent at 0.4 rad; the stepped rate against Hoyng's averaged one; the free
decay against Q; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import escapement, escapement_figures, escapement_swing_at

pytestmark = pytest.mark.unit

PAGE = escapement.Clock()


def test_the_seconds_pendulum_and_its_weight():
    assert PAGE.kind == "deadbeat" and PAGE.place_deg == 0.0 and PAGE.q == 10_000.0 and PAGE.hooked
    assert f"{escapement.LENGTH_M:.3f}" == "0.994" and f"{escapement.BOB_KG:.2f}" == "6.80"
    assert f"{escapement.START_WEIGHT_KG:.2f}" == "5.44" and f"{escapement.FALL_M:.2f}" == "1.52"
    assert escapement.BEATS == 8 * 86_400
    assert f"{escapement.INERTIA:.2f}" == "6.72"
    # Runge–Kutta's 400 steps a swing, a push placed by 40 halvings.
    assert round(escapement.SMALL_PERIOD_S / escapement.STEP_S) == 400 and escapement.HALVINGS == 40
    f = escapement_figures(PAGE)
    assert f"{f.power_w * 1e6:.1f}" == "117.7" and f"{1 / f.power_w:.0f}" == "8497"
    assert f"{f.fall_m * 1e6:.1f}" == "2.2"
    assert f"{f.power_w * escapement.RUN_S / escapement.BEATS * 1e6:.0f}" == "118"
    assert f"{f.beat_j * 1e6:.1f}" == "29.4"
    # Wikipedia's 3° at Q 10,000 with a 15 lb bob take 24 % of the weight's work.
    needed = math.pi * escapement.bob_j(math.radians(3.0)) / 1e4 / (f.power_w * escapement.RUN_S / escapement.BEATS)
    assert f"{100 * needed:.0f}" == "24"


def test_unhooked_the_swing_dies_to_1_e_after_3183_swings():
    f = escapement_figures(PAGE)
    assert f"{f.decay_swings:.0f}" == "3183"
    assert f"{f.decay_s / 3600:.2f}" == "1.77" and f"{f.decay_s / 60:.0f}" == "106"
    # Counted from the stepped turns at Q 1000: π times the swings is Q.
    assert math.pi * escapement.decay_swings(1000.0, 5.0) == pytest.approx(1000.0, rel=1e-3)
    free = escapement.Clock(hooked=False)
    assert escapement.steady(free) is None and escapement.beat_j(free) == 0.0
    assert escapement_swing_at(free, 0.1, f.decay_s) == pytest.approx(0.1 / math.e, rel=1e-12)


def test_the_page_s_clock_swings_3_05_degrees_and_loses_15_26_s_a_day_to_its_size_alone():
    f = escapement_figures(PAGE)
    assert not f.stops and f.amplitude_deg is not None and f.gain_s_day is not None
    assert f"{f.amplitude_deg:.2f}" == "3.05" and f"{f.averaged_deg:.3f}" == "3.045"
    assert f.bob_j is not None and f"{f.bob_j * 1e3:.1f}" == "93.6"
    # The push makes up exactly what a beat loses, π·E/Q.
    assert math.pi * f.bob_j / PAGE.q == pytest.approx(f.beat_j, rel=1e-3)
    assert f"{f.gain_s_day:.2f}" == "-15.26" and f"{f.circular_s_day:.2f}" == "-15.26"
    assert f.escapement_s_day is not None and abs(f.escapement_s_day) < 1e-3
    assert f.averaged_escapement_s_day == 0.0
    assert f.heavier_s_day is not None and f"{f.heavier_s_day:.2f}" == "-1.53"
    assert f.settle_s is not None and f"{f.settle_s / 3600:.1f}" == "3.9"
    # Each push is 3.1 ten-thousandths of the pendulum's energy; twice the weight, 1.41 times the swing.
    assert f"{1e4 * f.beat_j / f.bob_j:.1f}" == "3.1"
    double = escapement_figures(escapement.Clock(weight_kg=2 * escapement.START_WEIGHT_KG))
    assert double.amplitude_deg is not None and f"{double.amplitude_deg / f.amplitude_deg:.2f}" == "1.41"


def test_a_push_a_degree_before_the_middle_gains_1_50_s_a_day_after_it_loses_as_much():
    middle = escapement.steady(PAGE)
    before = escapement.steady(escapement.Clock(place_deg=-1.0))
    after = escapement.steady(escapement.Clock(place_deg=1.0))
    assert middle is not None and before is not None and after is not None
    assert f"{before.escapement_s_day:+.2f}" == "+1.50" and f"{after.escapement_s_day:+.2f}" == "-1.50"
    assert f"{(middle.beat_s - before.beat_s) * 1e6:.0f}" == "17"
    # Hoyng's averaged −ε·tan ψ₁ to a thousandth.
    rule = escapement.averaged_escapement_s_day(escapement.Clock(place_deg=-1.0))
    assert rule == pytest.approx(before.escapement_s_day, rel=1e-3)
    assert f"{escapement_figures(escapement.Clock(place_deg=-1.0)).heavier_s_day:.2f}" == "-1.60"


def test_the_anchor_gains_6_32_s_a_day_by_its_push_and_loses_8_94_in_all():
    f = escapement_figures(escapement.Clock(kind="anchor"))
    assert f.escapement_s_day is not None and f.gain_s_day is not None and f.heavier_s_day is not None
    assert f"{f.escapement_s_day:.2f}" == "6.32" and f"{f.gain_s_day:.2f}" == "-8.94"
    assert f"{f.heavier_s_day:.2f}" == "-1.08"
    assert f.averaged_escapement_s_day == pytest.approx(f.escapement_s_day, rel=1e-3)
    # With 2 kg the anchor's push makes up for the swing's size: 0.01 s a day against the deadbeat's 0.56.
    light_anchor = escapement_figures(escapement.Clock(weight_kg=2.0, kind="anchor"))
    light_deadbeat = escapement_figures(escapement.Clock(weight_kg=2.0))
    assert light_anchor.heavier_s_day is not None and light_deadbeat.heavier_s_day is not None
    assert f"{light_anchor.heavier_s_day:.2f}" == "-0.01" and f"{light_deadbeat.heavier_s_day:.2f}" == "-0.56"
    assert light_anchor.amplitude_deg is not None and f"{light_anchor.amplitude_deg:.2f}" == "1.85"


def test_at_q_2000_a_push_before_the_middle_gains_20_3_s_and_the_anchor_stops():
    f = escapement_figures(escapement.Clock(place_deg=-1.0, q=2000.0))
    assert f.gain_s_day is not None and f.escapement_s_day is not None and f.circular_s_day is not None
    assert f"{f.gain_s_day:.1f}" == "20.3" and f"{f.escapement_s_day:.1f}" == "23.4"
    assert f"{f.circular_s_day:.2f}" == "-3.05" and f"{f.averaged_deg:.2f}" == "1.36"
    anchor = escapement_figures(escapement.Clock(kind="anchor", q=2000.0))
    assert anchor.stops and anchor.gain_s_day is None and anchor.averaged_escapement_s_day is None
    assert f"{math.degrees(escapement.ANCHOR_DROP_RAD):.2f}" == "1.72"
    weak = escapement_figures(escapement.Clock(weight_kg=0.5, place_deg=2.0))
    assert weak.stops and weak.settle_s is None and f"{weak.averaged_deg:.2f}" == "0.92"


def test_the_circular_error_is_14_80_s_a_day_at_3_degrees_and_a_percent_at_0_4_rad():
    three = math.radians(3.0)
    assert f"{escapement.circular_s_day(three):.2f}" == "-14.80"
    series = 1 + three**2 / 16 + 11 * three**4 / 3072
    assert escapement.circular_s_day(three) == pytest.approx(86_400 * (1 / series - 1), rel=1e-6)
    assert f"{escapement.circular_s_day(0.4) / 864:.2f}" == "-1.00"
    assert f"{-escapement.circular_s_day(0.4) / 60:.0f}" == "14"
    assert f"{math.degrees(0.4):.0f}" == "23"


def test_the_stepped_swing_agrees_with_hoyng_s_averaged_one():
    # A ten-thousandth at the page's 3°; at 19° the pendulum's energy, ``1 − cos λ``
    # rather than ``λ²/2``, takes the averaged swing 0.3 % off.
    for clock, within in (
        (PAGE, 1e-4),
        (escapement.Clock(kind="anchor"), 1e-4),
        (escapement.Clock(weight_kg=20.0, q=110_000.0), 5e-3),
    ):
        found = escapement.steady(clock)
        assert found is not None
        guess = escapement.averaged_rad(clock.q, escapement.beat_j(clock))
        assert found.amplitude_rad == pytest.approx(guess, rel=within)
    # The settling: λ² relaxes to the steady swing with e^(−ω₀·t/Q).
    steady_sq = escapement.averaged_rad(PAGE.q, escapement.beat_j(PAGE)) ** 2
    t = PAGE.q / escapement.OMEGA0
    start = math.radians(escapement.START_DEG)
    expected = math.sqrt(steady_sq + (start**2 - steady_sq) / math.e)
    assert escapement_swing_at(PAGE, start, t) == pytest.approx(expected, rel=1e-12)
    # Too weak: driven down to its place, then free.
    weak = escapement.Clock(weight_kg=0.5, place_deg=2.0)
    late = escapement_swing_at(weak, start, 1e5)
    assert 0 < late < math.radians(2.0)


def test_a_step_places_the_push_where_the_swing_passes_the_middle():
    s = escapement.State(t_s=0.7, theta_rad=-0.0004, omega_rad_s=0.16, side=1, beats=3)
    after, events = escapement.advance(PAGE, s)
    assert [kind for _, kind, _ in events] == ["beat"] and after.beats == 4 and after.side == -1
    assert events[0][2] == 4.0
    gained = 0.5 * escapement.INERTIA * (after.omega_rad_s**2 - s.omega_rad_s**2)
    assert gained == pytest.approx(escapement.beat_j(PAGE), rel=1e-2)
    unhooked, none = escapement.advance(escapement.Clock(hooked=False), s)
    assert none == [] and unhooked.beats == 3


def test_the_refusals():
    with pytest.raises(ValueError, match=r"0\.5 to 20 kg"):
        escapement.Clock(weight_kg=0.1)
    with pytest.raises(ValueError, match="deadbeat or the anchor"):
        escapement.Clock(kind="verge")
    with pytest.raises(ValueError, match="before or after the middle"):
        escapement.Clock(place_deg=3.0)
    with pytest.raises(ValueError, match="quality factor"):
        escapement.Clock(q=math.inf)
    with pytest.raises(ValueError, match="hooked on or not"):
        escapement.Clock(hooked=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="at most 5 ms"):
        escapement.advance(PAGE, escapement.start(), 0.01)
    with pytest.raises(ValueError, match="less than 90°"):
        escapement.start(90.0)
    with pytest.raises(ValueError, match="naught or more"):
        escapement_swing_at(PAGE, 0.1, -1.0)


def test_the_six_checks_hold():
    found = results("escapement")
    assert [r.key for r in found] == ["power", "decay", "circular", "airy", "before", "anchor"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("escapement")}
    assert f"{found['power'].expected * 1e6:.1f}" == "117.6" and f"{found['power'].measured * 1e6:.1f}" == "117.7"
    assert f"{100 * found['power'].deviation:.2f}" == "0.04"
    assert found["decay"].expected == 1000.0 and found["decay"].setting["hooked"] == "off"
    assert f"{found['decay'].deviation:.1e}" == "3.8e-04"
    assert f"{found['circular'].expected:.2f}" == "-14.80"
    assert f"{found['airy'].expected:.2f}" == "-15.26" and f"{found['airy'].deviation:.1e}" == "1.6e-04"
    assert f"{found['before'].expected:.1f}" == "20.3" and found["before"].setting["place_deg"] == -1.0
    assert f"{found['anchor'].expected:.2f}" == "9.79" and f"{found['anchor'].expected / 86_400:.2e}" == "1.13e-04"
    assert f"{found['anchor'].setting['weight_kg']:.2f}" == "14.72" and found["anchor"].setting["q"] == 2000.0
    assert f"{found['circular'].setting['weight_kg']:.2f}" == "5.28"
    assert f"{found['decay'].measured:.1f}" == "999.6" and f"{found['decay'].measured / math.pi:.1f}" == "318.2"
    assert f"{found['circular'].deviation:.0e}" == "3e-08" and f"{math.radians(3.0) ** 2 / 16:.4e}" == "1.7135e-04"
    assert f"{found['before'].deviation:.1e}" == "1.3e-04" and f"{found['anchor'].deviation:.0e}" == "4e-05"
    # The words' parts: Hoyng's averaged swings, the circular and the escapement's terms.
    stepped = escapement.steady(PAGE)
    averaged = escapement.averaged_rad(PAGE.q, escapement.beat_j(PAGE))
    assert stepped is not None and f"{(stepped.amplitude_rad - averaged) / averaged:.0e}" == "7e-05"
    lam = escapement.averaged_rad(2000.0, escapement.beat_j(PAGE))
    assert f"{math.degrees(lam):.3f}" == "1.362" and f"{-86_400 * lam**2 / 16:.2f}" == "-3.05"
    escape = 86_400 / 4000 * math.tan(math.asin(math.radians(1.0) / lam))
    assert f"{escape:.1f}" == "23.4"
    eps, mu, phi0 = 2.5e-4, 2e-5, 0.03
    assert f"{-86_400 * mu * phi0 / (8 * math.pi * eps):.2f}" == "-8.25"
    assert f"{86_400 * eps * math.sqrt(2 * mu / (math.pi * eps * phi0) - 1):.2f}" == "18.04"
