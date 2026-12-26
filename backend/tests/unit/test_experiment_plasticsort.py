"""The engine of the plastics sorted in a tub against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: what floats in which bath, the groups
that baths leave, the air that deceives, the talc that sinks polypropylene, the speed; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import density_sorting as engine
from staunlabor.domain.experiments import plasticsort_figures as figures

pytestmark = pytest.mark.unit

WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/plasticsort/de-CH.json"
WATER = figures(engine.Tub())
#: The trick's four baths.
FOUR = [engine.Tub("alcohol", 40.0), engine.Tub(), engine.Tub("salt", 7.9), engine.Tub("salt", 14.0)]

#: Readings the page quotes and does not compute: Meneses Quelal et al. 2022 (the tank, what came up), Fiorente et al. 2024 (the
#: polypropylene that sank), Wikipedia, "Ethanol (data page)" (40.04 % by mass is 47.40 % by volume),
#: "Polyethylene terephthalate" and "Polyvinyl chloride" (rigid: 1.3 to 1.45).
QUOTED = {
    "model.plant": ("2022", "800 Litern", "1.055 g/cm³", "80.3 %"),
    "model.talc_intro": ("2024", "44.15 % des Polypropylens"),
    "sweet.stuck": ("Arbeit von 2022", "PET 1.38", "hartem PVC 1.3 bis 1.45"),
    "play.share_hint_alcohol": ("40 % sind rund 47 %",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["plasticsort"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def fates(tub: engine.Tub) -> dict[str, list[str]]:
    found: dict[str, list[str]] = {"floats": [], "hangs": [], "sinks": []}
    for piece in figures(tub).pieces:
        found[piece.fate].append(piece.name)
    return found


def density(name: str, talc: float = 0.0) -> float:
    return next(p.density_g_cm3 for p in figures(engine.Tub(talc_pct=talc)).pieces if p.name == name)


def test_in_plain_water_two_plastics_come_up_and_four_go_down():
    assert fates(engine.Tub()) == {"floats": ["PP", "PE"], "hangs": [], "sinks": ["PS", "ABS", "PET", "PVC"]}
    assert "Zwei kommen herauf, vier sinken" in said("at.tub")
    assert f"{WATER.bath_g_cm3:.3f}" == "0.998" and "20 °C hat 0.998 g/cm³" in said("model.floats")
    for name, words in {
        "PP": "0.910",
        "PE": "0.953",
        "PS": "1.040",
        "ABS": "1.070",
        "PET": "1.35",
        "PVC": "1.345",
    }.items():
        assert density(name) == pytest.approx(float(words)) and words in said("model.floats")


def test_the_flakes_lie_within_what_their_kinds_have():
    kinds = {piece.name: piece for piece in WATER.pieces}
    assert all(piece.least_g_cm3 <= piece.density_g_cm3 <= piece.most_g_cm3 for piece in kinds.values())
    assert kinds["PP"].most_g_cm3 == kinds["PE"].least_g_cm3 == 0.93 and "0.93" in said("model.kinds")
    assert (kinds["ABS"].least_g_cm3, kinds["PS"].most_g_cm3) == (1.04, 1.06)
    assert "zwischen 1.04 und 1.06" in said("model.kinds")
    assert (kinds["PET"].least_g_cm3, kinds["PET"].most_g_cm3) == (1.33, 1.37) and "1.33 bis 1.37" in said(
        "sweet.stuck"
    )
    assert (kinds["PVC"].least_g_cm3, kinds["PVC"].most_g_cm3) == (1.32, 1.37) and "1.32 bis 1.37" in said(
        "sweet.stuck"
    )


def test_four_baths_make_five_groups_of_six_plastics_in_any_order():
    baths = [figures(tub).bath_g_cm3 for tub in FOUR]
    five = [["PP"], ["PE"], ["PS"], ["ABS"], ["PET", "PVC"]]
    assert engine.groups(0.0, baths) == engine.groups(0.0, baths[::-1]) == five
    assert "Vier Bäder" in said("sweet.answer") and "fünf Gruppen" in said("sweet.answer")
    for words in ("40 % Alkohol", "7.9 %", "14 % Salz"):
        assert words in said("cuts_caption")
    # None of the four can be spared.
    assert all(len(engine.groups(0.0, baths[:i] + baths[i + 1 :])) == 4 for i in range(4))


def test_a_bath_adds_one_group_at_most_and_none_where_nothing_lies_between():
    assert engine.groups(0.0, []) == [["PP", "PE", "PS", "ABS", "PET", "PVC"]]
    assert len(engine.groups(0.0, [1.1, 1.15, 1.19])) == 2
    for n in range(1, 6):
        assert len(engine.groups(0.0, [0.92 + 0.05 * i for i in range(n)])) <= n + 1


def test_no_bath_here_carries_pet_or_pvc():
    strongest = figures(engine.Tub("salt", 26.0))
    assert f"{strongest.bath_g_cm3:.3f}" == "1.193" and "1.193 g/cm³" in said("sweet.stuck")
    assert fates(engine.Tub("salt", 26.0))["sinks"] == ["PET", "PVC"]
    assert min(piece.least_g_cm3 for piece in strongest.pieces[4:]) > strongest.bath_g_cm3
    assert fates(engine.Tub("alcohol", 60.0))["floats"] == []


def test_the_baths_run_straight_between_the_tables_rows():
    assert f"{figures(engine.Tub('alcohol', 40.0)).bath_g_cm3:.3f}" == "0.935" and "0.935 g/cm³" in said(
        "computed.bath"
    )
    assert "1.193 g/cm³" in said("computed.bath")
    assert figures(engine.Tub("salt", 7.0)).bath_g_cm3 == pytest.approx((1.0413 + 1.0559) / 2)
    assert figures(engine.Tub("alcohol", 0.0)).bath_g_cm3 == WATER.bath_g_cm3
    for additive, most in (("alcohol", 60), ("salt", 26)):
        found = [figures(engine.Tub(additive, float(share))).bath_g_cm3 for share in range(most + 1)]
        assert found == sorted(found, reverse=additive == "alcohol")


def test_a_little_air_holds_polystyrene_up_and_a_third_of_its_volume_pet():
    air = {name: 100 * (density(name) / WATER.bath_g_cm3 - 1) for name in ("PS", "PET")}
    assert {name: f"{share:.0f}" for name, share in air.items()} == {"PS": "4", "PET": "35"}
    assert "genügen im Wasser 4 %" in said("model.bubble") and "35 %" in said("model.bubble")
    # The flake with its bubble weighs what the water it takes up weighs.
    assert density("PS") / (1 + air["PS"] / 100) == pytest.approx(WATER.bath_g_cm3)


def test_polypropylene_hangs_in_water_with_13_3_per_cent_of_talc():
    limit = WATER.hanging_talc_pct
    assert limit is not None and f"{limit:.1f}" == "13.3" and "13.3 %" in said("model.talc")
    assert density("PP", limit) == pytest.approx(WATER.bath_g_cm3, rel=1e-12)
    assert fates(engine.Tub(talc_pct=limit))["hangs"] == ["PP"] and figures(engine.Tub(talc_pct=limit)).sorted_s is None
    assert (
        "PP" in fates(engine.Tub(talc_pct=limit - 1))["floats"]
        and "PP" in fates(engine.Tub(talc_pct=limit + 1))["sinks"]
    )
    assert figures(engine.Tub("alcohol", 60.0)).hanging_talc_pct is None
    assert 2.9 < engine.TALC_G_CM3 / density("PP") < 3 and "fast dreimal so dicht" in said("model.talc_intro")
    assert pytest.approx((2.58 + 2.83) / 2) == engine.TALC_G_CM3


def test_the_nearer_the_densities_the_slower():
    pe = WATER.pieces[1]
    assert pe.arrive_s is not None and f"{pe.arrive_s:.1f}" == "2.4" and "2.4 s für 10 cm" in said("computed.speed")
    assert pe.arrive_s * pe.speed_cm_s == pytest.approx(10)
    # The push of the liquid on a ball of 3 mm is as strong as its drag.
    radius, speed = 0.0015, pe.speed_cm_s / 100
    push = (998.23 - 953) * 9.81 * 4 / 3 * math.pi * radius**3
    assert push == pytest.approx(0.5 * 998.23 * math.pi * radius**2 * speed**2)
    by_distance = sorted(WATER.pieces, key=lambda piece: abs(piece.density_g_cm3 - WATER.bath_g_cm3))
    speeds = [piece.speed_cm_s for piece in by_distance]
    assert speeds == sorted(speeds)
    assert WATER.sorted_s == max(piece.arrive_s or 0 for piece in WATER.pieces)
    assert "0.0005 g/cm³" in said("computed.speed") and engine.HANGS_G_CM3 == 0.0005


def test_what_the_page_quotes_stands_in_its_sentences():
    for key, words in QUOTED.items():
        for word in words:
            assert word in said(key), key


@pytest.mark.parametrize(
    "wrong", [("sugar", 0.0, 0.0), ("salt", 26.1, 0.0), ("alcohol", 60.1, 0.0), ("salt", math.nan, 0.0)]
)
def test_a_bath_that_cannot_be_is_refused(wrong):
    with pytest.raises(ValueError, match="alcohol"):
        engine.Tub(*wrong)


def test_too_much_talc_and_a_bath_without_weight_are_refused():
    for talc in (-1.0, 40.1, math.nan):
        with pytest.raises(ValueError, match="talc"):
            engine.Tub(talc_pct=talc)
        with pytest.raises(ValueError, match="talc"):
            engine.groups(talc, [])
    for bath in (0.0, math.inf):
        with pytest.raises(ValueError, match="above naught"):
            engine.groups(0.0, [bath])


def test_every_check_holds():
    found = results("plasticsort")
    assert [result.key for result in found] == ["water", "brine", "alcohol", "salt", "talc", "limit"]
    assert all(result.deviation <= result.tolerance for result in found)
