"""The Tesla coil's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the energy, the ideal voltage and the one reached; the
time of a handover; the two circuits out of tune; the coupling and the losses; the ball's 450 kV; Drude's tables of 1904
against the run; the run against a second way of solving it; the energy account; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import itertools
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tesla_coil as coil
from staunlabor.domain.experiments import teslacoil_figures as figures
from staunlabor.domain.experiments import teslacoil_run as run

pytestmark = pytest.mark.unit

PAGE = coil.Build()
PAGE_TSX = Path(__file__).parents[3] / "frontend/src/features/experiments/teslacoil-page.tsx"
#: Drude's tables, both circuits in tune, mean decrement 0.15: coupling, then the highest voltage as twice its share of
#: the ideal and the moment in swings of a circuit alone.
DRUDE = (
    (0.219, 1.44, 1.71),
    (0.249, 1.50, 1.71),
    (0.279, 1.52, 1.69),
    (0.332, 1.59, 1.19),
    (0.384, 1.63, 1.17),
    (0.470, 1.615, 0.69),
    (0.600, 1.74, 0.63),
)
DRUDE_LOSS_PCT = 100 * (1 - math.exp(-(0.30 + math.log(0.99))))
#: Wikipedia: what of the energy ends up above in modern coils, per cent; the coupling of usual ones, as Burnett has it.
MODERN_PCT, USUAL = 85, (0.05, 0.2)
#: Of a sphere of 1 cm radius standing alone, pF.
SPHERE_PF_CM = 1.11265


def of(**change: float) -> coil.Build:
    return replace(PAGE, **change)


def peak(**change: float) -> float:
    return run(of(**change)).peak_kv


def test_the_page_starts_on_burnett_s_example_in_tune():
    assert (PAGE.volts_kv, PAGE.first_nf, PAGE.coupling, PAGE.tuning_pct, PAGE.loss_pct) == (20, 47, 0.1, 0, 2)
    assert (coil.SECOND_PF, coil.SECOND_KHZ, coil.SECOND_LOSS_PCT) == (25, 218.7, 1)
    f = figures(PAGE)
    assert f"{f.joules:.1f} {f.gain:.1f} {f.ideal_kv:.0f}" == "9.4 43.4 867"
    assert PAGE.first_nf * 1000 / coil.SECOND_PF == 1880
    # The coils that follow: the voltage grows as the root of their ratio, too.
    assert f"{f.first_uh:.1f} {f.second_mh:.1f}" == "11.3 21.2"
    assert math.sqrt(1000 * f.second_mh / f.first_uh) == pytest.approx(f.gain)
    assert 1000 / (2 * math.pi * math.sqrt(f.first_uh * PAGE.first_nf / 1000)) == pytest.approx(218.7)


def test_the_drawing_is_170_000_times_slower_than_the_coil():
    us_per_s = re.search(r"^const US_PER_S = (\d+);$", PAGE_TSX.read_text(encoding="utf-8"), re.MULTILINE)
    assert us_per_s and round(1e6 / int(us_per_s[1]), -4) == 170_000


def test_805_kv_after_22_microseconds_with_86_per_cent_of_the_energy():
    r = run(PAGE)
    assert f"{r.peak_kv:.0f} {r.peak_us:.1f} {100 * r.peak_share:.0f}" == "805 21.6 86"
    assert 100 * r.peak_share > MODERN_PCT and USUAL[0] < PAGE.coupling < USUAL[1]
    assert f"{r.peak_us * coil.SECOND_KHZ / 1000:.1f}" == "4.7"
    assert f"{figures(PAGE).handover_us:.1f}" == "22.7"
    # Below, hardly anything is left then; half a beat later the energy is back.
    at = round(r.peak_us * 10)
    assert r.first_share[at] < 0.01
    back = round(20 * figures(PAGE).handover_us)
    assert r.first_share[back] > 0.7 and r.second_share[back] < 0.01
    # A swing lasts 4.6 µs, five of them fit into the handover.
    assert f"{1000 / 218.7:.1f}" == "4.6" and round(22.7 / 4.57) == 5


def test_four_times_the_capacitor_or_twice_the_voltage_doubles_the_voltage_above():
    assert peak(first_nf=80) == pytest.approx(2 * peak(first_nf=20))
    assert peak(volts_kv=20) == pytest.approx(2 * peak(volts_kv=10))
    assert figures(of(first_nf=80)).joules == pytest.approx(4 * figures(of(first_nf=20)).joules)


def test_out_of_tune_the_voltage_stays_low():
    assert [f"{peak(tuning_pct=t):.0f}" for t in (-20, -10, 10, 20)] == ["337", "566", "591", "399"]
    assert [f"{100 * figures(of(tuning_pct=t)).tuned_share:.0f}" for t in (-20, -10, 0, 10)] == [
        "41",
        "69",
        "100",
        "72",
    ]
    # A loose coupling forgives less, a tight one more.
    slow = [figures(of(tuning_pct=-10, coupling=k)).tuned_share for k in (0.05, 0.1, 0.2)]
    assert [f"{100 * s:.0f}" for s in slow] == ["43", "69", "88"]
    # 20 per cent too slow, more than a third of the energy never leaves the first circuit before the first handover.
    r = run(of(tuning_pct=-20))
    assert min(r.first_share[:200]) > 0.33


def test_the_coupling_sets_how_long_a_handover_takes_not_how_high_the_ideal_is():
    rows = [figures(of(coupling=k)) for k in (0.05, 0.1, 0.2)]
    assert [f"{f.handover_us:.0f}" for f in rows] == ["46", "23", "11"]
    assert len({f.ideal_kv for f in rows}) == 1
    assert [f"{peak(coupling=k):.0f}" for k in (0.02, 0.05, 0.2, 0.6)] == ["612", "749", "829", "854"]
    f = figures(PAGE)
    assert f"{f.low_khz:.0f} {f.high_khz:.1f} {f.high_khz - f.low_khz:.0f}" == "209 230.5 22"
    assert f.low_khz == pytest.approx(218.7 / math.sqrt(1.1)) and f.high_khz == pytest.approx(218.7 / math.sqrt(0.9))


def test_losses_lower_the_peak():
    assert [f"{peak(loss_pct=p):.0f}" for p in (0, 10, 30)] == ["844", "665", "434"]


def test_the_air_at_a_ball_of_15_cm_breaks_down_at_450_kv():
    assert figures(PAGE).breaks_kv == 450
    assert f"{coil.BALL_CM * SPHERE_PF_CM:.0f}" == "17"
    assert peak(first_nf=5) < 450 < PAGE.volts_kv * figures(PAGE).gain
    # The voltage passes it for the first time in the third swing.
    first = next(i for i, v in enumerate(run(PAGE).second_kv) if abs(v) > 450) * coil.SPAN_US / coil.STEPS
    assert 2 < first * coil.SECOND_KHZ / 1000 < 3


@pytest.mark.parametrize(("k", "twice", "swings"), DRUDE)
def test_drude_s_tables_of_1904(k: float, twice: float, swings: float):
    # His k′ of (115) for circuits that lose unequally, and the factor k/k′ of (112).
    unequal = (0.30 + 2 * math.log(0.99)) / (2 * math.pi)
    coupling = min(0.6, math.sqrt(k * k + unequal * unequal))
    r = run(of(coupling=coupling, loss_pct=DRUDE_LOSS_PCT))
    assert 2 * r.peak_kv / figures(PAGE).ideal_kv * k / coupling == pytest.approx(twice, rel=0.006)
    assert r.peak_us * coil.SECOND_KHZ / 1000 == pytest.approx(swings, abs=0.02)


@pytest.mark.parametrize("build", [PAGE, of(coupling=0.6, tuning_pct=30.0, loss_pct=30.0), of(coupling=0.02)])
def test_the_run_solves_the_two_equations(build: coil.Build):
    """The same circuits in volts and amperes, stepped by the midpoint rule in steps of a hundredth of the engine's."""
    f = figures(build)
    c1, c2 = build.first_nf * 1e-9, coil.SECOND_PF * 1e-12
    l1, l2 = f.first_uh * 1e-6, f.second_mh * 1e-3
    m = build.coupling * math.sqrt(l1 * l2)
    f1 = 1 / (2 * math.pi * math.sqrt(l1 * c1))
    r1 = -2 * l1 * f1 * math.log(1 - build.loss_pct / 100)
    r2 = -2 * l2 * coil.SECOND_KHZ * 1e3 * math.log(1 - coil.SECOND_LOSS_PCT / 100)
    det = l1 * l2 - m * m

    def slope(s: tuple[float, ...]) -> tuple[float, ...]:
        q1, q2, i1, i2 = s
        u1, u2 = -r1 * i1 - q1 / c1, -r2 * i2 - q2 / c2
        return i1, i2, (l2 * u1 - m * u2) / det, (l1 * u2 - m * u1) / det

    s: tuple[float, ...] = (c1 * build.volts_kv * 1e3, 0.0, 0.0, 0.0)
    dt = 1e-9
    r = run(build)
    for step in range(1, 30_001):
        half = tuple(a + b * dt / 2 for a, b in zip(s, slope(s), strict=True))
        s = tuple(a + b * dt for a, b in zip(s, slope(half), strict=True))
        if step % 5000 == 0:
            assert s[0] / c1 / 1e3 == pytest.approx(r.first_kv[step // 100], abs=2e-3 * build.volts_kv)
            assert abs(s[1] / c2 / 1e3) == pytest.approx(abs(r.second_kv[step // 100]), abs=2e-3 * f.ideal_kv)


def test_the_energy_goes_from_one_circuit_to_the_other_and_the_rest_to_heat():
    for build in (PAGE, of(coupling=0.6), of(tuning_pct=30.0, loss_pct=30.0)):
        r = run(build)
        both = [a + b for a, b in zip(r.first_share, r.second_share, strict=True)]
        assert both[0] == pytest.approx(1)
        assert all(later <= earlier + 1e-12 for earlier, later in itertools.pairwise(both))
        assert r.peak_kv >= max(abs(v) for v in r.second_kv) and 0 < r.peak_us <= coil.SPAN_US
        assert len(r.first_kv) == coil.STEPS + 1
    # After the whole run, some 26 swings, over half has gone.
    r = run(PAGE)
    assert f"{coil.SPAN_US * coil.SECOND_KHZ / 1000:.0f}" == "26"
    assert f"{100 * (1 - r.first_share[-1] - r.second_share[-1]):.0f}" == "54"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"volts_kv": 4}, "voltage, kV, is 5 to 30"),
        ({"first_nf": 101}, "capacitor, nF, is 5 to 100"),
        ({"coupling": 0.7}, "coupling is 0.02 to 0.6"),
        ({"tuning_pct": math.nan}, "tuning, per cent, is -30 to 30"),
        ({"loss_pct": 31}, "loss, per cent, is 0 to 30"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        coil.Build(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("teslacoil")}
    assert set(found) == {"joules", "volts", "split", "twice", "drude", "detuned"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['volts'].measured:.1f} {found['split'].measured:.1f}" == "867.2 208.5"
    assert f"{found['drude'].measured:.3f} {found['drude'].expected:.2f}" == "0.868 0.87"
    assert f"{found['detuned'].expected:.4f} {DRUDE_LOSS_PCT:.1f}" == "0.6877 25.2"
    # The step written out: 0.9 and 1/0.9, their difference by twice the coupling.
    assert f"{0.9 - 1 / 0.9:.4f} {(1 / 0.9 - 0.9) / 0.2:.4f}" == "-0.2111 1.0556"
    assert f"{1 / math.sqrt(1 + 1.0556**2):.4f}" == "0.6877"
