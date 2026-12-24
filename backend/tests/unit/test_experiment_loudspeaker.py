"""The singing coil's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the driver's own numbers and what follows from them (12 g and
4.95 T·m against the sheet's 13 g and 5.4 T·m), the box's shift of the resonance from 36 to 61 Hz, the boxes of 5, 20,
44 and 200 L at 30, 50 and 100 Hz, the box without a hump, the doubled magnet's 4 dB less at 50 Hz and 5 dB more at 400,
the cone's shrinking travel at steady loudness, the smallest current at the resonance, the quarter of a percent that
becomes sound, the 5 mV of the coil as a microphone, and the voltage at which the coil would strike. The closed form is
held to the equation of motion, stepped by hand; the checks' figures to their words.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import loudspeaker_coil as engine
from staunlabor.domain.experiments import loudspeaker_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
WALL = engine.Setup(mount="wall")


def level(tone_hz: float, setup: engine.Setup = PAGE) -> str:
    return f"{loudspeaker_figures(replace(setup, tone_hz=tone_hz)).level_db:.1f}"


def test_the_driver_is_the_maker_s_and_its_mass_and_force_factor_come_out_near_the_sheet():
    assert (engine.FREE_HZ, engine.MECHANICAL_Q, engine.ELECTRICAL_Q) == (36.0, 2.43, 0.66)
    assert (engine.SUSPENSION_L, engine.COIL_OHM, engine.CONE_M2, engine.LIMIT_MM) == (38.0, 5.9, 0.0129, 10.0)
    assert f"{1000 * engine.MASS_KG:.1f}" == "12.1" and f"{engine.FORCE_FACTOR:.2f}" == "4.95"
    # The sheet prints 13 g and 5.4 T·m: 7 and 8 % more.
    assert f"{1 - 1000 * engine.MASS_KG / 13:.2f}" == "0.07" and f"{1 - engine.FORCE_FACTOR / 5.4:.2f}" == "0.08"
    assert (engine.AIR_KG_M3, engine.SOUND_M_S) == (1.184, 346.1)
    # Wikipedia's four formulas, the other way round.
    stiffness, mass = engine.SPRING_N_M, engine.MASS_KG
    assert math.sqrt(stiffness / mass) / (2 * math.pi) == pytest.approx(36.0, rel=1e-12)
    assert math.sqrt(mass * stiffness) / engine.LOSS_KG_S == pytest.approx(2.43, rel=1e-12)
    assert 5.9 / engine.FORCE_FACTOR**2 * math.sqrt(mass * stiffness) == pytest.approx(0.66, rel=1e-12)
    assert f"{loudspeaker_figures(WALL).quality:.2f}" == "0.52"


def test_the_box_of_20_litres_lifts_the_resonance_from_36_to_61_hz():
    assert (PAGE.volts, PAGE.tone_hz, PAGE.mount, PAGE.box_l, PAGE.magnet) == (2.83, 50.0, "box", 20.0, 1.0)
    f = loudspeaker_figures(PAGE)
    assert f"{f.resonance_hz:.0f}" == "61" and f"{f.quality:.2f}" == "0.88" and f"{f.hump_db:.1f}" == "0.6"
    assert f"{loudspeaker_figures(WALL).resonance_hz:.0f}" == "36"
    # The air in it is 1.9 times as stiff as the suspension.
    assert f"{engine.stiffness_n_m(PAGE) / engine.SPRING_N_M - 1:.1f}" == "1.9"


def test_a_small_box_loses_the_deep_tones_and_booms_above():
    small, large = replace(PAGE, box_l=5.0), replace(PAGE, box_l=200.0)
    assert [level(30.0, s) for s in (small, PAGE, large)] == ["66.2", "75.6", "79.9"]
    assert [level(100.0, s) for s in (small, PAGE, large)] == ["90.6", "88.1", "86.8"]
    f = loudspeaker_figures(small)
    assert f"{f.resonance_hz:.0f}" == "106" and f"{f.hump_db:.1f}" == "4.1" and f"{f.corner_hz:.0f}" == "74"


def test_below_the_resonance_a_tone_in_the_hump_is_louder_than_the_middle_ones():
    """The page's status "hump": 100 Hz in 5 L, under the resonance of 106 Hz, 90.6 dB against 87.5."""
    f = loudspeaker_figures(replace(PAGE, box_l=5.0, tone_hz=100.0))
    assert f.resonance_hz > 1.03 * 100 and f"{f.level_db:.1f}" == "90.6"
    assert f"{f.level_db - f.against_db:.1f}" == "87.5"
    # The cone goes further than the steady push alone would hold it: its swing builds up.
    steady = (
        engine.FORCE_FACTOR
        * math.sqrt(2)
        * PAGE.volts
        / engine.COIL_OHM
        / engine.stiffness_n_m(replace(PAGE, box_l=5.0))
    )
    assert f.travel_mm > 1000 * steady


def test_the_box_of_44_litres_has_no_hump_and_the_deepest_corner():
    best = loudspeaker_figures(PAGE).flat_box_l
    assert best is not None and f"{best:.0f}" == "44"
    f = loudspeaker_figures(replace(PAGE, box_l=best))
    assert f.quality == pytest.approx(math.sqrt(0.5), rel=1e-12) and f.hump_db == pytest.approx(0.0, abs=1e-12)
    assert f.corner_hz == pytest.approx(f.resonance_hz, rel=1e-9) and f"{f.corner_hz:.0f}" == "49"
    corners = [loudspeaker_figures(replace(PAGE, box_l=v)).corner_hz for v in (5.0, 20.0, 40.0, 50.0, 100.0, 200.0)]
    assert all(corner > f.corner_hz for corner in corners)
    assert [f"{c:.0f}" for c in (corners[1], corners[-1])] == ["51", "51"]
    # A weak magnet brakes too little for any box, a strong one leaves the best below the slider's end.
    assert engine.flat_box_l(0.4) is None
    strong = engine.flat_box_l(2.0)
    assert strong is not None and strong < engine.SMALLEST_L


def test_the_corner_is_3_db_down_and_the_hump_is_the_response_s_highest():
    for setup in (PAGE, WALL, replace(PAGE, box_l=5.0), replace(PAGE, magnet=0.4)):
        f = loudspeaker_figures(setup)
        if f.corner_hz >= engine.LOWEST_HZ:
            at = loudspeaker_figures(replace(setup, tone_hz=f.corner_hz))
            assert at.against_db == pytest.approx(10 * math.log10(0.5), abs=1e-9)
        tones = [20 * 25 ** (i / 2000) for i in range(2001)]
        most = max(loudspeaker_figures(replace(setup, tone_hz=min(500.0, t))).against_db for t in tones)
        assert max(0.0, most) == pytest.approx(f.hump_db, abs=1e-3)


def test_a_magnet_twice_as_strong_is_4_db_quieter_at_50_hz_and_5_db_louder_at_400():
    strong = replace(PAGE, magnet=2.0)
    assert (level(50.0), level(50.0, strong)) == ("84.1", "80.1")
    assert (level(400.0), level(400.0, strong)) == ("87.6", "92.4")
    # The brake grows with the square of the field: here it is 79 % of all braking.
    brake = engine.damping_kg_s(PAGE) - engine.LOSS_KG_S
    assert engine.damping_kg_s(strong) - engine.LOSS_KG_S == pytest.approx(4 * brake, rel=1e-12)
    assert f"{100 * brake / engine.damping_kg_s(PAGE):.0f}" == "79"


def test_every_octave_up_the_cone_goes_a_quarter_as_far_and_is_as_loud():
    f = {tone: loudspeaker_figures(replace(PAGE, tone_hz=tone)) for tone in (50.0, 100.0, 200.0, 400.0)}
    assert [f"{f[t].travel_mm:.2f}" for t in f] == ["1.90", "0.75", "0.18", "0.04"]
    assert [level(t) for t in f] == ["84.1", "88.1", "87.8", "87.6"]
    assert f[200.0].travel_mm / f[400.0].travel_mm == pytest.approx(4.0, abs=0.1)


def test_at_the_resonance_the_loudspeaker_takes_the_least_current():
    at = loudspeaker_figures(replace(PAGE, tone_hz=loudspeaker_figures(PAGE).resonance_hz))
    assert f"{at.current_a:.2f}" == "0.10" and f"{at.ohms:.1f}" == "27.6"
    assert at.current_phase == pytest.approx(0.0, abs=1e-12)
    for tone in (20.0, 50.0, 58.0, 65.0, 100.0, 500.0):
        assert loudspeaker_figures(replace(PAGE, tone_hz=tone)).current_a > at.current_a
    # Of the amplifier's 2.83 V the moving coil answers 2.2.
    assert f"{at.back_v:.1f}" == "2.2"
    # A weak magnet's coil answers little, a strong one's nearly all: "almost by itself" would hold for neither.
    backs = [loudspeaker_figures(replace(PAGE, magnet=m, tone_hz=at.resonance_hz)).back_v for m in (0.4, 2.0)]
    assert [f"{v:.2f}" for v in backs] == ["1.05", "2.65"]
    assert f"{loudspeaker_figures(replace(PAGE, tone_hz=400.0)).current_a:.2f}" == "0.47"


def test_a_quarter_of_a_percent_of_the_power_becomes_sound():
    assert f"{100 * loudspeaker_figures(replace(PAGE, tone_hz=500.0)).efficiency:.2f}" == "0.26"


def test_the_cone_strikes_from_15_volts_on_at_50_hz():
    assert not loudspeaker_figures(replace(PAGE, volts=14.0)).strikes
    assert loudspeaker_figures(replace(PAGE, volts=15.0)).strikes
    # Everything grows with the voltage alike.
    twice = loudspeaker_figures(replace(PAGE, volts=5.66))
    assert twice.travel_mm == pytest.approx(2 * loudspeaker_figures(PAGE).travel_mm, rel=1e-12)


def test_backwards_the_coil_is_a_microphone_of_5_mv_at_a_millimetre_a_second():
    assert f"{engine.FORCE_FACTOR * 0.001 * 1000:.0f}" == "5"


def test_the_closed_form_is_the_motion_the_equations_give():
    """``M·x″ + R·x′ + k·x = Bl·i`` with ``i = (U − Bl·v)/R_e``, stepped by Runge and Kutta until steady."""
    for setup in (PAGE, replace(WALL, tone_hz=30.0), replace(PAGE, tone_hz=120.0, box_l=5.0, magnet=1.5)):
        f, omega = loudspeaker_figures(setup), 2 * math.pi * setup.tone_hz
        bl, stiffness = engine.FORCE_FACTOR * setup.magnet, engine.stiffness_n_m(setup)

        def rate(t: float, x: float, v: float, setup=setup, omega=omega, bl=bl, stiffness=stiffness):
            current = (math.sqrt(2) * setup.volts * math.sin(omega * t) - bl * v) / engine.COIL_OHM
            return v, (bl * current - engine.LOSS_KG_S * v - stiffness * x) / engine.MASS_KG

        steps = 400
        dt = 1 / setup.tone_hz / steps
        x = v = t = 0.0
        seen = []
        for n in range(30 * steps):
            if n >= 29 * steps:
                seen.append((t, x))
            a = rate(t, x, v)
            b = rate(t + dt / 2, x + dt / 2 * a[0], v + dt / 2 * a[1])
            c = rate(t + dt / 2, x + dt / 2 * b[0], v + dt / 2 * b[1])
            d = rate(t + dt, x + dt * c[0], v + dt * c[1])
            x += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
            v += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
            t += dt
        for at, where in seen:
            assert 1000 * where == pytest.approx(f.travel_mm * math.sin(omega * at + f.travel_phase), abs=1e-5)


def test_current_and_power_are_those_of_the_loudspeaker_s_resistance():
    for tone in (20.0, 61.0, 300.0):
        f, omega = loudspeaker_figures(replace(PAGE, tone_hz=tone)), 2 * math.pi * tone
        moving = engine.LOSS_KG_S + 1j * (omega * engine.MASS_KG - engine.stiffness_n_m(PAGE) / omega)
        ohms = engine.COIL_OHM + engine.FORCE_FACTOR**2 / moving
        assert f.ohms == pytest.approx(abs(ohms), rel=1e-12)
        assert f.current_phase == pytest.approx(-cmath.phase(ohms), abs=1e-12)
        assert f.force_n == pytest.approx(math.sqrt(2) * engine.FORCE_FACTOR * f.current_a, rel=1e-12)
        speed = f.back_v / engine.FORCE_FACTOR
        warm = f.current_a**2 * engine.COIL_OHM + speed**2 * engine.LOSS_KG_S
        assert f.power_w == pytest.approx(warm, rel=1e-12)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for field, bad, words in (
        ("volts", 0.0, "0.5 to 20 volts"),
        ("volts", math.nan, "0.5 to 20 volts"),
        ("tone_hz", 501.0, "between 20 and 500 Hz"),
        ("mount", "car", "in a box or in a wall"),
        ("box_l", 4.0, "5 to 200 litres"),
        ("magnet", 2.1, r"0\.4 to 2 times"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **{field: bad})


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("loudspeaker")}
    assert list(found) == ["box_tone", "box_quality", "loudness", "peak", "share", "flat_box"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["flat_box"]
    assert f"{found['box_tone'].measured:.1f}" == "61.3" and f"{found['box_quality'].measured:.3f}" == "0.884"
    assert f"{found['loudness'].measured:.1f}" == "87.6"
    assert f"{found['peak'].expected:.1f}" == "27.6" and f"{found['share'].expected:.2f}" == "0.26"
    assert f"{found['flat_box'].expected:.1f}" == "44.4"
    # The step's two numbers: the quality without a box, and how much stiffer the springs may get.
    free = 1 / (1 / 2.43 + 1 / 0.66)
    assert f"{free:.3f}" == "0.519" and f"{0.5 / free**2:.3f}" == "1.856"
