"""The jacket does not warm: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: what 3 cm of down let through, the watts, the hours the ice lasts, the
air in which a person stays warm, dry and wet, the clo; the resistances against the source's own series; the sliders' ends, the
refusals and the checks' figures.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import down_insulation, downjacket_figures

pytestmark = pytest.mark.unit

E = down_insulation
ROOM = E.Setup()
BARE = E.Setup(thickness_cm=0.0)
#: Still air and keratin, W/(m·K) (Fuller's thesis, table 1-2, which the page quotes).
STILL_AIR, KERATIN = 0.025, 0.192


def test_the_same_jacket_slows_heat_going_out_and_heat_coming_in():
    jacket = E.layer(3.0, "dry")
    assert f"{100 * jacket.person:.0f} {100 * jacket.ice:.0f}" == "16 27"
    f = downjacket_figures(ROOM)
    assert f.loss_w / f.bare_loss_w == pytest.approx(jacket.person)
    assert f.ice_w / f.bare_ice_w == pytest.approx(jacket.ice)


def test_ice_in_the_jacket_lasts_32_hours_instead_of_9():
    f = downjacket_figures(ROOM)
    assert f"{f.melt_h:.1f} {f.bare_melt_h:.1f}" == "32.1 8.6"
    assert f"{f.ice_w:.1f} {f.bare_ice_w:.1f}" == "1.4 5.4"
    assert f"{100 * E.ICE_M:.2f}" == "5.07"


def test_a_person_loses_27_watts_in_the_jacket_and_172_without():
    f = downjacket_figures(ROOM)
    assert f"{f.loss_w:.1f} {f.bare_loss_w:.1f} {f.spare_w:.0f}" == "27.3 172.5 96"
    # Sitting still: 105 W in all, 53.5 W for each square metre through the jacket.
    assert round(E.REST_W_M2 * E.SKIN_M2) == 105 and f"{f.spare_w / E.SKIN_M2:.1f}" == "53.5"


def test_the_jacket_is_enough_down_to_minus_9_and_wet_only_to_19():
    dry, wet = downjacket_figures(ROOM), downjacket_figures(replace(ROOM, filling="wet"))
    assert (round(dry.holds_c), round(wet.holds_c), round(downjacket_figures(BARE).holds_c)) == (-9, 19, 25)
    assert f"{wet.holds_c:.1f}" == "19.2" and wet.thick_cm == pytest.approx(0.6)


def test_the_person_stays_comfortable_over_4_degrees_of_air_while_the_skin_warms_from_31_5_to_35_5():
    dry, wet, bare = (downjacket_figures(s) for s in (ROOM, replace(ROOM, filling="wet"), BARE))
    assert (E.SKIN_C, E.WARM_SKIN_C) == (31.5, 35.5)
    assert (round(dry.warm_c), round(wet.warm_c), round(bare.warm_c)) == (-5, 23, 29)
    for thickness in (0.0, 0.73, 3.0):
        f = downjacket_figures(replace(ROOM, thickness_cm=thickness))
        assert f.warm_c - f.holds_c == pytest.approx(4)
        # There the skin at 35.5 °C loses just what has to go.
        out = E.SKIN_M2 * (35.5 - f.warm_c) / (E.layer(thickness, "dry").resistance + E.AIR_M2K_W)
        assert out == pytest.approx(f.spare_w)
    # One clo at 20 °C is comfortable, as in the source's 17.5 to 24.0 °C.
    suit = downjacket_figures(replace(ROOM, thickness_cm=0.73))
    assert suit.holds_c < 20 < suit.warm_c


def test_wet_it_is_the_missing_thickness_that_counts():
    dry, wet = downjacket_figures(ROOM).holds_c, downjacket_figures(replace(ROOM, filling="wet")).holds_c
    flat = downjacket_figures(replace(ROOM, thickness_cm=3.0 * E.WET_LEFT)).holds_c
    assert (flat - dry) / (wet - dry) > 0.95
    assert pytest.approx(1.168) == E.WET_W_MK / E.DRY_W_MK


def test_three_centimetres_are_four_clo_and_0_64():
    assert f"{downjacket_figures(ROOM).clo:.1f} {E.layer(3.0, 'dry').resistance:.2f}" == "4.1 0.64"
    assert E.layer(6.0, "dry").resistance == pytest.approx(2 * E.layer(3.0, "dry").resistance)
    assert (f"{E.DRY_W_MK:.3f}", E.WET_W_MK) == ("0.047", 0.055)


def test_a_measured_pad_of_two_centimetres_held_back_nearly_as_much():
    assert f"{0.46 - 0.08:.2f} {E.layer(2.0, 'dry').resistance:.2f}" == "0.38 0.42"


def test_keratin_conducts_about_eight_times_as_well_as_still_air():
    assert round(KERATIN / STILL_AIR) == 8


def test_in_the_air_it_holds_in_the_person_loses_just_what_has_to_go():
    for thickness, filling in itertools.product((0.0, 0.5, 2.0), ("dry", "wet")):
        f = downjacket_figures(E.Setup(20.0, thickness, filling))
        there = downjacket_figures(E.Setup(f.holds_c, thickness, filling))
        assert there.loss_w == pytest.approx(f.spare_w)


def test_the_shell_is_the_sum_of_thin_shells():
    """The ice's resistance, added up layer by layer as the source's series of resistances."""
    steps, thick = 20_000, 0.03
    down = sum(
        thick / steps / (E.DRY_W_MK * 4 * math.pi * (E.ICE_M + (i + 0.5) * thick / steps) ** 2) for i in range(steps)
    )
    outside = E.AIR_M2K_W / (4 * math.pi * (E.ICE_M + thick) ** 2)
    assert downjacket_figures(ROOM).ice_w == pytest.approx(20 / (down + outside), rel=1e-7)


def test_more_down_always_lets_less_through():
    for filling in ("dry", "wet"):
        layers = [E.layer(cm / 10, filling) for cm in range(61)]
        for thin, thick in itertools.pairwise(layers):
            assert thick.person < thin.person and thick.ice < thin.ice
        assert layers[0].person == 1 and layers[0].ice == pytest.approx(1)


def test_ice_does_not_melt_at_naught_or_below():
    for air in (0.0, -10.0, -30.0):
        f = downjacket_figures(replace(ROOM, air_c=air))
        assert (f.ice_w, f.bare_ice_w, f.melt_h, f.bare_melt_h) == (0, 0, None, None)


def test_the_page_says_cold_just_warm_comfortable_and_too_warm_where_it_should():
    """The settings of the page test: 99 W at -10 °C, 96 at -9, 89 and 87 at -6 and -5, 27 in the room, 90 wet; 96 have to go."""
    loss = {air: downjacket_figures(replace(ROOM, air_c=air)).loss_w for air in (-10.0, -9.0, -6.0, -5.0, 20.0)}
    assert [round(w) for w in loss.values()] == [99, 96, 89, 87, 27]
    assert -6 < downjacket_figures(ROOM).warm_c < -5
    wet = downjacket_figures(replace(ROOM, filling="wet"))
    assert f"{wet.loss_w:.0f} {wet.melt_h:.1f}" == "90 13.9"
    assert wet.holds_c < 20 < wet.warm_c


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"air_c": 31.0}, "-30 to 30"),
        ({"air_c": math.nan}, "-30 to 30"),
        ({"thickness_cm": -0.1}, "0 to 6 cm"),
        ({"thickness_cm": 7.0}, "0 to 6 cm"),
        ({"filling": "damp"}, "dry or wet"),
    ],
)
def test_what_the_page_cannot_set_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(ROOM, **change)


def test_the_checks_hold_and_say_what_the_page_says():
    by_key = {r.key: r for r in results("downjacket")}
    assert list(by_key) == ["loss", "bare", "wrapped", "comfort", "square", "wet"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    shown = {"loss": "98.7", "bare": "8.61", "wrapped": "32.11", "comfort": "16.77", "square": "0.42", "wet": "19.23"}
    for key, text in shown.items():
        assert f"{by_key[key].measured:.{len(text.split('.')[1])}f}" == text
    # The steps' own figures: the melting, the wet layer with and without the air, the way below the skin.
    assert E.ICE_KG * E.MELT_J_KG == 166_775
    wet = E.layer(3.0, "wet").resistance
    assert f"{wet:.3f} {wet + E.AIR_M2K_W:.3f} {E.SKIN_C - by_key['wet'].measured:.1f}" == "0.109 0.229 12.3"
    assert f"{downjacket_figures(ROOM).ice_w:.2f}" == "1.44"
    # One clo of down is 0.73 cm; the measured pads with the empty cover off, from just full to bulging.
    assert f"{100 * E.CLO_M2K_W * E.DRY_W_MK:.2f}" == "0.73"
    assert [f"{pad - 0.08:.2f}" for pad in (0.33, 0.57)] == ["0.25", "0.49"]


def test_the_words_state_these_figures():
    """The German page and its card, read as they stand."""
    here = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
    page = json.loads((here / "exhibits/downjacket/de-CH.json").read_text(encoding="utf8"))["experiments"]["downjacket"]
    card = json.loads((here / "de-CH.json").read_text(encoding="utf8"))["experiments"]["exhibits"]["downjacket"]
    plain = json.dumps([page, card], ensure_ascii=False).replace("\u00a0", " ")
    for words in (
        "in 32 statt in 9 Stunden",
        "beim Menschen noch 16 % der Wärme, beim Eis noch 27 %",
        "im Modell bis −9 °C",
        "nur noch bis 19 °C warm statt bis −9 °C",
        "27.3 W, ohne Jacke 172.5 W",
        "5.4 W auf und hält 8.6 h",
        "1.4 W und 32.1 h",
        "Die 3 cm sind 4.1 clo",
        "bis zu einer Haut von 35.5 °C. So warm wird sie in 4 °C wärmerer Luft, mit 3 cm Daunen also bei −5 °C",
        "0.38 m²·K/W auf, das Modell gibt 0.42",
        "rund achtmal schlechter",
    ):
        assert words in plain
