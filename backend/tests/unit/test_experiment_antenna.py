"""The aerial's engine against the physics its page states.

Every figure in the page's words is asserted here: the half waves and the resonant rods of FM radio, digital radio, phone and
Wi-Fi; what a 15 cm rod gets at 100 MHz, bare and with a coil; the half as long rod's share; the full wave's silence and the one and
a half waves'; the resistance and the reactance against integrals of the sent waves and of the field along the rod; and the
checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dipole_antenna as engine

pytestmark = pytest.mark.unit

FM = engine.wavelength_m(100.0)


#: Wikipedia, "Dipole antenna", "Integral methods": the induced EMF method is "better than about 10% as long as the
#: wavelength-to-element diameter ratio is greater than about 60".
METHOD_GOOD_TO_PCT = 10
METHOD_NEEDS_RATIO = 60


def _at(waves: float, coil: bool = False, mhz: float = 100.0) -> engine.AntennaFigures:
    return engine.figures(engine.Setup(mhz, waves * engine.wavelength_m(mhz), coil))


def test_the_rods_are_a_little_under_half_a_wave_from_radio_to_wifi():
    words = {
        100.0: ("300", "150", "144"),
        200.0: ("150", "75", "72"),
        900.0: ("33", "17", "16"),
        1800.0: ("17", "8", "8"),
        2442.0: ("12", "6", "6"),
    }
    for mhz, (wave, half, fits) in words.items():
        f = _at(0.5, mhz=mhz)
        got = (f.wavelength_m, f.half_m, f.resonant_m)
        assert tuple(f"{100 * v:.0f}" for v in got) == (wave, half, fits), mhz
    assert f"{100 * _at(0.5, mhz=1800.0).resonant_m:.1f}" == "8.0"
    assert f"{100 * _at(0.5, mhz=2442.0).resonant_m:.1f}" == "5.9"
    # Four per cent under half a wave; half of the phone's rod is four centimetres, of the radio's 72.
    assert f"{100 * (1 - 2 * engine.RESONANT_WAVES):.0f}" == "4"
    assert f"{50 * _at(0.5, mhz=1800.0).resonant_m:.0f}" == "4" and f"{50 * _at(0.5).resonant_m:.0f}" == "72"
    # The radio's wave is eighteen times as long as the phone's.
    assert engine.wavelength_m(100.0) / engine.wavelength_m(1800.0) == pytest.approx(18)


def test_a_rod_as_long_as_a_phone_gets_next_to_nothing_of_fm_radio():
    start = engine.Setup()
    assert (start.frequency_mhz, start.length_m, start.coil) == (100.0, 0.15, False)
    bare = engine.figures(start)
    assert f"{100 * bare.share:.3f}" == "0.003"
    assert f"{1 / 20:.2f}" == f"{bare.waves:.2f}"
    coiled = engine.figures(engine.Setup(coil=True))
    assert f"{100 * coiled.share:.0f}" == "2" and f"{100 * coiled.heat:.0f}" == "98"
    assert 600 < coiled.share / bare.share < 800


def test_the_resonant_rod_gets_99_percent_and_exactly_half_a_wave_92():
    fits = _at(engine.RESONANT_WAVES)
    assert f"{100 * fits.share:.0f}" == "99" and f"{100 * _at(0.5).share:.0f}" == "92"
    assert fits.current == pytest.approx(1) and abs(fits.reactance_ohm or 0) < 1e-9
    assert f"{fits.radiation_ohm:.0f}" == "65"
    # The same at every frequency: only the length in wavelengths counts.
    for mhz in (30.0, 900.0, 3000.0):
        assert _at(0.3, mhz=mhz).share == pytest.approx(_at(0.3).share, rel=1e-12)


def test_half_the_rod_gets_1_percent_bare_and_64_with_a_coil():
    half = engine.RESONANT_WAVES / 2
    assert f"{100 * _at(half).share:.0f}" == "1"
    assert f"{100 * _at(half, coil=True).share:.0f}" == "64"
    # The rod's resistance at a quarter of a wave is well under a quarter of the half wave's 73 Ω.
    assert (_at(0.25).radiation_ohm or 0) < 73 / 4


def test_a_short_rod_s_resistance_falls_with_the_square_of_its_length():
    tenth, twentieth = _at(0.1), _at(0.05)
    assert f"{tenth.radiation_ohm:.0f}" == "2"
    assert (tenth.radiation_ohm or 0) / (twentieth.radiation_ohm or 1) == pytest.approx(4, rel=0.02)
    # Bare, a tenth of a wave gets 0.03 %; with the coil 12 %, and 87 % of the power heats the wire.
    assert f"{100 * tenth.share:.2f}" == "0.03"
    coiled = _at(0.1, coil=True)
    assert f"{100 * coiled.share:.0f}" == "12" and f"{100 * coiled.heat:.0f}" == "87"


def test_a_full_wave_lets_nothing_through_the_middle_and_one_and_a_half_resonate_again():
    full = _at(1.0)
    assert full.share < 1e-20 and full.radiation_ohm is None and full.reactance_ohm is None
    shares = {w / 1000: engine.share(w / 1000) for w in range(1050, 1501)}
    best = max(shares, key=shares.__getitem__)
    assert 1.44 < best < 1.48 and shares[best] > 0.85
    assert all(engine.share(w / 1000) <= 1 for w in range(40, 1501))


def test_the_reactance_tells_too_short_from_too_long_only_around_half_a_wave():
    for waves, sign in ((0.3, -1), (0.45, -1), (0.55, 1), (0.9, 1), (1.1, -1), (1.2, -1), (1.4, -1)):
        assert sign * (_at(waves).reactance_ohm or 0) > 0, waves


def test_the_resistance_is_what_the_rod_sends_out_in_every_direction():
    """``P = ½·I²·R`` against the far field ``[cos(½kℓ·cos θ) − cos(½kℓ)]/sin θ`` summed over the sphere."""
    steps = 4000
    for waves in (0.1, 0.3, 0.48, 0.7, 1.3):
        half = math.pi * waves
        total = 0.0
        for i in range(steps):
            t = (i + 0.5) * math.pi / steps
            total += (math.cos(half * math.cos(t)) - math.cos(half)) ** 2 / math.sin(t)
        sent = engine.ZETA_OHM / (2 * math.pi) * total * math.pi / steps / math.sin(half) ** 2
        assert _at(waves).radiation_ohm == pytest.approx(sent, rel=1e-5)


def test_the_reactance_is_the_field_along_the_rod_against_its_current():
    """The near field of a sine current at the rod's own surface, integrated with the current (King's three waves: from both
    tips and from the middle)."""
    steps = 40_000
    for waves in (0.1, 0.25, 0.48, 0.6, 1.2):
        k, half, radius = 2 * math.pi, waves / 2, engine.THICK / 2
        total = 0.0
        for i in range(steps):
            z = (i + 0.5) * half / steps
            r1, r2, r0 = (math.hypot(radius, z - half), math.hypot(radius, z + half), math.hypot(radius, z))
            field = sum(c * math.cos(k * r) / r for c, r in ((1, r1), (1, r2), (-2 * math.cos(k * half), r0)))
            total += field * math.sin(k * (half - z))
        found = engine.ZETA_OHM / (4 * math.pi) * 2 * total * half / steps / math.sin(k * half) ** 2
        # The closed form puts the radius in only where it is small beside the length.
        assert _at(waves).reactance_ohm == pytest.approx(found, rel=0.01, abs=1.0)


def test_the_coil_helps_every_rod_that_is_too_short_and_no_other():
    for waves in (0.04, 0.1, 0.2, 0.3, 0.4, 0.46):
        assert _at(waves, coil=True).share > _at(waves).share and _at(waves, coil=True).loaded
    for waves in (engine.RESONANT_WAVES, 0.5, 0.9, 1.2):
        assert _at(waves, coil=True) == _at(waves)
    # The band drawn, 34 units high for the fitting rod, stays within 57 units of the rod: off the words above and below it.
    highest = max(
        _at(w / 100, coil=c).current * (math.sin(math.pi * w / 100) if w < 50 else 1)
        for w in range(4, 151)
        for c in (False, True)
    )
    assert 34 * highest < 57


def test_the_page_s_assumptions_are_the_ones_it_names():
    assert engine.THICK == 1 / 1000 and engine.COIL_Q == 100.0
    # The method's accuracy is the source's, and the page's rod lies well inside its condition.
    assert 1 / engine.THICK > METHOD_NEEDS_RATIO
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/antenna/de-CH.json"
    solved = json.loads(path.read_text(encoding="utf8"))["experiments"]["antenna"]["computed"]["solved"]
    solved = solved.replace("\u00a0", " ")
    assert f"auf etwa {METHOD_GOOD_TO_PCT} % genau" in solved and f"mehr als {METHOD_NEEDS_RATIO}-mal" in solved
    assert f"{1000 * engine.THICK * FM:.0f}" == "3"
    assert engine.FREQUENCY_MHZ == (30.0, 3000.0) and engine.WAVES == (0.04, 1.5)


def test_the_engine_refuses_what_the_page_cannot_be():
    for mhz in (29.0, 3001.0, math.nan):
        with pytest.raises(ValueError, match="30 to 3000 MHz"):
            engine.Setup(frequency_mhz=mhz)
    for length in (0.1, 4.6, math.nan):
        with pytest.raises(ValueError, match=r"0\.04 to 1\.5 wavelengths"):
            engine.Setup(length_m=length)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("antenna")}
    assert list(found) == ["half", "resistance", "reactance", "short", "cut", "coil"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['half'].expected:.3f}" == "1.499"
    assert f"{found['resistance'].expected:.1f}" == "73.1"
    assert found["reactance"].expected == 42.5
    assert f"{found['short'].expected:.2f}" == "1.97"
    assert f"{found['cut'].expected:.2f}" == "1.43" and f"{found['cut'].measured:.2f}" == "1.44"
    assert f"{100 * found['coil'].expected:.0f}" == "87"
    # The step's figures: 1377 Ω, the wire a hundredth of it, beside 1.97 Ω.
    reactance = 120 / (math.pi / 10) * (math.log(100) - 1)
    assert f"{reactance:.0f}" == "1377" and f"{reactance / 100:.1f}" == "13.8"
    # The page's rod: 1 % more resistance than the source's short rod, under 1 % less heat in the coil; its wire 13 Ω.
    assert f"{100 * found['short'].deviation:.0f}" == "1" and found["coil"].deviation < 0.01
    assert f"{-(_at(0.1).reactance_ohm or 0) / engine.COIL_Q:.0f}" == "13"
    # The bracket beside the monopole's 21.25 Ω in the source does not give it.
    bracket = 2 * engine._si(math.pi / 2) - 0.5 * engine._si(math.pi)
    assert f"{engine.ZETA_OHM / (4 * math.pi) * bracket:.0f}" == "54"
    assert f"{engine.ZETA_OHM / (8 * math.pi) * engine._si(2 * math.pi):.1f}" == "21.3"
