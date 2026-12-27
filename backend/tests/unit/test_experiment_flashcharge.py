"""The camera flash's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the disposable camera's energy, wait, powers and times;
the battery alone; the lamp that gives as much light; a flash let off too early; the doublings of the trick's drawing;
the sources' other numbers the page quotes; the circuit stepped a second way; the refusals; and the checks' figures held
to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import camera_flash as engine
from staunlabor.domain.experiments import flashcharge_figures as figures

pytestmark = pytest.mark.unit

PAGE = engine.Flash()
#: The laboratory course's "around 7 seconds"; Heimann's "in the order of 10 seconds" for amateurs' flash guns.
LAB_S, AMATEUR_S = 7.0, 10.0
#: Wikipedia's worked example of the two terms, no measured flash: how long over a half and over a tenth of the peak, s.
EXAMPLE_HALF_S, EXAMPLE_TENTH_S = 1 / 1200, 1 / 450
#: "About 1ms, or a little less": a built-in flash at full power (Wikipedia, "Flash (photography)").
REAL_S = 0.001
#: The tube ohms Heimann names: high-impedance, standard, stroboscopic.
TUBES_OHM = (1.5, 1.0, 0.5)
#: Energizer's range for a fresh alkaline cell, milliohms.
CELL_MOHM = (150, 300)


def after(seconds: float, **change: float) -> engine.FlashFigures:
    return figures(replace(PAGE, waited_s=seconds, **change))


def test_the_page_starts_with_the_disposable_camera_fully_charged():
    f = figures(PAGE)
    assert (PAGE.capacitance_uf, PAGE.volts, PAGE.tube_ohm, PAGE.power_w, PAGE.waited_s) == (160, 320, 1, 1.2, 7)
    assert f.share == 1 and f.left_s == 0 and f.stops == 0
    assert f"{f.full_j:.1f} {f.full_s:.1f}" == "8.2 6.8"
    # The power is chosen so that the wait is the course's.
    assert f"{f.full_j / LAB_S:.1f}" == "1.2"
    assert abs(f.full_s / LAB_S - 1) < 0.03


def test_the_flash_gives_back_in_a_sixth_of_a_millisecond_what_took_seven_seconds():
    f = figures(PAGE)
    assert f"{f.tau_ms:.2f} {f.tenth_ms:.2f}" == "0.16 0.18"
    assert f"{f.peak_a:.0f} {f.peak_w / 1000:.0f} {f.mean_w / 1000:.0f}" == "320 102 51"
    # The same energy in so much less time is so much more power.
    assert f.squeeze == pytest.approx(f.full_s / (f.tau_ms / 1000), rel=1e-12)
    assert round(f.squeeze, -3) == 43_000
    # In the time R·C the tube has had 1 − 1/e² of the energy.
    assert f"{100 * (1 - math.exp(-2)):.0f}" == "86"


def test_a_cell_alone_gives_three_watts_at_most():
    best = engine.CELL_V**2 / 4 / engine.CELL_OHM
    assert f"{best:.1f}" == "2.8"
    assert max(engine.CELL_V**2 * r / (r + engine.CELL_OHM) ** 2 for r in (k / 1000 for k in range(1, 2000))) == (
        pytest.approx(best)
    )
    assert CELL_MOHM[0] <= 1000 * engine.CELL_OHM <= CELL_MOHM[1]
    f = figures(PAGE)
    assert f.cells == pytest.approx(f.mean_w / best) and round(f.cells, -3) == 18_000


def test_the_light_is_that_of_a_lamp_of_800_lumens_in_a_third_of_a_second():
    f = figures(PAGE)
    assert f"{f.full_j * engine.LUMENS_PER_WATT:.0f} {f.lamp_s:.2f}" == "287 0.36"
    assert engine.LAMP_LM == 800 and engine.LUMENS_PER_WATT == 35


def test_half_the_wait_is_half_the_energy_but_71_per_cent_of_the_voltage():
    whole = figures(PAGE)
    half = after(whole.full_s / 2)
    assert half.share == pytest.approx(0.5) and half.stops == pytest.approx(-1)
    assert f"{half.volts_now:.0f} {100 * half.volts_now / 320:.0f}" == "226 71"
    assert half.left_s == pytest.approx(whole.full_s / 2)
    # In this model the length of the flash does not depend on the charge.
    assert half.tenth_ms == whole.tenth_ms
    second = after(1.0)
    assert f"{second.volts_now:.0f} {100 * second.share:.0f}" == "122 15"


def test_from_one_watt_to_the_flash_in_under_16_doublings():
    # The trick's four oblongs: one energy, 8 J.
    assert [w * s for w, s in ((1, 8), (2, 4), (4, 2), (8, 1))] == [8] * 4
    doublings = math.log2(figures(PAGE).mean_w)
    assert 15 < doublings < 16
    assert f"{math.log2(figures(PAGE).squeeze):.1f}" == "15.4"


def test_real_flashes_are_longer_and_the_worked_example_is_shaped_otherwise():
    f = figures(PAGE)
    # The same energy in 1 ms: about 8 kW, still thousands of times the charging power.
    real_w = f.full_j / REAL_S
    assert f"{real_w / 1000:.0f} {REAL_S / (f.tau_ms / 1000):.0f}" == "8 6"
    assert 6000 < real_w / PAGE.power_w < 7000
    half, tenth = 1000 * EXAMPLE_HALF_S, 1000 * EXAMPLE_TENTH_S
    assert f"{half:.1f} {tenth:.1f} {tenth / half:.1f}" == "0.8 2.2 2.7"
    # Over a half of the peak: exp(−2t/RC) = 1/2.
    half_ms = f.tau_ms * math.log(2) / 2
    assert engine.flash_w(PAGE, half_ms) == pytest.approx(f.peak_w / 2)
    assert f"{f.tenth_ms / half_ms:.1f}" == "3.3"


def test_a_studio_sized_flash_lasts_about_as_long_as_heimann_says():
    # "Fairly long flashes of perhaps 1 ms": a large capacitor and a tube of high resistance.
    gun = figures(engine.Flash(930.0, 360.0, 6.0, TUBES_OHM[0], 12.0))
    assert f"{gun.tau_ms:.1f} {gun.full_s:.0f}" == "1.4 10"
    assert abs(gun.full_s / AMATEUR_S - 1) < 0.01


def test_twice_the_voltage_is_four_times_the_energy_and_the_same_length():
    low, high = after(250, volts=200.0), after(250, volts=400.0)
    assert high.full_j == pytest.approx(4 * low.full_j) and high.full_s == pytest.approx(4 * low.full_s)
    assert high.tau_ms == low.tau_ms


def test_the_circuit_stepped_in_time_is_the_same():
    """The capacitor filled and emptied by small steps of the charge, not by the closed forms."""
    farad, volts, step = PAGE.capacitance_uf * 1e-6, 0.0, 1e-4
    energy = 0.0
    for _ in range(20_000):
        energy += PAGE.power_w * step
    assert after(2.0).volts_now == pytest.approx(math.sqrt(2 * energy / farad), rel=1e-9)
    volts, step = PAGE.volts, PAGE.tube_ohm * farad / 20_000
    for _ in range(20_000):
        middle = volts - volts * step / 2 / (PAGE.tube_ohm * farad)
        volts -= middle * step / (PAGE.tube_ohm * farad)
    # After R·C: the voltage has fallen to 1/e, the power to 1/e².
    assert volts == pytest.approx(PAGE.volts / math.e, rel=1e-8)
    assert engine.flash_w(PAGE, 0.16) == pytest.approx(volts**2 / PAGE.tube_ohm, rel=1e-8)
    f = figures(PAGE)
    assert engine.flash_w(PAGE, f.tenth_ms) == pytest.approx(f.peak_w / 10)


def test_an_empty_capacitor_gives_no_flash():
    f = after(0)
    assert f.stored_j == f.share == f.volts_now == f.peak_w == f.mean_w == f.squeeze == f.cells == f.lamp_s == 0
    assert f.stops is None and f.left_s == f.full_s


def test_the_longest_wait_a_slider_can_ask_for_is_allowed():
    most = engine.Flash(
        engine.CAPACITANCES_UF[1], engine.VOLTS[1], engine.POWERS_W[0], engine.TUBES_OHM[0], engine.WAITS_S[1]
    )
    assert figures(most).full_s == pytest.approx(engine.WAITS_S[1]) and figures(most).share == pytest.approx(1)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"capacitance_uf": 39}, "µF, is 40 to 1000"),
        ({"volts": 501}, "V, is 100 to 500"),
        ({"power_w": 0.4}, "W, is 0.5 to 20"),
        ({"tube_ohm": 3.1}, "ohms, is 0.3 to 3"),
        ({"waited_s": -1}, "s, is 0 to 250"),
        ({"waited_s": math.nan}, "s, is 0 to 250"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        engine.Flash(**change)


@pytest.mark.parametrize("ms", [-0.1, math.inf, math.nan])
def test_refuses_a_time_before_the_flash(ms: float):
    with pytest.raises(ValueError, match="naught or more"):
        engine.flash_w(PAGE, ms)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("flashcharge")}
    assert set(found) == {"camera", "gun", "beacon", "tenth", "early", "sum"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['camera'].measured:.2f} {100 * found['camera'].deviation:.1f}" == "14.85 1.0"
    assert f"{found['gun'].measured:.2f} {100 * found['gun'].deviation:.1f}" == "60.26 0.4"
    assert f"{found['beacon'].measured:.3f}" == "1.000"
    assert f"{found['tenth'].expected:.4f} {math.log(10) / 2:.4f}" == "0.1842 1.1513"
    assert f"{found['early'].expected:.1f} {found['early'].setting['waited_s']:.2f}" == "226.3 3.41"
    assert f"{found['sum'].expected:.3f} {found['sum'].measured:.3f}" == "8.192 8.192"
