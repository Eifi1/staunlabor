"""The solder's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: lead's 327 and tin's 232 °C, the 182 °C and 62 % at which
the two freeze together, against NIST's own four numbers and the 183 °C of the tables; the paste of 40 and 60 % of tin; the
lever's 48.8 g; the halts of 4.7 and 2.3 minutes from 44.2 J a gram; the simplest estimate's 80 °C at 35 %; the solder
without lead at 217 °C; the balance of tin, lead and heat kept at every moment; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eutectic_alloy as engine
from staunlabor.domain.experiments import solder_figures
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

#: The page's words, English.
SAID = words_of("en")["experiments"]["solder"]
#: NIST's page "Pb-Sn System": °C, and the tin in the melt, in lead's and in tin's crystals, %.
NIST = (182.2, 62.13, 18.91, 96.59)
#: English Wikipedia's "Solder alloys" (read on 2026-12-25): the tin, %, and the temperatures at which the melt begins to
#: freeze that its sources give, °C.
LIQUIDUS = {20: (280,), 30: (255, 257), 40: (238, 247), 50: (212, 216), 60: (188, 190), 70: (193,)}

#: English Wikipedia's "RoHS" (read on 2026-12-25): since when the EU restricts lead, in each language's words.
RESTRICTED = {
    "de-CH": "Juli 2006",
    "en": "July 2006",
    "es": "julio de 2006",
    "fr": "juillet 2006",
    "it": "luglio 2006",
    "hu": "2006 júliusa",
    "zh": "2006 年 7 月",
}


def at(tin: float, seconds: float = 0.0) -> engine.SolderFigures:
    return solder_figures(engine.Alloy(tin, seconds))


def halt_start(tin: float) -> engine.SolderFigures:
    return at(tin, engine.curve(tin).halt_from_s)


def test_the_pure_metals_melt_where_the_page_says():
    assert [f"{at(tin).begins_c:.0f}" for tin in (0, 100)] == ["327", "232"]
    assert at(0).begins_c == at(0).ends_c and at(100).begins_c == at(100).ends_c
    assert at(0).first is None and at(0).halt_s > 0 and halt_start(100).melt_g == 100


def test_the_two_together_freeze_at_nist_s_point():
    e = engine.eutectic()
    assert (round(e.celsius, 1), round(e.melt_tin, 2), round(e.lead_tin, 2), round(e.tin_tin, 2)) == NIST
    assert f"{e.celsius:.0f}" == "182" and f"{e.melt_tin:.0f}" == "62" and f"{e.lead_tin:.0f}" == "19"
    assert f"{183 - e.celsius:.1f}" == "0.8"
    # "Those four numbers" stand in the page's words.
    for number in ("182.2", "62.13", "18.91", "96.59"):
        assert number in SAID["computed"]["solved"]
    # Nothing melts lower: every other mixture begins to freeze above it.
    assert all(engine.freezing(tin)[0] > e.celsius for tin in range(101))


def test_neither_metal_gains_by_changing_sides():
    """The chemical potentials worked out again as slopes of the Gibbs energy, by differences."""

    def energy(phase: str, x: float, kelvin: float) -> float:
        lead, tin = engine._over_solid(phase, kelvin)  # type: ignore[arg-type]
        (a0, b0), (a1, b1) = engine.MIXING[phase]  # type: ignore[index]
        mixing = x * (1 - x) * (a0 + b0 * kelvin + (a1 + b1 * kelvin) * (1 - 2 * x))
        disorder = 8.31451 * kelvin * ((1 - x) * math.log(1 - x) + x * math.log(x))
        return (1 - x) * lead + x * tin + disorder + mixing

    def tangent(phase: str, x: float, kelvin: float) -> tuple[float, float]:
        step = 1e-6
        slope = (energy(phase, x + step, kelvin) - energy(phase, x - step, kelvin)) / (2 * step)
        return energy(phase, x, kelvin) - x * slope, energy(phase, x, kelvin) + (1 - x) * slope

    for crystals, top in (("lead", 325), ("tin", 230)):
        for celsius in range(183, top, 7):
            kelvin = celsius + 273.15
            melt, solid = (engine._by_atoms(tin) for tin in engine.side_by_side(crystals, kelvin))  # type: ignore[arg-type]
            assert tangent("melt", melt, kelvin) == pytest.approx(tangent(crystals, solid, kelvin), abs=1e-3)


def test_the_diagram_lies_near_the_tables_of_solders():
    off = {tin: min(abs(at(tin).begins_c - given) for given in listed) for tin, listed in LIQUIDUS.items()}
    assert all(gap < 4.1 for gap in off.values()), off
    assert off[60] < 0.5 and off[30] < 0.5


def test_forty_and_sixty_percent_become_a_paste():
    assert [f"{v:.0f}" for v in (at(40).begins_c, at(40).ends_c)] == ["235", "182"]
    assert [f"{v:.0f}" for v in (at(60).begins_c, at(60).ends_c)] == ["188", "182"]
    f = halt_start(40)
    assert [f"{v:.1f}" for v in (f.melt_tin, f.crystal_tin, f.melt_g, f.crystals_g)] == ["62.1", "18.9", "48.8", "51.2"]
    # The paste ends at the eutectic from 19 to 96.5 % of tin; nearer to the pure metals all is solid before.
    assert all(at(tin / 10).halt_s > 0 for tin in range(190, 966))
    for tin in (1.0, 10.0, 18.9, 96.6, 99.0):
        assert at(tin).halt_s == 0 and at(tin).ends_c > engine.eutectic().celsius


def test_the_halt_lasts_as_long_as_the_rest_takes_to_lose_its_heat():
    assert [f"{at(tin).halt_s / 60:.1f}" for tin in (62.1, 40)] == ["4.7", "2.3"]
    lost_w = 0.1 * (engine.eutectic().celsius - 25)
    for tin in (25.0, 40.0, 62.1, 90.0):
        melt = halt_start(tin).melt_g
        assert f"{at(tin).halt_s * lost_w / melt:.1f}" == "44.2"
    assert (engine.LOSS_W_K, engine.ROOM_C, engine.ALLOY_G) == (0.1, 25.0, 100.0)


def test_tin_and_weight_are_kept_at_every_moment():
    for tin in (0.0, 5.0, 19.0, 40.0, 62.1, 80.0, 97.0, 100.0):
        end = at(tin).end_s
        course = [at(tin, end * k / 60) for k in range(61)]
        assert course[0].celsius == 350 and course[-1].celsius == pytest.approx(100, abs=1e-9)
        for f in course:
            assert f.melt_g + f.crystals_g + f.halted_g == pytest.approx(100, abs=1e-9)
            if f.stage == "paste":
                held = (f.melt_g * f.melt_tin + f.crystals_g * f.crystal_tin) / 100
                assert held == pytest.approx(tin, abs=1e-9)
        assert all(b.celsius <= a.celsius and b.melt_g <= a.melt_g + 1e-9 for a, b in itertools.pairwise(course))


def test_the_cooling_is_the_heat_s_own_with_finer_steps():
    """The minutes do not hang on the step of a degree: ten times finer, the same within a second."""

    def seconds(tin: float, step: float) -> float:
        begins, ends = engine.freezing(tin)
        count = round((350 - ends) / step)
        total = 0.0
        for k in range(count):
            warm, cold = 350 - (350 - ends) * k / count, 350 - (350 - ends) * (k + 1) / count
            heat = engine._freezing_mix(tin, warm).heat - engine._freezing_mix(tin, cold).heat
            total += 100 * heat / (0.1 * ((warm + cold) / 2 - 25))
        assert begins > ends
        return total

    for tin in (40.0, 60.0, 80.0):
        assert engine.curve(tin).halt_from_s == pytest.approx(seconds(tin, 0.1), abs=1.0)


def test_the_simplest_estimate_crosses_at_eighty_degrees():
    tin, celsius = engine.ideal_meeting()
    assert (f"{tin:.0f}", f"{tin:.1f}", f"{celsius:.0f}") == ("35", "35.3", "80")
    assert engine.ideal_line_c("lead", 0) == pytest.approx(327.46) and engine.ideal_line_c("tin", 100) == pytest.approx(
        231.93
    )
    # An addition lowers it, always.
    assert all(engine.ideal_line_c("lead", t + 1) < engine.ideal_line_c("lead", t) for t in range(99))
    # The two mix reluctantly in the melt: mixing takes heat.
    (first, _), (second, _) = engine.MIXING["melt"]
    assert all(first + second * (1 - 2 * x / 10) > 0 for x in range(11))
    # Lead's crystals never hold more tin than at the eutectic point.
    assert max(engine.side_by_side("lead", 273.15 + c)[1] for c in range(183, 327)) < engine.eutectic().lead_tin


def test_the_legend_s_numbers():
    assert [f"{engine._melting_j_mol(metal):.0f}" for metal in ("lead", "tin")] == ["4774", "7029"]
    assert [f"{k:.1f}" for k in (engine.LEAD_K, engine.TIN_K)] == ["600.6", "505.1"]
    assert "4774" in SAID["symbols"]["dH"] and "7029" in SAID["symbols"]["dH"]


def test_the_solder_without_lead_lies_between():
    assert f"{engine.LEAD_FREE_C:.0f}" == "217"
    assert f"{at(100).begins_c - engine.LEAD_FREE_C:.0f}" == "15"
    assert f"{engine.LEAD_FREE_C - engine.eutectic().celsius:.0f}" == "35"


@pytest.mark.parametrize("code", RESTRICTED)
def test_the_texts_say_since_when_lead_is_restricted(code):
    assert RESTRICTED[code] in words_of(code)["experiments"]["solder"]["sweet"]["lead_free"]


def test_only_the_right_mixture_stays_liquid_below_tins_melting_point():
    # The page opens with 40 %, which begins to freeze above it: hence "in the right proportion".
    assert at(40).begins_c > at(100).begins_c > at(42).begins_c
    # Lead's crystals are mostly lead, not almost pure.
    assert at(40).first == "lead" and f"{engine.eutectic().lead_tin:.0f}" == "19"


def test_every_step_of_the_slider_gives_figures():
    for tin in range(0, 1001, 7):
        f = at(tin / 10, 150)
        assert f.ends_c <= f.begins_c and f.end_s < 11 * 60 and math.isfinite(f.celsius)


def test_what_the_engine_refuses():
    for tin in (-0.1, 100.1, math.nan):
        with pytest.raises(ValueError, match="0 to 100 % of tin"):
            engine.Alloy(tin)
    for seconds in (-1.0, 3601.0, math.inf):
        with pytest.raises(ValueError, match="0 to 3600"):
            engine.Alloy(40.0, seconds)
    for metal, tin in (("lead", 100.0), ("tin", 0.0)):
        with pytest.raises(ValueError, match="not in the melt"):
            engine.ideal_line_c(metal, tin)  # type: ignore[arg-type]


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("solder")}
    assert list(found) == ["lowest", "crystals", "sixty", "lever", "halt", "ideal"]
    assert f"{found['lever'].expected:.1f}" == "48.8" and f"{found['halt'].expected:.0f}" == "286"
    assert f"{found['ideal'].expected:.0f}" == "80"
    # The steps' own numbers.
    assert f"{7030 / 118.71:.1f}" == "59.2" and f"{100 * 7030 / 118.71:.0f}" == "5922"
    assert f"{0.1 * (231.93 - 25):.1f}" == "20.7"
    shares = [math.exp(-h / 8.314 * (1 / 353.4 - 1 / t)) for h, t in ((7030, 505.08), (4770, 600.61))]
    assert [f"{share:.3f}" for share in shares] == ["0.487", "0.513"]
