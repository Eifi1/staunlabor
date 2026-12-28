"""Light under the ocean (the page ``glassfibre``): the figures its texts state, against the sources' numbers and against a pulse followed
kilometre by kilometre.

Every figure in the page's sentences is asserted here: the shares left, the window, the photons and where the last is left, how few
amplifiers carry the pulse across, what twice as many are worth, the delay; the refusals; the check cases.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glassfibre_figures as figures
from staunlabor.domain.experiments import glassfibre_moment as moment
from staunlabor.domain.experiments.fibre_loss import (
    AMPLIFIERS,
    GROUP_INDEX,
    LENGTH_KM,
    LIGHT_KM_S,
    PLANCK,
    PULSE_S,
    PULSE_W,
    WAVE_NM,
    Setup,
    clearest_nm,
    loss_db_km,
)

pytestmark = pytest.mark.unit

OCEAN = 6600.0
#: The loss of the first fibres, dB/km, and the one Kao and Hockham aimed at (the academy's scientific background, 2009).
FIRST_FIBRES = 1000.0
KAOS_AIM = 20.0
#: MAREA: from one amplifier to the next, km (Infinera, 2021), and its length, km (Wikipedia).
MAREA_SPAN = 56.0
MAREA_KM = 6605.0
#: The longest sea cables without powered repeaters in 2014, km, and how far apart their unpowered ones stood (Wikipedia, "Submarine
#: communications cable": "these require unpowered repeaters to be positioned every 100 km").
UNREPEATERED_KM = 380.0
UNPOWERED_EVERY_KM = 100.0
#: The least loss measured in a fibre of solid glass, dB/km (Khrapko and others 2024, as Wikipedia's "Optical fiber" quotes it).
RECORD_DB_KM = 0.14
#: The water's band in the glass, nm (Corning's sheet PI-1463 gives the loss at 1383 nm on its own, after ageing in hydrogen).
WATER_NM = 1383
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def ocean(amplifiers: int = 0, **other: float) -> Setup:
    return Setup(**{"length_km": OCEAN, "amplifiers": amplifiers, **other})


def times(setup: Setup) -> float:
    clear = figures(setup).clear_log10
    assert clear is not None
    return 10**clear


def left(km: float) -> float:
    return 10 ** (-loss_db_km(1550) * km / 10)


def test_a_hundred_kilometres_leave_a_hundredth_and_two_hundred_a_ten_thousandth():
    f = figures(ocean())
    assert round(f.after_km_pct, 1) == 95.5
    assert round(f.hundredth_km) == 100
    assert left(100) == pytest.approx(0.01, rel=0.01)
    assert left(200) == pytest.approx(0.0001, rel=0.02)
    assert [10 ** (-db / 10) for db in (10, 20)] == pytest.approx([0.1, 0.01])


def test_the_loss_keeps_to_the_data_sheets_greatest_values():
    assert [round(loss_db_km(nm), 2) for nm in (1310, 1550)] == [0.35, 0.20]
    for nm, most in ((1310, 0.35), (1490, 0.24), (1550, 0.20), (1625, 0.23)):
        assert 0.9 * most < loss_db_km(nm) <= most


def test_the_glass_is_clearest_at_1573_nanometres_and_red_light_is_soon_gone():
    assert clearest_nm() == 1573
    assert all(loss_db_km(nm) >= loss_db_km(1573) for nm in range(600, 1701))
    # The charts draw the loss from 0.1 to 10 dB/km.
    assert all(0.1 < loss_db_km(nm) < 10 for nm in range(600, 1701))
    assert round((1550 / 650) ** 4) == 32
    assert round(figures(ocean(wave_nm=650)).hundredth_km, 1) == 3.7


def test_the_first_fibres_lost_in_twenty_metres_what_kao_wanted_to_lose_in_a_kilometre():
    assert pytest.approx(0.01) == 10 ** (-FIRST_FIBRES * 0.020 / 10)
    assert pytest.approx(0.01) == 10 ** (-KAOS_AIM * 1 / 10)


def test_a_pulse_has_780_000_photons_and_one_is_left_after_295_kilometres():
    f = figures(ocean())
    photon_j = PLANCK * LIGHT_KM_S * 1000 / 1550e-9
    assert pytest.approx(1e-13) == PULSE_W * PULSE_S
    assert round(photon_j * 1e19, 2) == 1.28
    assert 10**f.sent_log10 == pytest.approx(PULSE_W * PULSE_S / photon_j)
    assert round(10**f.sent_log10, -4) == 780_000
    assert (f.end, round(f.last_photon_km), f.reach_km) == ("dark", 295, f.last_photon_km)
    assert round(f.last_photon_km, -2) == 300
    # Kilometre by kilometre.
    photons, km = 10**f.sent_log10, 0
    while photons * left(1) >= 1:
        photons, km = photons * left(1), km + 1
    assert km == 295
    assert (round(10 * f.sent_log10, 1), round(f.loss_db_km, 4)) == (58.9, 0.1997)
    # A pulse twice as bright.
    assert round(10 * math.log10(2) / f.loss_db_km) == 15
    assert f.last_photon_km < UNREPEATERED_KM < OCEAN


def test_after_300_kilometres_less_than_one_photon_is_left_on_average_but_often_still_one():
    photons = 10 ** figures(ocean()).sent_log10 * left(300)
    assert photons == pytest.approx(0.8, abs=0.005)
    # By Poisson's law at least one arrives in more than half of all pulses: the card says "on average", not "none".
    assert 1 - math.exp(-photons) == pytest.approx(0.55, abs=0.005)


def test_at_the_clearest_wavelength_the_losses_slopes_balance_and_not_the_losses():
    def scattering(nm: float) -> float:
        return 0.97 / (nm / 1000) ** 4

    def absorption(nm: float) -> float:
        return 6.65e12 * math.exp(-52.67 / (nm / 1000))

    assert scattering(1573) / absorption(1573) == pytest.approx(8.3, abs=0.2)
    falls = scattering(1572.5) - scattering(1573.5)
    rises = absorption(1573.5) - absorption(1572.5)
    assert rises == pytest.approx(falls, rel=0.02)


@pytest.mark.parametrize("code", LANGUAGES)
def test_the_words_state_the_sources_values(code):
    text = json.loads((LOCALES / f"exhibits/glassfibre/{code}.json").read_text(encoding="utf8"))["experiments"][
        "glassfibre"
    ]
    answer = text["sweet"]["answer"].replace("\u00a0", " ")
    assert f"{UNREPEATERED_KM:.0f} km" in answer
    assert f"{UNPOWERED_EVERY_KM:.0f} km" in answer
    assert f"{RECORD_DB_KM} dB/km" in text["computed"]["assumed"].replace("\u00a0", " ").replace("0,", "0.")
    assert str(WATER_NM) in text["computed"]["left_out"]
    # The record is a clearer fibre than the model's, and the water lies between the two wavelengths the model is fitted at.
    assert loss_db_km(clearest_nm()) > RECORD_DB_KM
    assert 1310 < WATER_NM < 1550


def test_twenty_nine_amplifiers_just_carry_it_across_and_twenty_eight_do_not():
    ends = [figures(ocean(n)).end for n in range(201)]
    assert ends == ["dark"] * 22 + ["drowned"] * 7 + ["arrives"] * 172
    assert 1 < times(ocean(29)) < 1.1
    gains = [10 ** (loss_db_km(1550) * figures(ocean(n)).span_km / 10) for n in (29, 58)]
    assert (round(gains[0], -3), round(gains[1], -1)) == (25_000, 170)
    assert round(times(ocean(58)) / times(ocean(29))) == 73


def test_marea_has_an_amplifier_every_56_kilometres_and_the_pulse_stands_far_out():
    f = figures(ocean(117))
    assert round(f.span_km) == MAREA_SPAN == round(MAREA_KM / 118)
    assert round(times(ocean(117))) == 552


def test_the_chain_worked_amplifier_by_amplifier():
    for count in (25, 29, 65, 117):
        setup = ocean(count)
        f = figures(setup)
        gain = 1 / left(f.span_km)
        signal, noise = sent, _ = 10**f.sent_log10, 0.0
        lost_at = None
        for k in range(1, count + 1):
            signal, noise = signal / gain * gain, noise / gain * gain + gain - 1
            if noise >= sent and lost_at is None:
                lost_at = k
        assert noise == pytest.approx(10**f.noise_log10)
        assert signal / noise == pytest.approx(times(setup))
        assert f.reach_km == pytest.approx(OCEAN if lost_at is None else lost_at * f.span_km)


def test_the_check_cases_steps_add_up():
    f = figures(ocean(65))
    gain = 1 / left(f.span_km)
    assert (f.span_km, round(f.loss_db_km * f.span_km, 2)) == (100, 19.97)
    assert (round(gain, 2), round(gain - 1, 2), round(65 * (gain - 1))) == (99.25, 98.25, 6386)
    assert round(times(ocean(65))) == 122


def test_a_real_amplifiers_own_light_is_two_to_three_times_the_least():
    # Noise figures of 6 to 8 dB against an ideal one's 3 dB (Wikipedia).
    assert [round(10 ** ((db - 3) / 10)) for db in (6, 8)] == [2, 3]


def test_the_ocean_takes_32_milliseconds_and_empty_space_would_take_22():
    f = figures(ocean())
    assert (round(f.delay_ms), round(2 * f.delay_ms)) == (32, 65)
    assert round(1000 * OCEAN / LIGHT_KM_S) == 22
    assert round(GROUP_INDEX, 3) == 1.468


def test_the_pulse_dims_on_every_stretch_and_is_whole_behind_every_amplifier():
    setup = ocean(65)
    f = figures(setup)
    assert moment(setup, 0).noise_log10 is None
    before, behind = moment(setup, 299.999), moment(setup, 300)
    assert (before.passed, behind.passed) == (2, 3)
    assert before.photons_log10 == pytest.approx(f.arriving_log10, abs=1e-4)
    assert behind.photons_log10 == pytest.approx(f.sent_log10)
    end = moment(setup, OCEAN)
    assert (end.passed, end.ms) == (65, pytest.approx(f.delay_ms))
    assert end.photons_log10 == pytest.approx(f.arriving_log10)
    assert 10 ** (end.photons_log10 - end.noise_log10) == pytest.approx(times(setup))


def test_a_lost_pulse_stops_where_it_is_lost():
    dark = moment(ocean(), OCEAN)
    assert (dark.photons_log10, dark.passed) == (0, 0)
    drowned = moment(ocean(28), OCEAN)
    assert (drowned.passed, drowned.passed * figures(ocean(28)).span_km) == (
        23,
        pytest.approx(figures(ocean(28)).reach_km),
    )
    assert drowned.noise_log10 >= drowned.photons_log10


def test_the_sliders_corners_give_an_answer():
    for nm in WAVE_NM:
        for km in LENGTH_KM:
            for count in AMPLIFIERS:
                f = figures(Setup(nm, km, count))
                assert 0 < f.reach_km <= km
                # The chart of the photons ends at three million.
                assert 0 < f.sent_log10 < 6


@pytest.mark.parametrize(
    "wrong",
    [
        {"wave_nm": 599.0},
        {"wave_nm": 1701.0},
        {"length_km": 99.0},
        {"length_km": math.nan},
        {"amplifiers": -1},
        {"amplifiers": 201},
        {"amplifiers": 2.5},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


@pytest.mark.parametrize("km", [-1.0, OCEAN + 1, math.nan])
def test_it_refuses_a_place_outside_the_cable(km):
    with pytest.raises(ValueError, match="the way must be"):
        moment(ocean(), km)


def test_the_check_cases_hold():
    found = results("glassfibre")
    assert [r.key for r in found] == ["kilometre", "window", "infrared", "delay", "photon", "clear"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["photon", "clear"]
