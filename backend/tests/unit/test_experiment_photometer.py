"""The grease spot between two lamps' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the lamps, a
candle's 1 cd, a Hefner lamp's 0.92 cd, bulbs of 25, 40 and 60 W with 15.9, 35.8
and 63.7 cd; the paper of 80 g/m² throwing back 69.3 % and letting through
28.3 %, the spot 31.7 % and 65.9 %, both absorbing 2.3 to 2.4 %, the spot losing
37.6 points of the light from the front and gaining 37.6 of the light from
behind; lit from one side only the spot 133 % brighter or 54 % darker; the
page's bench, 1.2 m, the paper 40 cm from the left bulb, 99.5 against 24.9 lx,
four times the light, the spot 36.9 % darker from the left and 61.7 % brighter
from the right; the balance at 60 cm, the spot unseen over 7.7 mm, from 596.1
to 603.9 mm, the ratio read to −2.5 and +2.6 %; at 2 % 15.6 mm and about 5 %,
the best eye's 0.272 % 2.0 mm and 0.66 %; a disc half open balancing at 49.7
cm, a quarter at 40.0 cm; a candle against a 25 W bulb at 24.05 cm, 4.9 mm,
against a 60 W bulb at 13.4 cm, 3.0 mm, the same per cent; 25 W against 60 W at
40.0 cm; the two sides' vanishing points 0.14 mm apart; half the grease 18.5
mm; the Kubelka–Munk sheet against its own differential equations; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import grease_photometer as photometer
from staunlabor.domain.experiments import photometer_figures

pytestmark = pytest.mark.unit

PAGE = photometer.Bench()
MIDDLE = photometer.Bench(position_m=0.6)
#: The page's other marks for the eye (``simulate/photometer.ts``): German Wikipedia's
#: 2 %, and Crumey's C∞ in daylight for the best laboratory eye.
WEBER_HIGH = 0.02
LAB_THRESHOLD = 2.720e-3


def _absorbed(sheet: photometer.Sheet) -> float:
    return 1 - sheet.reflectance - sheet.transmittance


def _pct(x: float, digits: int = 1) -> str:
    return f"{100 * x:.{digits}f}"


def test_the_lamps_are_a_candle_a_hefner_lamp_and_three_bulbs():
    lamps = photometer.LAMPS
    assert list(lamps) == ["candle", "hefner", "bulb25", "bulb40", "bulb60"]
    assert lamps["candle"] == 1.0 and lamps["hefner"] == 0.92
    assert [f"{lamps[k]:.1f}" for k in ("bulb25", "bulb40", "bulb60")] == ["15.9", "35.8", "63.7"]
    # A uniform candela spreads 4π lumens: 200 lm are 15.9 cd.
    assert lamps["bulb25"] * 4 * math.pi == pytest.approx(200.0, rel=1e-15)
    assert lamps["bulb60"] / lamps["bulb25"] == pytest.approx(4.0, rel=1e-15)


def test_the_paper_throws_back_69_percent_the_spot_lets_through_66():
    assert photometer.GRAMMAGE_KG_M2 == 0.080
    # 300 and 3 cm²/g, within Hubbe et al.'s 250–400 and 1–10 for bleached hardwood pulp.
    assert photometer.SCATTER_M2_KG * 10 == 300 and photometer.ABSORB_M2_KG * 10 == 3
    f = photometer_figures(PAGE)
    assert (_pct(f.paper_r), _pct(f.paper_t)) == ("69.3", "28.3")
    assert (_pct(f.spot_r), _pct(f.spot_t)) == ("31.7", "65.9")
    paper, spot = photometer.paper(), photometer.spot(0.2)
    assert (_pct(_absorbed(paper)), _pct(_absorbed(spot))) == ("2.3", "2.4")
    # What the spot loses of the front light it gains of the light from behind, to a tenth of a point.
    loss, gain = f.paper_r - f.spot_r, f.spot_t - f.paper_t
    assert _pct(loss) == _pct(gain) == "37.6"
    # Lit from behind only the spot is 133 % brighter; from the front only 54 % darker.
    assert f"{100 * photometer.contrast(0.0, 1.0, paper, spot):.0f}" == "133"
    assert f"{100 * photometer.contrast(1.0, 0.0, paper, spot):.0f}" == "-54"


def test_the_sheet_is_kubelka_and_munk_s_layer_stepped_through_its_thickness():
    """Eqs. (1) and (2) of Hubbe et al., ``−di = −(s + k)·i·dx + s·j·dx``,
    ``dj = −(s + k)·j·dx + s·i·dx``, stepped by Runge–Kutta from the dark side
    (``i = T``, ``j = 0``) to the lit one, where ``i = 1`` and ``j = R``."""
    for scatter in (2.4, 0.48, 0.12):
        absorb, steps = 0.024, 4000
        h = 1.0 / steps

        def slope(i: float, j: float, s: float = scatter, k: float = absorb) -> tuple[float, float]:
            # Going up through the sheet: di/dx = (s + k)·i − s·j, dj/dx = s·i − (s + k)·j (x up).
            return (s + k) * i - s * j, s * i - (s + k) * j

        i, j = 1.0, 0.0
        for _ in range(steps):
            a = slope(i, j)
            b = slope(i + h / 2 * a[0], j + h / 2 * a[1])
            c = slope(i + h / 2 * b[0], j + h / 2 * b[1])
            d = slope(i + h * c[0], j + h * c[1])
            i += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
            j += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
        layer = photometer.sheet(scatter, absorb)
        assert layer.reflectance == pytest.approx(j / i, rel=1e-10)
        assert layer.transmittance == pytest.approx(1 / i, rel=1e-10)
    # With no absorption, Kubelka and Munk's eq. 9: R = SW/(SW + 1), all the rest let through.
    white = photometer.sheet(2.4, 0.0)
    assert white.reflectance == pytest.approx(2.4 / 3.4, rel=1e-15) and _absorbed(white) == pytest.approx(0, abs=1e-15)
    assert photometer.sheet(2.4, 1e-12).reflectance == pytest.approx(white.reflectance, rel=1e-9)


def test_the_page_s_bench_gets_four_times_the_light_from_the_left():
    assert (PAGE.left, PAGE.right, PAGE.length_m, PAGE.position_m) == ("bulb25", "bulb25", 1.2, 0.4)
    assert (PAGE.open_share, PAGE.grease, PAGE.threshold) == (1.0, 0.2, 0.01)
    f = photometer_figures(PAGE)
    assert (f"{f.left_lx:.1f}", f"{f.right_lx:.1f}") == ("99.5", "24.9")
    assert f"{f.ratio:.2f}" == "4.00" and f.found_ratio == pytest.approx(4.0) and f.true_ratio == 1.0
    assert (_pct(f.contrast_left), _pct(f.contrast_right)) == ("-36.9", "61.7")
    assert f.seen_left and f.seen_right
    # Read here, the distances would make the right bulb four times the left: 300 % off.
    assert f.found_error == pytest.approx(3.0, rel=1e-12)


def test_at_the_middle_the_spot_is_unseen_over_7_7_mm_the_ratio_read_to_2_6_percent():
    f = photometer_figures(MIDDLE)
    assert f.balance_m == pytest.approx(0.6, rel=1e-15)
    assert not f.seen_left and not f.seen_right
    assert abs(f.contrast_left) < 2e-4 and f.contrast_left == f.contrast_right
    assert (f"{1000 * f.band_from_m:.1f}", f"{1000 * f.band_to_m:.1f}") == ("596.1", "603.9")
    assert f"{1000 * (f.band_to_m - f.band_from_m):.1f}" == "7.7"
    assert f.error_low is not None and f.error_high is not None
    assert (_pct(f.error_low), _pct(f.error_high)) == ("-2.5", "2.6")
    # At the stretch's ends each side's contrast is the threshold, and inside neither reaches it.
    for x in (f.band_from_m, f.band_to_m):
        at = photometer_figures(photometer.Bench(position_m=x))
        assert max(abs(at.contrast_left), abs(at.contrast_right)) == pytest.approx(0.01, rel=1e-9)
    for x in (0.597, 0.6, 0.603):
        assert not photometer_figures(photometer.Bench(position_m=x)).seen_left
    # The two sides' vanishing points lie 0.14 mm apart, either side of the equal light.
    assert f.null_left_m is not None and f.null_right_m is not None
    assert f"{1000 * (f.null_left_m - f.null_right_m):.2f}" == "0.14"
    assert f.null_right_m < f.balance_m < f.null_left_m


def test_a_coarser_eye_widens_the_stretch_the_best_eye_narrows_it():
    assert photometer.WEBER_LOW == 0.01 and PAGE.threshold == photometer.WEBER_LOW
    two = photometer_figures(photometer.Bench(position_m=0.6, threshold=WEBER_HIGH))
    assert f"{1000 * (two.band_to_m - two.band_from_m):.1f}" == "15.6"
    assert two.error_low is not None and two.error_high is not None
    assert (_pct(two.error_low), _pct(two.error_high)) == ("-5.1", "5.3")
    lab = photometer_figures(photometer.Bench(position_m=0.6, threshold=LAB_THRESHOLD))
    assert f"{1000 * (lab.band_to_m - lab.band_from_m):.1f}" == "2.0"
    assert lab.error_low is not None and lab.error_high is not None
    assert (_pct(lab.error_low, 2), _pct(lab.error_high, 2)) == ("-0.66", "0.66")


def test_the_spinning_disc_moves_the_balance_to_49_7_and_40_cm():
    half = photometer_figures(photometer.Bench(open_share=0.5))
    assert f"{100 * half.balance_m:.1f}" == "49.7"
    assert half.balance_m == pytest.approx(1.2 / (1 + math.sqrt(2)), rel=1e-15)
    quarter = photometer_figures(photometer.Bench(open_share=0.25))
    assert f"{100 * quarter.balance_m:.1f}" == "40.0"
    # The distances read with the disc's share give the bulbs equal.
    at = photometer_figures(photometer.Bench(open_share=0.25, position_m=quarter.balance_m))
    assert at.found_ratio == pytest.approx(1.0, rel=1e-12) and not at.seen_left


def test_a_candle_against_bulbs_balances_close_to_the_candle_to_the_same_per_cent():
    bulb = photometer_figures(photometer.Bench(left="candle"))
    assert f"{100 * bulb.balance_m:.2f}" == "24.05"
    assert f"{1000 * (bulb.band_to_m - bulb.band_from_m):.1f}" == "4.9"
    sixty = photometer_figures(photometer.Bench(left="candle", right="bulb60"))
    assert f"{100 * sixty.balance_m:.1f}" == "13.4"
    assert f"{1000 * (sixty.band_to_m - sixty.band_from_m):.1f}" == "3.0"
    # The stretch's millimetres change with the lamps, its per cent do not.
    assert (bulb.error_low, bulb.error_high) == (sixty.error_low, sixty.error_high)
    four = photometer_figures(photometer.Bench(right="bulb60"))
    assert f"{100 * four.balance_m:.1f}" == "40.0"
    assert photometer.position_for(photometer.Bench(left="hefner", right="candle"), 1.0) == pytest.approx(
        1.2 / (1 + math.sqrt(1 / 0.92)), rel=1e-15
    )


def test_less_grease_a_blunter_spot_and_none_at_all_never_shows():
    half = photometer_figures(photometer.Bench(position_m=0.6, grease=0.5))
    assert f"{1000 * (half.band_to_m - half.band_from_m):.1f}" == "18.5"
    widths = [
        photometer_figures(photometer.Bench(position_m=0.6, grease=g)).band_to_m
        - photometer_figures(photometer.Bench(position_m=0.6, grease=g)).band_from_m
        for g in (0.05, 0.2, 0.5, 0.9)
    ]
    assert widths == sorted(widths)
    bare = photometer_figures(photometer.Bench(grease=1.0))
    assert bare.null_left_m is None and bare.null_right_m is None
    assert (bare.band_from_m, bare.band_to_m, bare.error_low, bare.error_high) == (0.0, 1.2, None, None)
    assert not bare.seen_left and not bare.seen_right


def test_the_contrast_falls_from_the_left_and_rises_from_the_right():
    paper, spot = photometer.paper(), photometer.spot(0.2)
    rhos = [0.1, 0.5, 0.9, 1.0, 1.1, 2.0, 10.0]
    left = [photometer.contrast(r, 1.0, paper, spot) for r in rhos]
    right = [photometer.contrast(1.0, r, paper, spot) for r in rhos]
    assert left == sorted(left, reverse=True) and right == sorted(right)
    # Equal light shows the same from both sides, whatever the paper.
    assert photometer.contrast(1.0, 1.0, paper, spot) == pytest.approx(
        (spot.reflectance + spot.transmittance) / (paper.reflectance + paper.transmittance) - 1, rel=1e-15
    )
    zero = photometer.null_ratio(paper, spot)
    assert zero is not None and photometer.contrast(zero, 1.0, paper, spot) == pytest.approx(0.0, abs=1e-15)
    assert photometer.contrast(1.0, 1 / zero, paper, spot) == pytest.approx(0.0, abs=1e-15)
    # An eye that needs more than the spot ever shows (133 % and 54 %) sees nothing anywhere.
    assert photometer.band(paper, spot, 2.0) == (0.0, math.inf)


def test_the_engine_refuses_what_no_bench_can_be():
    with pytest.raises(ValueError, match="a lamp is one of"):
        photometer.Bench(left="sun")
    with pytest.raises(ValueError, match=r"0\.5 to 5 m"):
        photometer.Bench(length_m=0.2, position_m=0.1)
    with pytest.raises(ValueError, match="a centimetre from either lamp"):
        photometer.Bench(position_m=1.195)
    with pytest.raises(ValueError, match="open"):
        photometer.Bench(open_share=0.0)
    with pytest.raises(ValueError, match="scattering"):
        photometer.Bench(grease=1.5)
    with pytest.raises(ValueError, match="threshold"):
        photometer.Bench(threshold=math.nan)
    with pytest.raises(ValueError, match="scatters more than naught"):
        photometer.sheet(0.0, 0.1)
    with pytest.raises(ValueError, match="scattering"):
        photometer.spot(0.0)
    with pytest.raises(ValueError, match="candelas"):
        photometer.illuminance_lx(1.0, 0.0)
    with pytest.raises(ValueError, match="lit from one side"):
        photometer.contrast(0.0, 0.0, photometer.paper(), photometer.spot(0.2))
    with pytest.raises(ValueError, match="ratio of light"):
        photometer.position_for(PAGE, -1.0)
    with pytest.raises(ValueError, match="threshold is more"):
        photometer.band(photometer.paper(), photometer.spot(0.2), 0.0)


def test_the_six_checks_hold():
    found = results("photometer")
    assert [r.key for r in found] == ["equal_light", "talbot", "sheet", "art", "turn_round", "weber"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("photometer")}
    assert f"{found['equal_light'].expected:.5f}" == "0.24051"
    assert f"{1000 * (found['equal_light'].measured - found['equal_light'].expected):.2f}" == "0.05"
    paper, spot = photometer.paper(), photometer.spot(0.2)
    assert f"{100 * (_absorbed(spot) - _absorbed(paper)):.3f}" == "0.018"
    assert f"{found['talbot'].expected:.5f}" == "0.49706"
    ks = 0.01
    r_inf = 1 + ks - math.sqrt(ks**2 + 2 * ks)
    assert f"{r_inf:.4f}" == "0.8682" and f"{2.4 * (1 / r_inf - r_inf):.4f}" == "0.6805"
    assert f"{found['sheet'].expected:.4f}" == "0.6932"
    assert f"{found['art'].expected:.4f}" == "0.1000"
    assert f"{found['turn_round'].expected:.5f}" == "0.24051"
    f = photometer_figures(photometer.Bench(left="candle", position_m=found["turn_round"].expected))
    assert f.null_left_m is not None and f.null_right_m is not None
    assert f"{1000 * (f.null_left_m - f.null_right_m):.2f}" == "0.09"
    assert f"{1000 * found['weber'].expected:.2f}" == "7.70"
    # The titles' and the steps' figures: 49.71 cm, 69.32 %, the spot's 0.3175 and 0.6588,
    # 24.051 cm, ρ from 0.9747 to 1.0260 between 596.15 and 603.85 mm, 200 lm as 15.9 cd.
    assert f"{100 * found['talbot'].expected:.2f}" == "49.71"
    assert f"{100 * found['sheet'].expected:.2f}" == "69.32"
    assert (f"{spot.reflectance:.4f}", f"{spot.transmittance:.4f}") == ("0.3175", "0.6588")
    assert f"{100 * found['turn_round'].expected:.3f}" == "24.051"
    low, high = photometer.band(paper, spot, 0.01)
    assert (f"{low:.4f}", f"{high:.4f}") == ("0.9747", "1.0260")
    middle = photometer_figures(MIDDLE)
    assert (f"{1000 * middle.band_from_m:.2f}", f"{1000 * middle.band_to_m:.2f}") == ("596.15", "603.85")
    assert f"{photometer.LAMPS['bulb25']:.1f}" == "15.9" and f"{100 * LAB_THRESHOLD:.2f}" == "0.27"
    for r in found.values():
        assert r.setting["length_m"] == 1.2 and r.setting["threshold"] == 0.01 and r.setting["grease"] == 0.2
