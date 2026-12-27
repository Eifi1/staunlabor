"""Far thunder: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: what a kilometre takes, what is left after
five, how far each tone comes, the foghorn; the engine against all 24 rows of the handbook's table; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import distantthunder_figures as figures
from staunlabor.domain.experiments import sound_absorption_air as engine

pytestmark = pytest.mark.unit

PAGE = engine.Way()
KM = replace(PAGE, distance_m=1000.0)
FOG = engine.Way(10_000.0, 10.0, 100.0)
HZ = {hz: i for i, hz in enumerate(engine.BANDS_HZ)}
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"

#: M. J. Crocker's Handbook of Acoustics (1998), as Wikibooks prints it: dB/km at 62.5, 125 … 8000 Hz, by °C and % of humidity.
TABLE_HZ = (62.5, 125, 250, 500, 1000, 2000, 4000, 8000)
TABLE = {
    (30, 10): (0.362, 0.958, 1.82, 3.40, 8.67, 28.5, 96.0, 260),
    (30, 20): (0.212, 0.725, 1.87, 3.41, 6.00, 14.5, 47.1, 165),
    (30, 30): (0.147, 0.543, 1.68, 3.67, 6.15, 11.8, 32.7, 113),
    (30, 50): (0.091, 0.351, 1.25, 3.57, 7.03, 11.7, 24.5, 73.1),
    (30, 70): (0.065, 0.256, 0.963, 3.14, 7.41, 12.7, 23.1, 59.3),
    (30, 90): (0.051, 0.202, 0.775, 2.71, 7.32, 13.8, 23.5, 53.5),
    (20, 10): (0.370, 0.775, 1.58, 4.25, 14.1, 45.3, 109, 175),
    (20, 20): (0.260, 0.712, 1.39, 2.60, 6.53, 21.5, 74.1, 215),
    (20, 30): (0.192, 0.615, 1.42, 2.52, 5.01, 14.1, 48.5, 166),
    (20, 50): (0.123, 0.445, 1.32, 2.73, 4.66, 9.86, 29.4, 104),
    (20, 70): (0.090, 0.339, 1.13, 2.80, 4.98, 9.02, 22.9, 76.6),
    (20, 90): (0.071, 0.272, 0.966, 2.71, 5.30, 9.06, 20.2, 62.6),
    (10, 10): (0.342, 0.788, 2.29, 7.52, 21.6, 42.3, 57.3, 69.4),
    (10, 20): (0.271, 0.579, 1.20, 3.27, 11.0, 36.2, 91.5, 154),
    (10, 30): (0.225, 0.551, 1.05, 2.28, 6.77, 23.5, 76.6, 187),
    (10, 50): (0.160, 0.486, 1.05, 1.90, 4.26, 13.2, 46.7, 155),
    (10, 70): (0.122, 0.411, 1.04, 1.93, 3.66, 9.66, 32.8, 117),
    (10, 90): (0.097, 0.348, 0.996, 2.00, 3.54, 8.14, 25.7, 92.4),
    (0, 10): (0.424, 1.30, 4.00, 9.25, 14.0, 16.6, 19.0, 26.4),
    (0, 20): (0.256, 0.614, 1.85, 6.16, 17.7, 34.6, 47.0, 58.1),
    (0, 30): (0.219, 0.469, 1.17, 3.73, 12.7, 36.0, 69.0, 95.2),
    (0, 50): (0.181, 0.411, 0.821, 2.08, 6.83, 23.8, 71.0, 147),
    (0, 70): (0.151, 0.390, 0.763, 1.61, 4.64, 16.1, 55.5, 153),
    (0, 90): (0.127, 0.367, 0.760, 1.45, 3.66, 12.1, 43.2, 138),
}
#: World Meteorological Organization, International Cloud Atlas: thunder "is usually not heard" from farther, km.
WMO_KM = 20
#: Bass and Losely 1975 (abstract): the thunders, the band, Hz, and within how many dB their corrected spectra agree.
THUNDERS, BAND_HZ, WITHIN_DB, YEAR = 6, (50, 500), 5, 1975
#: Few 1986, p. 53: below this pitch "the total attenuation is insignificant". Wikipedia, "Diaphone": the "Type F"'s tone.
FEW_HZ, DIAPHONE_HZ = 100, 250


def _texts() -> dict[str, dict[str, object]]:
    return json.loads((LOCALES / "exhibits/distantthunder/de-CH.json").read_text(encoding="utf-8"))["experiments"]


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text: object = _texts()["distantthunder"]
    for part in key.split("."):
        assert isinstance(text, dict)
        text = text[part]
    return str(text).replace("\u00a0", " ")


@pytest.mark.parametrize(("air", "row"), TABLE.items())
def test_the_air_takes_what_the_handbooks_table_says_within_two_and_a_half_percent(air, row):
    for hz, db_km in zip(TABLE_HZ, row, strict=True):
        assert engine.air_db_per_m(hz, *air) * 1000 == pytest.approx(db_km, rel=0.026)


def test_a_kilometre_takes_a_tenth_of_a_decibel_from_the_bass_and_78_from_the_highest():
    lost = figures(KM).lost_db
    text = said("model.numbers")
    for hz, part in ((63, "63 Hz {:.1f} dB"), (1000, "1000 Hz {:.1f} dB"), (8000, "8000 Hz {:.0f} dB")):
        assert part.format(lost[HZ[hz]]) in text
    assert (PAGE.celsius, PAGE.humidity) == (20, 70) and "20 °C und 70 % Luftfeuchte" in text
    assert f"unter {FEW_HZ} Hz" in text


def test_after_five_kilometres_the_bass_is_left():
    assert PAGE.distance_m == 5000
    left = [100 * share for share in figures(PAGE).left]
    text = said("model.numbers")
    for hz, part in ((63, "63 Hz noch {:.0f} %"), (500, "500 Hz {:.0f} %"), (1000, "1000 Hz {:.0f} %")):
        assert part.format(left[HZ[hz]]) in text
    assert f"2000 Hz {left[HZ[2000]]:.1f} %" in text


def test_shares_multiply_kilometre_by_kilometre():
    one, five = figures(KM).left, figures(PAGE).left
    assert five == pytest.approx([share**5 for share in one])
    text = said("sweet.answer")
    assert (
        f"Von 63 Hz lässt ein Kilometer {100 * one[0]:.0f} % des Drucks übrig, von 2000 Hz {100 * one[5]:.0f} %" in text
    )
    assert f"{100 * five[0]:.0f} % und {100 * five[5]:.1f} %" in text


def test_20_db_less_is_a_tenth_of_the_pressure_and_40_a_hundredth():
    for metres in (100.0, 5000.0):
        found = figures(replace(PAGE, distance_m=metres))
        assert found.left == pytest.approx([10 ** (-db / 20) for db in found.lost_db])
    assert "ein Zehntel" in said("model.law") and "ein Hundertstel" in said("model.law")


def test_every_tone_has_its_reach_and_it_falls_from_octave_to_octave():
    reach = figures(PAGE).reach_km
    text = said("model.reach")
    assert f"125 Hz {reach[1]:.0f} km" in text and f"1000 Hz {reach[4]:.1f} km" in text
    assert round(1000 * reach[7], -1) == 260 and "8000 Hz 260 m" in text
    assert all(a > b for a, b in pairwise(reach))
    # There a tenth is left indeed, and the reach does not hang on where the flash is.
    assert figures(replace(PAGE, distance_m=1000 * reach[4])).left[4] == pytest.approx(0.1)
    assert figures(KM).reach_km == pytest.approx(reach)


def test_in_every_air_of_the_page_a_higher_tone_loses_more():
    for celsius in range(-10, 36, 5):
        for humidity in range(10, 101, 10):
            found = figures(engine.Way(20_000.0, celsius, humidity))
            assert all(a < b for a, b in pairwise(found.lost_db))
            # So the pitch found by halving is the only one, never under the status line's 63 Hz, and what the charts' scales hold.
            assert found.tenth_hz is not None and found.tenth_hz > 75
            assert min(found.reach_km) > 0.05 and max(found.reach_km) < 1000


def test_the_pitch_of_which_a_tenth_arrives_sinks_as_the_flash_moves_away():
    pitches = [figures(replace(PAGE, distance_m=metres)).tenth_hz for metres in (1000.0, 5000.0, 20_000.0)]
    assert [round(hz or 0, -1) for hz in pitches] == [3650, 750, 230]
    hz = pitches[1] or 0.0
    assert engine.air_db_per_m(hz, PAGE.celsius, PAGE.humidity) * PAGE.distance_m == pytest.approx(20)
    assert figures(replace(PAGE, distance_m=100.0)).tenth_hz is None
    assert engine.HALVINGS == 50 and "50-mal" in said("computed.solved")


def test_dry_air_takes_five_times_as_much_from_2000_hz():
    dry, moist = figures(replace(KM, humidity=10.0)).lost_db, figures(KM).lost_db
    assert round(dry[5] / moist[5]) == 5 and "nur 10 % Luftfeuchte" in said("model.why")
    assert "fünfmal so viel wie bei 70 %" in said("model.why")
    # The slider's hint: at 20 °C from 500 Hz up.
    assert all(a > b for a, b in zip(dry[3:], moist[3:], strict=True))


def test_spreading_takes_34_db_from_every_tone_alike():
    found = figures(PAGE)
    assert f"von 100 m bis 5 km {found.spread_db:.0f} dB" in said("model.spread") and engine.NEAR_M == 100


def test_a_third_of_a_foghorns_pressure_arrives_after_ten_kilometres():
    found = figures(FOG)
    assert engine.BANDS_HZ[2] == DIAPHONE_HZ and f"etwa {DIAPHONE_HZ} Hz" in said("sweet.foghorn")
    assert found.left[2] == pytest.approx(1 / 3, abs=0.005) and "nach 10 km noch ein Drittel" in said("sweet.foghorn")
    assert f"schon nach {found.reach_km[5]:.1f} km auf einem Zehntel" in said("sweet.foghorn")


def test_the_thunder_comes_as_late_as_sound_is_slow():
    assert figures(PAGE).delay_s == pytest.approx(5000 / 343.2, rel=1e-4)
    assert figures(replace(PAGE, celsius=-10.0)).delay_s > figures(PAGE).delay_s


def test_the_page_quotes_its_sources_as_they_are():
    assert engine.DISTANCE_M[1] == 1000 * WMO_KM and f"mehr als {WMO_KM} km" in said("play.distance_hint")
    text = said("model.source")
    assert f"{YEAR}" in text and THUNDERS == 6 and "sechs Donnern" in text
    assert f"zwischen {BAND_HZ[0]} und {BAND_HZ[1]} Hz bis auf {WITHIN_DB} dB" in text


def test_the_summary_holds_a_kilometre_takes_almost_nothing_or_almost_all():
    left = figures(KM).left
    assert left[0] > 0.98 and left[7] < 0.001


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"distance_m": 99.0}, "100 to 20000 m away"),
        ({"distance_m": 20_001.0}, "100 to 20000 m away"),
        ({"distance_m": math.nan}, "100 to 20000 m away"),
        ({"celsius": -11.0}, "-10 to 35 °C"),
        ({"celsius": 36.0}, "-10 to 35 °C"),
        ({"humidity": 9.0}, "10 to 100 %"),
        ({"humidity": 101.0}, "10 to 100 %"),
    ],
)
def test_a_way_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        engine.Way(**change)


def test_every_check_holds_and_its_words_have_its_value():
    found = {result.key: result for result in results("distantthunder")}
    titles = {
        "bass": "4.5 dB",
        "hiss": "29.4 dB",
        "dry": "45.3 dB",
        "foghorn": "9.6 dB",
        "spread": "46 dB",
        "tenth": "4.02 km",
    }
    cases = _texts()["checks"]["cases"]["distantthunder"]  # type: ignore[index]
    assert set(found) == set(titles) == set(cases)
    for key, value in titles.items():
        number, unit = value.split()
        digits = len(number.partition(".")[2])
        assert found[key].deviation <= found[key].tolerance and found[key].unit == unit
        # Rounded half up, as a hand does: 4.45 is 4.5.
        assert f"{found[key].expected + 1e-9:.{digits}f}" == number
        assert value in cases[key]["title"].replace("\u00a0", " ")
