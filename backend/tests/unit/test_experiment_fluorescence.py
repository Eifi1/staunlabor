"""The shirt that shines brighter than white: the engine against what its page states.

Every figure in the prose is asserted here: the black light's quantum and what tonic water makes of
it, the colours that do nothing, the yellow and the pink marker at their best, the quanta bluer than
the lamp, and the brightened shirt in daylight.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour, fluorescence_figures
from staunlabor.domain.experiments import fluorescent_light as e

LAMPS = range(300, 651)


def at(thing: e.Thing, nm: float) -> e.FluorescenceFigures:
    return fluorescence_figures(e.Setup(thing, nm))


def lit(thing: e.Thing) -> list[int]:
    return [nm for nm in LAMPS if at(thing, nm).glows]


def test_a_black_light_makes_tonic_water_glow_blue_and_the_rest_is_warmth():
    f = fluorescence_figures(e.Setup())
    assert (f"{f.lamp_ev:.2f}", f"{f.light_ev:.2f}", f"{f.loss_ev:.2f}") == ("3.40", "2.66", "0.73")
    assert round(100 * f.returned) == 54
    assert round(100 * f.heat) == 57
    assert f.bluer == 0
    assert f.glows
    # Of a hundred quanta swallowed 55 come back; "glows" begins at a twentieth of the lamp's light.
    assert round(100 * f.returned / f.swallowed) == 55
    assert e.GLOWS_FROM == 0.05


def test_every_thing_glows_under_the_black_light_the_markers_more_weakly():
    returned = {thing: round(100 * e.returned(thing, 365.0)) for thing in e.THINGS}
    assert returned == {"shirt": 73, "tonic": 54, "yellow": 13, "pink": 21}


def test_green_makes_no_blue_and_red_makes_nothing_glow():
    assert {thing: at(thing, 532.0).glows for thing in e.THINGS} == {
        "shirt": False,
        "tonic": False,
        "yellow": True,
        "pink": True,
    }
    assert not any(at(thing, 630.0).glows for thing in e.THINGS)
    # Blue light: the two markers' dyes differ, the yellow one swallows it and the pink one hardly does.
    assert [at(thing, 450.0).glows for thing in e.THINGS] == [False, False, True, False]


def test_the_colours_that_make_a_thing_glow():
    assert (lit("shirt")[-1], lit("tonic")[-1], lit("yellow")[-1], lit("pink")[-1]) == (422, 407, 540, 582)
    # Past violet the pink dye has a gap, then it swallows blue and green.
    assert sorted(set(range(300, 583)) - set(lit("pink"))) == list(range(427, 453))
    for thing in ("shirt", "tonic", "yellow"):
        assert lit(thing) == list(range(300, lit(thing)[-1] + 1))


def test_what_comes_back_has_on_average_less_energy_wherever_a_thing_glows():
    for thing in e.THINGS:
        for nm in lit(thing):
            # At the pink dye's last few nanometres the two are equal, to a hundredth of an electronvolt.
            assert at(thing, nm).loss_ev > (-0.01 if thing == "pink" and nm > 579 else 0), (thing, nm)
            assert 0 < at(thing, nm).heat < 1


def test_the_lamps_colour_never_changes_the_things_own():
    for thing, peak in (("shirt", 445), ("tonic", 450), ("yellow", 540), ("pink", 565)):
        assert {at(thing, nm).peak_nm for nm in (300.0, 365.0, 532.0)} == {peak}
        assert len({at(thing, nm).light_ev for nm in (300.0, 365.0, 532.0)}) == 1


def test_the_glow_is_blue_blue_yellow_green_and_yellow_to_the_eye():
    """The status names the colours, the port draws them: the pink dye's own light is yellow, not pink."""
    shown = {}
    for thing in e.THINGS:
        dye = e.DYES[thing]
        spectrum = {dye.emits_from_nm + e.STEP_NM * k: part for k, part in enumerate(dye.emits)}
        rgb = colour.linear_rgb(colour.tristimulus([spectrum.get(nm, 0.0) / nm for nm in colour.WAVELENGTHS_NM]))
        shown[thing] = [round(max(0.0, c / max(rgb)), 1) for c in rgb]
    assert shown == {"shirt": [0, 0, 1], "tonic": [0, 0.2, 1], "yellow": [0.2, 1, 0], "pink": [1, 0.8, 0]}


def test_near_its_own_colour_many_quanta_come_out_bluer_than_the_lamp():
    edge = at("pink", 575.0)
    assert round(100 * edge.bluer) == 53
    assert f"{edge.loss_ev:.2f}" == "0.02"
    assert at("pink", 500.0).bluer == 0
    assert e.bluer("pink", 1000.0) == pytest.approx(1)


def test_the_yellow_marker_at_its_best_colour():
    best = at("yellow", 500.0)
    assert best.swallowed == pytest.approx(0.999)
    assert round(100 * best.returned) == 97
    assert (f"{best.lamp_ev:.2f}", f"{best.light_ev:.2f}") == ("2.48", "2.23")


def test_the_brightened_shirt_gives_back_more_blue_than_falls_on_it():
    none, some, more = map(e.by_day, e.BRIGHTENERS)
    assert set(none.factors) == {e.CLOTH} and round(100 * e.CLOTH) == 89
    assert (round(100 * some.peak), round(100 * more.peak)) == (101, 115)
    assert some.peak_nm == more.peak_nm == 435
    # Half, and nine tenths, of the best-swallowed colour.
    assert e.swallowed("shirt", 375.0, 0.3) == pytest.approx(0.5, abs=0.002)
    assert e.swallowed("shirt", 375.0, 1.0) == pytest.approx(0.9)
    # Red is as before.
    assert more.factors[-1] == pytest.approx(e.CLOTH)


def test_the_shirt_makes_no_light_out_of_nothing():
    """With the ultraviolet counted, no more quanta leave the shirt than fall on it; and to the eye's
    measure of brightness, which cares little for blue, it gains two hundredths."""
    falls = {300 + 5 * k: power * (300 + 5 * k) for k, power in enumerate(e.DAYLIGHT)}
    shown = range(380, 705, 5)
    bright = []
    for strength in (0.0, 1.0):
        factors = dict(zip(shown, e.by_day(strength).factors, strict=True))
        seen = {nm: e.DAYLIGHT[(nm - 300) // 5] * colour.matching(nm)[1] for nm in shown}
        bright.append(sum(factors[nm] * seen[nm] for nm in shown) / sum(seen.values()))
        assert sum(factors[nm] * falls[nm] for nm in shown) < 0.87 * sum(falls.values())
    assert [round(100 * part) for part in bright] == [89, 91]


def test_how_long_a_fluorescent_glow_lasts_in_lights_own_terms():
    """Wikipedia, "Fluorescence": decay times "within the range of 0.5 to 20 nanoseconds"."""
    assert round(100 * e.LIGHT_M_S * 0.5e-9) == 15
    assert round(e.LIGHT_M_S * 20e-9) == 6


def test_what_the_engine_refuses():
    with pytest.raises(ValueError, match="the thing is one of"):
        e.Setup("sock")  # type: ignore[arg-type]
    for nm in (299.0, 651.0, math.nan):
        with pytest.raises(ValueError, match="300 to 650 nm"):
            e.Setup("tonic", nm)
    for strength in (-0.1, 3.1, math.nan):
        with pytest.raises(ValueError, match="absorbance is 0 to 3"):
            e.by_day(strength)


def test_every_check_case_holds():
    found = {r.key: r for r in results("fluorescence")}
    assert list(found) == ["black_light", "tonic_blue", "shirt_blue", "pink_quantum", "yellow_best", "cotton"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["black_light", "pink_quantum", "yellow_best"]
    assert f"{found['black_light'].expected:.3f}" == "3.397"
    assert f"{found['yellow_best'].expected:.3f}" == "0.969"
    assert (found["tonic_blue"].measured, found["cotton"].measured) == (450, 435)
    assert f"{found['pink_quantum'].measured:.3f}" == "2.139"
