"""The iodine clock's engine against the chemistry its page states.

Every figure in the page's sentences is asserted here: the left beaker's 97 s and the start's 193 s, twice as long; the
3 seconds from the helper's end to the first blue; 630 µmol/l of iodine made and undone, some thirty times what starch
shows; 1.5 % of the persulfate used; the waits without a helper, with half and with twice as much, and 10 °C warmer; the
report's four measured times beside the model's; the closed form against the two reactions stepped through, the second of
them at a finite pace; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import cases, results
from staunlabor.domain.experiments import iodine_clock as clock
from staunlabor.domain.experiments import iodineclock_figures, iodineclock_moment

pytestmark = pytest.mark.unit

START = clock.Setup()
LEFT = clock.REFERENCE


def test_half_the_iodide_waits_twice_as_long_193_against_97_seconds():
    f = iodineclock_figures(START)
    assert (START.iodide, START.persulfate, START.thiosulfate) == (21.1, 42.1, 1.26) and replace(
        START, iodide=42.1
    ) == LEFT
    assert START.celsius + 273.15 == pytest.approx(294.0, abs=1e-9)
    assert f"{f.wait_s:.0f}" == "193" and f"{f.reference_s:.0f}" == "97" and f"{f.ratio:.1f}" == "2.0"
    left = iodineclock_figures(LEFT)
    assert left.ratio == 1.0 and left.wait_s == f.reference_s
    # Half the persulfate does the same.
    assert f"{iodineclock_figures(replace(LEFT, persulfate=21.1)).ratio:.1f}" == "2.0"


def test_the_helper_is_gone_after_94_seconds_and_the_blue_seen_3_seconds_later():
    f = iodineclock_figures(LEFT)
    assert f"{f.gone_s:.0f}" == "94" and f"{f.turn_s:.1f}" == "3.0"
    assert f"{f.rate:.1f}" == "6.8" and f"{iodineclock_figures(START).rate:.1f}" == "3.4"
    assert f.undone == pytest.approx(630.0) and 30 < f.undone / (1000 * clock.SEEN) < 32
    assert f"{100 * f.used:.1f}" == "1.5"
    assert f"{f.k:.4f}" == "0.0038"


def test_the_helper_and_the_warmth_set_the_wait():
    def wait(**change: float) -> str:
        return f"{iodineclock_figures(replace(LEFT, **change)).wait_s:.0f}"

    assert wait(thiosulfate=0.0) == "3" and wait(thiosulfate=0.63) == "50" and wait(thiosulfate=2.5) == "191"
    assert wait(celsius=30.85) == "48"
    assert f"{iodineclock_figures(LEFT).ten_degrees:.1f}" == "2.0"
    assert iodineclock_figures(replace(LEFT, thiosulfate=0.0)).gone_s == 0.0
    # The slowest and the quickest beaker of the sliders.
    assert f"{clock.wait_s(clock.Setup(20, 20, 2.5, 5)) / 60:.0f}" == "48"
    assert f"{clock.wait_s(clock.Setup(60, 60, 0.0, 45)):.1f}" == "0.3"


def test_the_left_beaker_was_measured_too_and_was_quicker() -> None:
    # The report's experiment 1: the same amounts at 294 K, 75.6 s, the mean of two runs.
    pair = next(case for case in cases("iodineclock") if case.key == "half_iodide")
    assert (LEFT.iodide, LEFT.persulfate, round(LEFT.celsius + 273.15)) == (42.1, 42.1, 294)
    assert "1 0.0421 0.0421 75.6 294" in pair.sources[0].quote and clock.wait_s(LEFT) > 75.6


def test_the_report_s_times_lie_near_the_model_s_but_at_21_degrees():
    shares = [clock.wait_s(clock.Setup(42.1, 21.1, 1.26, kelvin - 273.15)) / s for kelvin, s in clock.MEASURED]
    assert [kelvin for kelvin, _ in clock.MEASURED] == [283, 294, 303, 313]
    assert all(abs(share - 1) < 0.04 for i, share in enumerate(shares) if i != 1)
    assert f"{100 * shares[1]:.0f}" == "122"
    assert f"{100 * clock.wait_s(LEFT) / 75.6:.0f}" == "128" and f"{100 * clock.wait_s(START) / 153.9:.0f}" == "126"


@pytest.mark.parametrize("setup", [LEFT, clock.Setup(60, 25, 2.5, 40)])
def test_the_two_reactions_stepped_through_give_the_same_beaker(setup: clock.Setup):
    """Runge–Kutta on both reactions, the fast one with a pace of its own, 100 l/(mmol·s): far below iodine's real one,
    and already as good as instant."""
    k, fast = iodineclock_figures(setup).k / 1000, 100.0

    def slope(y: tuple[float, ...]) -> tuple[float, ...]:
        slow, undo = k * y[0] * y[1], fast * y[2] * y[3]
        return -slow, 2 * undo - 2 * slow, -2 * undo, slow - undo

    y = (setup.persulfate, setup.iodide, setup.thiosulfate, 0.0)
    end, h, n = 1.3 * clock.wait_s(setup), 0.004, 0
    while n * h < end:
        a = slope(y)
        b = slope(tuple(v + h / 2 * s for v, s in zip(y, a, strict=True)))
        c = slope(tuple(v + h / 2 * s for v, s in zip(y, b, strict=True)))
        d = slope(tuple(v + h * s for v, s in zip(y, c, strict=True)))
        y = tuple(v + h / 6 * (p + 2 * q + 2 * r + s) for v, p, q, r, s in zip(y, a, b, c, d, strict=True))
        n += 1
        if n % 2000 == 0:
            m = iodineclock_moment(setup, n * h)
            assert y == pytest.approx((m.persulfate, m.iodide, m.thiosulfate, m.iodine), abs=4e-3)
    m = iodineclock_moment(setup, n * h)
    assert m.iodine > clock.SEEN
    assert y == pytest.approx((m.persulfate, m.iodide, m.thiosulfate, m.iodine), abs=1e-3)


def test_nothing_is_lost_and_the_blue_is_seen_at_20_micromoles():
    for setup in (LEFT, START, clock.Setup(60, 30.63, 1.26, 20), clock.Setup(20, 60, 0.0, 45)):
        wait = clock.wait_s(setup)
        assert iodineclock_moment(setup, wait).iodine == pytest.approx(clock.SEEN, rel=1e-9)
        for part in (0.0, 0.5, 0.99, 1.0, 1.5, 4.0):
            m = iodineclock_moment(setup, part * wait)
            assert m.made == pytest.approx(setup.persulfate - m.persulfate, abs=1e-12)
            assert 2 * m.iodine + m.iodide == pytest.approx(setup.iodide, abs=1e-12)
            assert setup.thiosulfate - m.thiosulfate == pytest.approx(2 * (m.made - m.iodine), abs=1e-12)


def test_where_iodide_and_persulfate_run_out_together_the_closed_form_has_no_gap():
    exact = clock.Setup(iodide=60.0, persulfate=30.0, thiosulfate=0.0)
    near = clock.Setup(iodide=60.0, persulfate=30.0 + 1e-9, thiosulfate=0.0)
    assert clock.wait_s(exact) == pytest.approx(clock.wait_s(near), rel=1e-8)
    assert iodineclock_moment(exact, 500).iodine == pytest.approx(iodineclock_moment(near, 500).iodine, rel=1e-7)


def test_the_engine_refuses_what_no_beaker_holds():
    for change in ({"iodide": 19.9}, {"persulfate": 61.0}, {"iodide": math.nan}):
        with pytest.raises(ValueError, match="20 to 60 mmol/l"):
            replace(START, **change)
    for thiosulfate in (-0.1, 2.6, math.nan):
        with pytest.raises(ValueError, match=r"naught to 2\.5 mmol/l"):
            replace(START, thiosulfate=thiosulfate)
    for celsius in (4.9, 45.1, math.nan):
        with pytest.raises(ValueError, match="5 to 45 °C"):
            replace(START, celsius=celsius)
    for seconds in (-1.0, math.inf, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            iodineclock_moment(START, seconds)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("iodineclock")}
    assert list(found) == ["forty_degrees", "thirty_degrees", "half_iodide", "energy", "ten_degrees", "summed"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["ten_degrees", "summed"]
    assert f"{found['forty_degrees'].measured:.1f}" == "53.9" and f"{found['thirty_degrees'].measured:.1f}" == "103.9"
    assert f"{found['half_iodide'].expected:.2f}" == "2.04" and f"{found['half_iodide'].measured:.2f}" == "2.00"
    assert f"{found['energy'].measured:.1f}" == "51.7"
    assert f"{found['ten_degrees'].expected:.2f}" == "2.01"
    assert f"{found['summed'].expected:.1f}" == "193.2"
    assert found["forty_degrees"].setting["celsius"] == 39.85 and found["thirty_degrees"].setting["celsius"] == 29.85
