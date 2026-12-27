"""Egg white turns to snow: the engine against the theses' readings, against the same sums done another way, and every figure of the
page's prose."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import eggwhite as checks
from staunlabor.domain.experiments import egg_foam as engine
from staunlabor.domain.experiments.egg_foam import Bowl, Figures

#: Spencer's table 5, egg white with sugar: seconds of whisking and the share of air.
AIR = ((30, 0.31), (60, 0.46), (120, 0.58), (180, 0.65), (345, 0.74), (705, 0.80), (1065, 0.81))
#: His whole eggs with sugar, the same table: the highest share of air.
WHOLE_EGG_AIR = 0.70
#: One drop of yolk in egg white, mL of foam: St. John and Flor 1931, as Lomakina and Míková (2006) give it.
FOAM_1931_ML = (135, 40)
#: Wang and Wang 2009: the yolk, % of the egg white, that already lowers the foaming.
YOLK_2009_PCT = 0.022
#: Sugar and acid, as Lomakina and Míková (2006) give them: Hanning 1945, "with 50% sugar, more than 9 min of beating", "3÷4 min without
#: sugar"; and the pH at which "the foam overrun was the highest".
HANNING_YEAR, SUGAR_PCT, SUGAR_MIN, PLAIN_MIN = 1945, 50, 9, (3, 4)
MOST_AIR_PH = 4.8
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/eggwhite"


def _words(part: str, key: str) -> str:
    """An English sentence of the page, its hard spaces made plain."""
    page = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["eggwhite"]
    return page[part][key].replace("\u00a0", " ")


def fig(whisk_s: float = 1065.0, drops: float = 0.0) -> Figures:
    return engine.figures(Bowl(whisk_s, drops))


def test_the_curve_meets_every_reading_of_the_air() -> None:
    for seconds, share in AIR:
        assert abs(fig(seconds).air_share - share) < 0.01

    # The two numbers are the least squares': no neighbour does better.
    def missed(ceiling: float, half: float) -> float:
        return sum((ceiling * s / (s + half) - share) ** 2 for s, share in AIR)

    own = missed(engine.CEILING, engine.HALF_S)
    for ceiling, half in ((0.843, 53.5), (0.863, 53.5), (0.853, 50.5), (0.853, 56.5)):
        assert own < missed(ceiling, half)


def test_the_bubbles_shrink_as_the_drawing_shows() -> None:
    assert fig().radius_um == pytest.approx(20.2)
    # The other mean fell from some 22 to 13 µm between 60 and 1065 s.
    assert fig(60).radius_um / fig().radius_um == pytest.approx(22 / 13, rel=0.03)


def test_the_volume_is_the_liquid_and_the_air_that_stays() -> None:
    for seconds in (0, 60, 345, 1065):
        for drops in (0, 0.5, 2, 4):
            f = fig(seconds, drops)
            assert f.volume_ml * f.density_g_ml == pytest.approx(66)
            assert f.volume_ml * (1 - f.air_share) == pytest.approx(66 / 1.226)
            assert 0 <= f.lost <= 1
            assert f.protein_mg == pytest.approx(1.5 * f.skin_m2 * (1 - f.lost))


def test_the_skin_is_that_of_the_counted_bubbles() -> None:
    f = fig()
    radius = f.radius_um * 1e-6
    bubbles = f.volume_ml * 1e-6 * f.air_share / (4 / 3 * math.pi * radius**3)
    assert bubbles * 4 * math.pi * radius**2 == pytest.approx(f.skin_m2)


def test_a_lump_is_sheared_at_its_foot_by_half_the_pressure() -> None:
    f = fig()
    pressure = 1000 * f.density_g_ml * engine.G0 * f.lump_cm / 100
    assert pressure / 2 == pytest.approx(f.stiff_pa)


def test_the_prose_on_the_finished_snow() -> None:
    f = fig()
    assert round(100 * f.air_share) == 81
    assert round(f.volume_ml) == 287
    assert round(f.skin_m2) == 35
    assert round(f.protein_mg) == 52
    assert round(1000 * engine.PROTEIN_G) == 3600
    assert round(100 * f.spent, 1) == 1.4
    assert round(f.stiff_pa) == 37
    assert round(f.lump_cm, 1) == 3.3
    # Measured: 95 Pa, two and a half times as much; whole egg 6.6.
    assert round(f.white_pa) == 95
    assert round(f.white_pa / f.stiff_pa, 1) == 2.6
    assert round(f.whole_pa, 1) == 6.6
    assert max(engine.WHOLE_PA) == engine.WHOLE_PA[-1]


def test_measured_foam_is_stiffer_than_the_formula_at_every_reading() -> None:
    for seconds, bore in zip(engine.MEASURED_S, engine.WHITE_PA, strict=True):
        assert fig(seconds).white_pa == bore
        assert bore > fig(seconds).stiff_pa
    assert round(engine.WHITE_PA[5] / fig(345).stiff_pa, 1) == 5.8
    # Between two readings, on the straight line.
    assert fig(150).white_pa == pytest.approx((4.715 + 12.222) / 2)


def test_the_foam_begins_to_bear_at_64_per_cent() -> None:
    assert fig(160).stiff_pa == 0 < fig(161).stiff_pa
    assert fig(160).air_share < 0.64 < fig(161).air_share
    # With one drop of yolk it takes until 425 s, and a lump of a centimetre stands from 428 s without.
    assert fig(424, 1).stiff_pa == 0 < fig(425, 1).stiff_pa
    assert fig(427).lump_cm < 1 <= fig(428).lump_cm


def test_the_prose_on_a_drop_of_yolk() -> None:
    f = fig(drops=1)
    assert round(engine.DROP_MG * engine.FAT_SHARE) == 13
    assert 0.25 < engine.FAT_SHARE < 0.28
    assert round(f.fat_m2) == 9
    assert 0.25 < f.lost < 0.27
    assert round(fig().volume_ml - f.volume_ml) == 61
    assert round(f.volume_ml) == 226
    assert round(f.lump_cm, 1) == 1.3
    # More than half the height is gone.
    assert f.lump_cm < fig().lump_cm / 2
    # One drop in one egg white, and what already told in 2009.
    share = 100 * engine.DROP_MG / 1000 / engine.WHITE_G
    assert round(share, 2) == 0.15
    assert share > YOLK_2009_PCT


def test_the_prose_on_more_drops() -> None:
    assert fig(drops=2.25).stiff_pa > 0
    assert fig(drops=2.3).stiff_pa == 0
    three = fig(drops=3)
    assert (three.stiff_pa, three.lump_cm) == (0, 0)
    assert round(100 * three.air_share) == 48
    # In this model the fat of four drops covers every skin.
    assert fig(drops=4).lost == 1
    assert fig(drops=4).air_share == pytest.approx(0, abs=1e-12)
    assert fig(drops=4).stiff_pa == 0
    assert fig(drops=3.75).lost < 1


def test_the_prose_on_sugar_and_acid_says_the_sources_numbers() -> None:
    told = _words("model", "kitchen")
    assert f"an experiment of {HANNING_YEAR} it took over {SUGAR_MIN} min with {SUGAR_PCT}% sugar" in told
    assert f"without sugar {PLAIN_MIN[0]} to {PLAIN_MIN[1]}." in told
    assert f"the most air went in at pH {MOST_AIR_PH}" in told


def test_a_foam_that_only_just_bears_has_no_lump_to_show() -> None:
    """From 161 to 200 s the lump would read as 0.0 cm: the status then says it in words."""
    assert 0 < fig(161).lump_cm < 0.05 and fig(200).lump_cm < 0.05 <= fig(201).lump_cm
    assert round(100 * fig(161).air_share) == 64


def test_the_bowl_is_harder_hit_than_the_model() -> None:
    before, after = FOAM_1931_ML
    assert after / before < 1 / 3
    assert 0.77 < fig(drops=1).volume_ml / fig().volume_ml < 0.8


def test_whole_egg_foams_though_the_rule_would_forbid_it() -> None:
    """The rule is the page's own and too simple: a whole egg's yolk has fat for far more skin than there is, and it foams;
    the page says so where it states the rule."""
    yolk_mg = 17_000
    assert yolk_mg * engine.FAT_SHARE / (engine.FILM_NM * engine.OIL_G_CM3) > 50 * fig().skin_m2
    assert WHOLE_EGG_AIR > engine.JAMMED
    assert "The assumption is certainly too simple: in a whole egg" in _words("computed", "rule")


def test_liquid_egg_white_has_no_bubble() -> None:
    for drops in (0, 4):
        f = fig(0, drops)
        assert (f.air_share, f.skin_m2, f.radius_um, f.lost, f.lump_cm, f.spent) == (0, 0, 0, 0, 0, 0)
        assert round(f.volume_ml) == 54


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_agree(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize("bowl", [Bowl(-1, 0), Bowl(1066, 0), Bowl(math.nan, 0), Bowl(60, -0.1), Bowl(60, 4.1)])
def test_a_bad_setting_is_refused(bowl: Bowl) -> None:
    with pytest.raises(ValueError, match="must be 0 to"):
        engine.figures(bowl)
