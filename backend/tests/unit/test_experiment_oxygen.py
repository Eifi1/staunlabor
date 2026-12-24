"""The engine of blood's oxygen against what its page states.

Every figure in the page's catalogue sentences is asserted here: blood 97.5 %
loaded in the lung at 104 mmHg and 75.1 % at 40, 45.2 ml a litre handed over at
rest and 156.9 in a working muscle; the ratio of taken to empty seats 6.5 times as
large at double the pressure; acid's 33.8 mmHg and its 19.5 % against 31.6; the
Jungfraujoch at 51 mmHg and 85 %, Everest at 35 and 67 %, and at naught with a
calm breath; the carrier that would give most at rest, its 114.3 ml there and
its 23 against 71 on Everest; the foetus's blood and myoglobin; the 6 points a
thinner lung costs and the 43 a hungrier muscle gets; single seats' 39 and 74 ml;
Hill's curve against Severinghaus'; West's air against the standard atmosphere;
the pressures for as much as at rest; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import oxygen_binding as oxygen
from staunlabor.domain.experiments import oxygen_figures, oxygen_standard

pytestmark = pytest.mark.unit

PAGE = oxygen.Blood()
WORK = replace(PAGE, tissue_mmhg=20.0, tissue_ph=7.2)
#: The breath that leaves West's 7.5 mmHg of carbon dioxide on the summit.
EVEREST = oxygen.Blood(8848.0, 40.0 / 7.5, 20.0)
JUNGFRAUJOCH = replace(PAGE, height_m=3454.0)


def _blood(p: float, p50: float = 26.6, hill: float = 2.7) -> float:
    return 100 * oxygen.saturation(p, p50, hill)


def test_blood_leaves_the_lung_97_5_percent_loaded_and_hands_over_just_under_a_quarter_at_rest():
    f = oxygen_figures(PAGE)
    assert f"{f.lung_mmhg:.0f}" == "104" and f"{f.air_mmhg:.0f}" == "760"
    assert f"{100 * f.loaded:.1f}" == "97.5" and f"{100 * f.left:.1f}" == "75.1"
    assert f"{f.given_ml:.1f}" == "45.2" and f.given_ml == pytest.approx(oxygen.REST_ML, rel=1e-12)
    assert f.given_share is not None and f"{100 * f.given_share:.0f}" == "23"
    assert f"{oxygen.FULL_ML:.0f}" == "201"
    # Of the seats, too, just under one in four empties.
    assert 0.2 < f.loaded - f.left < 0.25


def test_a_working_muscle_gets_156_9_ml_3_5_times_as_much():
    f = oxygen_figures(WORK)
    assert f"{f.given_ml:.1f}" == "156.9" and f.given_share is not None and f"{100 * f.given_share:.0f}" == "80"
    assert f"{f.given_ml / oxygen.REST_ML:.1f}" == "3.5"


def test_the_curve_is_half_full_at_p50_and_the_ratio_grows_6_5_fold_at_double_the_pressure():
    assert _blood(26.6) == pytest.approx(50.0, rel=1e-12)

    def ratio(p: float, hill: float) -> float:
        s = oxygen.saturation(p, 26.6, hill)
        return s / (1 - s)

    assert f"{ratio(50.0, 2.7) / ratio(25.0, 2.7):.1f}" == "6.5"
    assert ratio(50.0, 1.0) / ratio(25.0, 1.0) == pytest.approx(2.0, rel=1e-12)
    assert _blood(0.0) == 0.0


def test_acid_moves_the_curve_to_the_right():
    assert f"{oxygen.shifted_p50(WORK):.1f}" == "33.8" and oxygen.shifted_p50(PAGE) == 26.6
    assert f"{100 * oxygen_figures(WORK).left:.1f}" == "19.5"
    assert f"{100 * oxygen_figures(replace(WORK, tissue_ph=7.4)).left:.1f}" == "31.6"


def test_half_the_pressure_on_the_jungfraujoch_still_loads_the_blood_to_85_percent():
    f = oxygen_figures(JUNGFRAUJOCH)
    assert f"{f.lung_mmhg:.0f}" == "51" and f"{100 * f.loaded:.0f}" == "85"
    assert f"{f.lung_mmhg / oxygen_figures(PAGE).lung_mmhg:.1f}" == "0.5"


def test_everest_leaves_nothing_at_a_calm_breath_and_35_mmhg_at_5_3_times_as_much():
    calm = oxygen_figures(replace(PAGE, height_m=8848.0))
    assert calm.lung_mmhg == 0.0 and calm.given_ml == 0.0 and calm.given_share is None and calm.rest_at_mmhg is None
    f = oxygen_figures(EVEREST)
    assert f"{EVEREST.breathing:.1f}" == "5.3"
    assert f"{f.lung_mmhg:.0f}" == "35" and f"{100 * f.loaded:.0f}" == "67" and f"{f.given_ml:.0f}" == "71"


def test_the_carrier_at_the_geometric_mean_hands_over_most_and_would_fail_on_everest():
    lung = oxygen_figures(PAGE).lung_mmhg
    p50 = math.sqrt(lung * 40.0)
    assert f"{p50:.1f}" == "64.5"
    best = oxygen_figures(replace(PAGE, p50_mmhg=p50)).given_ml
    assert f"{best:.1f}" == "114.3" and f"{best / oxygen.REST_ML:.1f}" == "2.5"
    others = [oxygen_figures(replace(PAGE, p50_mmhg=float(p))).given_ml for p in range(1, 101)]
    assert max(others) < best
    up = oxygen_figures(replace(EVEREST, p50_mmhg=p50))
    assert f"{100 * up.loaded:.0f}" == "16" and f"{up.given_ml:.0f}" == "23"
    summit = oxygen_figures(EVEREST).lung_mmhg
    assert f"{math.sqrt(summit * 20.0):.1f}" == "26.3"


def test_the_foetus_s_blood_draws_from_the_mother_s_and_myoglobin_is_a_store():
    assert f"{_blood(30.0, 19.0):.0f}" == "77" and f"{_blood(30.0):.0f}" == "58"
    assert _blood(19.0, 19.0) == pytest.approx(50.0, rel=1e-12)
    assert f"{_blood(20.0, 2.39, 1.0):.0f}" == "89"


def test_the_top_of_the_curve_is_flat_and_the_foot_of_it_steep():
    lung = oxygen_figures(PAGE).lung_mmhg
    assert f"{_blood(lung) - _blood(lung - 40.0):.0f}" == "6" and f"{lung - 40.0:.0f}" == "64"
    assert f"{_blood(40.0) - _blood(20.0):.0f}" == "43"
    assert f"{_blood(40.0, hill=1.0) - _blood(20.0, hill=1.0):.0f}" == "17"


def test_single_seats_give_almost_as_much_at_rest_but_74_for_132_ml_at_20_mmhg():
    rest, work = oxygen_figures(PAGE), oxygen_figures(replace(PAGE, tissue_mmhg=20.0))
    assert f"{rest.lone_ml:.0f}" == "39" and f"{rest.given_ml:.0f}" == "45"
    assert f"{work.lone_ml:.0f}" == "74" and f"{work.given_ml:.0f}" == "132"
    alone = oxygen_figures(replace(PAGE, hill=1.0, bohr=0.0))
    assert alone.lone_ml == alone.given_ml


def test_hill_s_curve_strays_from_severinghaus_by_3_1_points_at_9_mmhg_and_0_7_from_20_on():
    off = {p / 10: abs(_blood(p / 10) - 100 * oxygen_standard(p / 10)) for p in range(1, 10_001)}
    worst = max(off, key=lambda p: off[p])
    assert f"{off[worst]:.1f}" == "3.1" and f"{worst:.0f}" == "9"
    assert max(v for p, v in off.items() if p >= 20) < 0.7


def test_west_s_air_reads_2_percent_above_the_standard_atmosphere_in_the_alps():
    standard = 760.0 * (1 - 0.0065 * 3454.0 / 288.15) ** 5.25588
    assert f"{100 * (oxygen.air_mmhg(3454.0) / standard - 1):.0f}" == "2"
    # Measured by West's expedition: 253 Torr on the summit, 400.4 at 5400 m; his formula claims 1 %.
    assert oxygen.air_mmhg(8848.0) == pytest.approx(253.0, rel=2e-3)
    assert oxygen.air_mmhg(5400.0) == pytest.approx(400.4, rel=1e-2)


def test_the_pressure_for_as_much_as_at_rest_falls_to_32_4_and_24_6():
    assert oxygen_figures(PAGE).rest_at_mmhg == pytest.approx(40.0, rel=1e-12)
    for b, words in ((JUNGFRAUJOCH, "32.4"), (EVEREST, "24.6")):
        at = oxygen_figures(b).rest_at_mmhg
        assert at is not None and f"{at:.1f}" == words
        assert oxygen_figures(replace(b, tissue_mmhg=at)).given_ml == pytest.approx(oxygen.REST_ML, rel=1e-9)


def test_the_tissue_s_pressure_never_stands_above_the_lung_s():
    f = oxygen_figures(replace(PAGE, height_m=5500.0, tissue_mmhg=60.0))
    assert f.tissue_mmhg == f.lung_mmhg and f.given_ml == 0.0
    # Lower pressure and more acid only ever let more go.
    given = [oxygen_figures(replace(PAGE, tissue_mmhg=float(p))).given_ml for p in range(100, 4, -1)]
    assert given == sorted(given)


def test_the_engine_refuses_what_no_blood_can_be():
    for bad, words in (
        ({"height_m": -1.0}, "0 to 9000 m"),
        ({"breathing": 0.0}, "1 to 8 times"),
        ({"tissue_mmhg": 0.0}, r"0\.5 to 150"),
        ({"tissue_ph": 7.5}, r"6\.8 to 7\.4"),
        ({"p50_mmhg": math.nan}, "1 to 100 mmHg"),
        ({"hill": 5.0}, "1 to 4"),
        ({"bohr": -0.1}, "0 to 3"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **bad)
    for curve in (lambda p: oxygen.saturation(p, 26.6, 2.7), oxygen_standard):
        with pytest.raises(ValueError, match="0 to 1000 mmHg"):
            curve(-1.0)


def test_the_six_checks_hold():
    found = results("oxygen")
    assert [r.key for r in found] == ["venous", "muscle", "given", "summit", "acid", "best"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("oxygen")}

    def words(key: str, digits: int) -> tuple[str, str]:
        return f"{found[key].expected:.{digits}f}", f"{found[key].measured:.{digits}f}"

    assert words("venous", 2) == ("74.95", "75.05") and words("muscle", 2) == ("31.98", "31.65")
    assert words("given", 1) == ("46.3", "45.2") and words("summit", 1) == ("35.0", "34.6")
    assert words("acid", 1) == ("33.2", "33.8") and words("best", 1) == ("114.3", "114.3")
    off = {key: f"{100 * r.deviation:.1f}" for key, r in found.items()}
    assert (off["muscle"], off["given"], off["summit"], off["acid"]) == ("1.0", "2.4", "1.0", "1.9")
    assert f"{0.55 / found['muscle'].expected:.3f}" == "0.017"
    lung = oxygen_figures(PAGE).lung_mmhg
    assert f"{lung:.2f}" == "104.05" and f"{oxygen_standard(lung):.4f}" == "0.9799"
    assert f"{oxygen_standard(40.0):.4f}" == "0.7495"
    assert f"{0.011 / (oxygen_standard(lung) - oxygen_standard(40.0)):.3f}" == "0.048"
    assert found["best"].setting["p50_mmhg"] == pytest.approx(64.5, abs=0.05)
