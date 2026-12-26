"""The chimney that catches the smoke: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: what gets through for the page's grains,
the hardest and the smallest ones, along the plates and with plates twice as long; the charges on a grain; the voltages at which the
wires begin to work and at which sparks jump; the losses the model leaves out; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import electrostatic_precipitator as engine
from staunlabor.domain.experiments import smokefilter_figures as figures
from staunlabor.domain.experiments import smokefilter_left_after as left_after

pytestmark = pytest.mark.unit

PAGE = engine.Setup(on=True)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/smokefilter/de-CH.json"

#: Readings the page quotes and does not compute (read on 2026-12-26): the EPA's cost manual, section 6, chapter 3 (2002), Patterson
#: and others for California (1982), German Wikipedia "Elektrofilter" for the year.
QUOTED = {
    "play.voltage_hint": ("20 bis 100 kV", "knapp unter der Spannung, bei der Funken springen"),
    "play.speed_hint": ("höchstens etwa 1.5 m pro Sekunde",),
    "computed.low": ("Für Körner von 0.2 bis 4.5 µm",),
    "model.deutsch": ("Walter Deutsch, der sie 1922 herleitete",),
    "model.dust": ("im Mittel mit 12 und 7 %",),
    "sweet.measured": ("bei etwa 0.4 µm am kleinsten: rund 91 %",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["smokefilter"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def through(**change: float) -> float:
    """What gets through the page's lane with something changed, in per cent."""
    return 100 * figures(replace(PAGE, **change)).escaped


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def test_the_page_starts_switched_off_and_all_the_smoke_goes_out():
    f = figures(engine.Setup())
    assert (f.state, f.escaped, f.charges, f.drift_cm_s, f.worst_um, f.worst_escaped) == (
        "off",
        1.0,
        0.0,
        0.0,
        None,
        None,
    )


def test_switched_on_eight_metres_leave_2_2_per_cent_and_sixteen_0_03():
    f = figures(PAGE)
    assert f.state == "works"
    assert f"{100 * f.escaped:.1f}" == "2.2"
    assert f"{through(plates_m=16.0):.2f}" == "0.03"
    assert "Nach 8 m sind 2.2 % übrig, nach 16 m noch 0.03 %" in said("sweet.share")


def test_from_the_third_metre_on_each_takes_some_forty_per_cent_of_what_is_there():
    left = [left_after(PAGE, float(m)) for m in range(9)]
    assert left[0] == 1.0
    taken = [1 - after / before for before, after in itertools.pairwise(left)]
    assert all(0.38 < share < 0.41 for share in taken[2:])
    assert "vom dritten Meter an jeder Meter rund 40 %" in said("sweet.share")


def test_the_middling_grains_are_the_hardest_to_catch():
    f = figures(PAGE)
    assert f.worst_um is not None and f.worst_escaped is not None
    assert f"{f.worst_um:.1f}" == "0.3" and f"{f.worst_um:.2f}" == "0.29"
    assert f"{100 * f.worst_escaped:.0f}" == "26"
    assert f"{through(grain_um=0.1):.0f}" == "19"
    assert "bei rund 0.3 µm" in said("sweet.size")
    assert "26 % durch, bei 0.1 µm 19 %, bei 3 µm nur 2.2 %" in said("sweet.size")
    # No size tried a hundredth apart lets more through.
    sizes = [0.1 * 1.01**k for k in range(463)]
    assert max(through(grain_um=d) for d in sizes) <= 100 * f.worst_escaped * (1 + 1e-9)


def test_a_large_grain_carries_14_500_charges_and_the_smallest_seven():
    assert round(figures(replace(PAGE, grain_um=10.0)).charges, -2) == 14_500
    assert f"{figures(replace(PAGE, grain_um=0.1)).charges:.0f}" == "7"
    assert figures(PAGE).seconds == 8.0
    assert "In 8 s bei 30 kV" in said("model.counts")
    assert "rund 14 500 Ladungen, eines von 0.1 µm nur etwa 7" in said("model.counts")


def test_the_smallest_grains_are_held_back_four_times_less_than_stokes_has_it():
    """The drift for each charge, against Stokes' drag alone at the EPA's viscosity."""
    small = replace(PAGE, grain_um=0.1)
    f = figures(small)
    viscosity = 1.72e-5 * (engine.GAS_K / 273) ** 0.71
    stokes = f.charges * engine.E_C * 30e3 / engine.GAP_M / 1.75 / (3 * math.pi * viscosity * 0.1e-6)
    assert f.drift_cm_s / 100 / stokes == pytest.approx(4.0, abs=0.05)
    assert "Bei 0.1 µm macht das ein Vierfaches aus" in said("model.drift")


def test_the_wires_work_between_13_8_and_35_kilovolts():
    f = figures(PAGE)
    assert f"{f.onset_kv:.1f}" == "13.8" and f"{f.spark_kv:.1f}" == "35.0"
    states = [(13.0, "weak"), (14.0, "works"), (35.0, "works"), (36.0, "sparks")]
    for kilovolts, state in states:
        found = figures(replace(PAGE, kilovolts=kilovolts))
        assert found.state == state
        assert (found.escaped < 1) == (state == "works")
    assert "bei 11.4 cm Abstand und 149 °C ab 35 kV" in said("computed.spark")
    assert "Ab 13.8 kV" in said("computed.spark") and "2.7 mm dick" in said("computed.spark")
    assert f"{engine.GAS_K - 273.15:.0f}" == "149" and engine.GAP_M == 0.114 and 2 * engine.WIRE_M == 0.0027


def test_more_voltage_more_plate_and_slower_gas_catch_more():
    assert through(kilovolts=35.0) < through() < through(kilovolts=20.0)
    assert through(plates_m=9.0) < through() < through(plates_m=7.0)
    # Only the time between the plates counts: twice the speed is half the plates.
    assert through(speed_m_s=2.0) == pytest.approx(through(plates_m=4.0), rel=1e-12)
    assert figures(PAGE).area_s_m == pytest.approx(70.2, abs=0.05)


def test_the_measured_filter_catches_91_per_cent_and_the_model_85():
    assert f"{100 - through(kilovolts=35.0, grain_um=0.4):.0f}" == "85"
    assert "Unser Modell kommt dort auf 85 %" in said("sweet.measured")
    # A grain ten times smaller has a thousandth of the volume.
    assert "zehnmal kleineres Korn wiegt tausendmal weniger" in said("sweet.measured")


def test_the_model_catches_the_largest_grains_better_than_the_measured_filter():
    """Read off the report's figure 5.1-1: about 99.7 % at its best near 4 µm, about 99 % at 10 µm."""
    assert 100 - through(kilovolts=35.0, grain_um=5.0) > 99.9
    assert 100 - through(kilovolts=35.0, grain_um=10.0) > 99.99
    assert "Kleine Körner fängt das Modell schlechter als der gemessene Filter, die grössten besser" in said(
        "computed.low"
    )


def test_the_losses_left_out_would_let_18_per_cent_through_one_field_and_a_tenth_through_four():
    """The EPA's equation 3.22 with nothing getting through the plates: past the field, and knocked loose of the rest."""
    lost = 0.07 + 0.12 * (1 - 0.07)
    assert f"{100 * lost:.0f}" == "18" and f"{100 * lost**4:.1f}" == "0.1"
    assert "mindestens 18 % durch, vier hintereinander noch 0.1 %" in said("model.dust")


def test_it_refuses_what_is_off_the_sliders():
    wrong = {
        "kilovolts": ((4.0, 46.0, math.nan), "5 to 45 kilovolts"),
        "grain_um": ((0.09, 10.1, math.nan), "0.1 to 10 µm"),
        "plates_m": ((0.9, 20.1, math.nan), "1 to 20 m long"),
        "speed_m_s": ((0.4, 3.1, math.nan), "0.5 to 3 m/s"),
    }
    for name, (values, says) in wrong.items():
        for value in values:
            with pytest.raises(ValueError, match=says):
                replace(PAGE, **{name: value})
    for metres in (-0.1, 8.1, math.nan):
        with pytest.raises(ValueError, match="the plates' end"):
            left_after(PAGE, metres)


def test_every_check_holds_and_the_two_weak_ones_are_known():
    found = {r.key: r for r in results("smokefilter")}
    assert list(found) == ["spark", "onset", "charge", "steps", "hardest", "plant"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert found["hardest"].measured == pytest.approx(0.29, abs=0.005)
    assert found["plant"].measured == pytest.approx(84.8, abs=0.05)
