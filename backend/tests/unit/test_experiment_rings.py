"""The rings under the lens' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
lens of 1 m in the sodium lamp, 589.3 nm, a ring every 294.6 nm of gap, the
first dark ring at 0.77 mm, the tenth at 2.43 mm, fifteen in the view's 3 mm and
4.5 µm of gap at its edge; the middle dark, the brightest rings 15.7 %; the
squares of the radii in Newton's progression; Newton's 182-inch glass, his fifth
dark ring 5.14 mm across, the page's 5.16 mm in Young's yellow of 576.6 nm, his
gap of 1.43 µm; water, 0.87 of the rings' size, 221.0 nm a ring, 1.70 %; Young's
oil on flint, the middle bright at 0.083 %, the least 0.029 %, contrast 0.48;
from below, 100 % and 84.3 %, contrast 0.085; the He–Ne laser's first ring at
0.80 mm; the sodium rings washed out to a third after 493.5 rings, 17.1 mm out,
back after 987.1; daylight's contrast 90 %, 39 % and 7 % at the first, third and
fifth ring, coloured near the contact, white beyond; the flat's fringes 1.47 mm
apart, four in the view; a hollow of 1.05 µm three fringes deep in red light of
700 nm; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import newton_rings as nr
from staunlabor.domain.experiments import rings_figures

pytestmark = pytest.mark.unit

PAGE = nr.Rings()
INCH = 0.0254


def _light(rings: nr.Rings, r_m: float) -> float:
    """The lamp's light at ``r_m`` along the x axis, its lines weighted."""
    gap = nr.gap_m(rings, r_m, 0.0)
    return sum(w * nr.share(rings, gap, nm) for nm, w in nr.lines(rings))


def _darkest(rings: nr.Rings, lo: float, hi: float) -> float:
    """The darkest point between ``lo`` and ``hi``, by golden-section search."""
    gold = (math.sqrt(5) - 1) / 2
    for _ in range(90):
        a, b = hi - gold * (hi - lo), lo + gold * (hi - lo)
        if _light(rings, a) < _light(rings, b):
            hi = b
        else:
            lo = a
    return (lo + hi) / 2


def test_the_page_s_lens_shows_fifteen_dark_rings_the_first_at_0_77_mm():
    f = rings_figures(PAGE)
    assert PAGE.light == "sodium" and PAGE.radius_m == 1.0 and PAGE.field_mm == 3.0 and PAGE.gap == "air"
    assert f"{f.mean_nm:.1f}" == "589.3" and f"{f.step_nm:.1f}" == "294.6"
    assert f"{f.first_mm:.2f}" == "0.77" and f"{f.tenth_mm:.2f}" == "2.43"
    assert f.rings_in_view == 15 and f"{f.edge_gap_um:.1f}" == "4.5"
    assert f.centre_dark and f.centre_pct == pytest.approx(0.0, abs=1e-12)
    assert f"{f.high_pct:.1f}" == "15.7" and f.contrast == pytest.approx(1.0, abs=1e-12)
    # At the view's edge the lamp's rings are as clear as at the middle; daylight's are gone.
    assert f"{f.edge_contrast:.2f}" == "1.00"
    assert f"{rings_figures(nr.Rings(light='white')).edge_contrast:.2f}" == "0.00"
    # The tenth ring √10 times as far out as the first.
    assert f.tenth_mm / f.first_mm == pytest.approx(math.sqrt(10), rel=1e-12)


def test_the_exhibit_s_glasses_lamp_flat_and_hollow_are_the_ones_its_words_name():
    assert nr.INDEX == {"air": 1.0, "water": 1.333, "oil": 1.538, "crown": 1.52, "flint": 1.61}
    assert nr.LENS_GLASS == "crown" and nr.HENE_NM == 632.8 and nr.DAYLIGHT_K == 5778.0
    # The lamp's lines, the stronger twice the other.
    assert (nr.D2_NM, nr.D1_NM) == (588.995, 589.592) and nr.D2_WEIGHT == 2 * nr.D1_WEIGHT
    # The flat rests 20 mm left of the middle; the hollow lies 2 mm right of it, 1 mm wide.
    assert nr.FLAT_EDGE_M == 0.02 and nr.HOLLOW_AT_M == 0.002 and nr.HOLLOW_WIDTH_M == 0.001
    assert nr.band_nm(nr.Rings(light="white")) == 5.0 and nr.band_nm(PAGE) == 0.0


def test_the_middle_is_dark_because_only_the_plate_s_reflection_turns_the_wave_over():
    r1, r2 = nr.amplitudes(PAGE)
    # Glass into air: no turn; air into glass: turned over, as large.
    assert r1 > 0 and r2 < 0 and r1 == pytest.approx(-r2, rel=1e-15)
    assert nr.share(PAGE, 0.0, 589.0) == pytest.approx(0.0, abs=1e-15)
    # Half a wave of path further out the two add: the brightest, ((r₁ − r₂)/(1 − r₁r₂))².
    bright = nr.share(PAGE, 589.0e-9 / 4, 589.0)
    assert bright == pytest.approx(((r1 - r2) / (1 - r1 * r2)) ** 2, rel=1e-12)
    assert f"{100 * bright:.1f}" == "15.7"


def test_the_airy_sum_is_the_two_reflections_and_every_further_one():
    """The amplitude reflected, summed wave by wave: the lens's ``r₁``, then
    through it, off the plate and back, ``(1 − r₁²)·r₂·e^{iφ}``, then ever
    further round trips, each ``−r₁r₂·e^{iφ}`` times the last."""
    for rings in (PAGE, nr.Rings(gap="water"), nr.Rings(gap="oil", plate="flint")):
        r1, r2 = nr.amplitudes(rings)
        for phase in (0.0, 0.7, math.pi / 2, 2.0, math.pi, 5.5):
            wave = (1 - r1 * r1) * r2 * cmath.exp(1j * phase)
            total = r1 + sum(wave * (-r1 * r2 * cmath.exp(1j * phase)) ** k for k in range(60))
            assert abs(total) ** 2 == pytest.approx(nr.reflectance(r1, r2, phase), rel=1e-12)


def test_the_dark_rings_lie_where_the_gap_is_a_whole_number_of_half_waves_squares_in_progression():
    unit = (nr.D2_NM + nr.D1_NM) / 2 * 1e-9 * PAGE.radius_m
    found = [_darkest(PAGE, math.sqrt((m - 0.4) * unit), math.sqrt((m + 0.4) * unit)) for m in range(1, 13)]
    for m, r in enumerate(found, start=1):
        # The lines weighted 2 to 1 put the minima a hair inside the mean line's rings.
        assert r == pytest.approx(nr.ring_radius_m(PAGE, m), rel=1e-4) and r < nr.ring_radius_m(PAGE, m)
        # The squares as 1, 2, 3, …: Newton's 2, 4, 6, … of the diameters' squares, halved.
        assert (r / found[0]) ** 2 == pytest.approx(m, rel=1e-6)
    # t = r²/(2R) against the sphere's true sag at the view's edge: a few parts in 10¹².
    r, big = 3e-3, PAGE.radius_m
    assert nr.gap_m(PAGE, r, 0.0) == pytest.approx(big - math.sqrt(big * big - r * r), rel=1e-5)


def test_newton_s_182_inch_glass_in_young_s_yellow_gives_his_fifth_ring():
    yellow = 0.0000227 * INCH * 1e9
    assert f"{yellow:.1f}" == "576.6"
    glass = nr.Rings(light="mono", mono_nm=yellow, radius_m=91 * INCH)
    assert f"{glass.radius_m:.2f}" == "2.31"
    page = 2 * nr.ring_radius_m(glass, 5) * 1000
    newton = 16 / 79 * INCH * 1000
    assert f"{page:.2f}" == "5.16" and f"{newton:.2f}" == "5.14"
    # His third proportional: the gap at the ring, 32/567931 inch, 1.43 µm.
    gap = nr.gap_m(glass, 8 / 79 * INCH, 0.0)
    assert gap == pytest.approx(32 / 567931 * INCH, rel=1e-12)
    assert f"{gap * 1e6:.2f}" == "1.43"


def test_water_draws_the_rings_in_to_0_87_of_their_size():
    wet = rings_figures(nr.Rings(gap="water"))
    dry = rings_figures(PAGE)
    assert f"{wet.first_mm / dry.first_mm:.2f}" == "0.87"
    assert wet.first_mm / dry.first_mm == pytest.approx(1 / math.sqrt(1.333), rel=1e-12)
    assert f"{wet.step_nm:.1f}" == "221.0" and f"{wet.first_mm:.2f}" == "0.66"
    assert f"{wet.high_pct:.2f}" == "1.70" and wet.centre_dark
    assert wet.step_nm / dry.step_nm == pytest.approx(3 / 4, rel=1e-3)


def test_young_s_oil_between_crown_and_flint_makes_the_middle_bright():
    young = rings_figures(nr.Rings(gap="oil", plate="flint"))
    assert not young.centre_dark
    assert f"{young.centre_pct:.3f}" == "0.083" and young.centre_pct == pytest.approx(young.high_pct, rel=1e-12)
    assert f"{young.low_pct:.3f}" == "0.029" and f"{young.contrast:.2f}" == "0.48"
    # Gone to naught, the oil leaves crown on flint: Fresnel's reflection of the two touching.
    assert young.centre_pct / 100 == pytest.approx(((1.52 - 1.61) / (1.52 + 1.61)) ** 2, rel=1e-12)
    # The same oil on crown: the plate's reflection no longer turns the wave, the lens's does: dark again.
    r1, r2 = nr.amplitudes(nr.Rings(gap="oil"))
    assert r1 < 0 and r2 > 0 and rings_figures(nr.Rings(gap="oil")).centre_dark
    r1, r2 = nr.amplitudes(nr.Rings(gap="oil", plate="flint"))
    assert r1 < 0 and r2 < 0
    # Its first dark ring half a ring out: (1 − ½)·λ/(2n).
    assert young.first_mm == pytest.approx(math.sqrt(0.5 * 589.2935e-9 / 1.538) * 1000, rel=1e-9)


def test_seen_from_below_the_middle_is_bright_and_the_rings_pale():
    below = nr.Rings(seen="below")
    f = rings_figures(below)
    assert not f.centre_dark and f"{f.centre_pct:.0f}" == "100"
    assert f"{f.low_pct:.1f}" == "84.3" and f"{f.contrast:.3f}" == "0.085"
    for gap in (0.0, 1e-7, 3.3e-7, 2e-6):
        assert nr.share(PAGE, gap, 600.0) + nr.share(below, gap, 600.0) == pytest.approx(1.0, rel=1e-15)
    assert nr.centre_dark(nr.Rings(gap="oil", plate="flint", seen="below"))


def test_a_laser_s_rings_are_a_little_larger_the_first_at_0_80_mm():
    f = rings_figures(nr.Rings(light="mono"))
    assert f"{f.first_mm:.2f}" == "0.80" and f.mean_nm == nr.HENE_NM == 632.8
    assert f.washout_rings is None and f.beat_rings is None
    # The colour scales the rings: as √λ.
    assert f.first_mm / rings_figures(PAGE).first_mm == pytest.approx(math.sqrt(632.8 / 589.2935), rel=1e-12)


def test_the_sodium_rings_wash_out_to_a_third_after_493_5_rings_and_return_after_987():
    f = rings_figures(PAGE)
    assert f"{f.beat_rings:.1f}" == "987.1" and f"{f.washout_rings:.1f}" == "493.5"
    assert f"{f.washout_mm:.1f}" == "17.1"
    node = nr.washout_path_m()
    assert f"{node * 1e6:.1f}" == "290.8"
    # D'Anna and Corridoni's beat: at a node the stronger line's fringes less the weaker's, (2 − 1)/(2 + 1).
    assert nr.visibility(PAGE, node) == pytest.approx(1 / 3, rel=1e-9)
    assert nr.visibility(PAGE, 2 * node) == pytest.approx(1.0, rel=1e-9)
    assert nr.visibility(PAGE, 0.0) == pytest.approx(1.0, rel=1e-15)
    assert nr.visibility(nr.Rings(light="mono"), node) == pytest.approx(1.0, rel=1e-12)


def test_daylight_s_rings_are_coloured_near_the_contact_and_fade_after_a_few():
    day = nr.Rings(light="white")
    pairs = nr.lines(day)
    mean = sum(w for _, w in pairs) / sum(w / nm for nm, w in pairs)
    assert f"{mean:.0f}" == "556"
    shown = [nr.visibility(day, m * mean * 1e-9) for m in (1, 3, 5)]
    assert [f"{100 * v:.0f}" for v in shown] == ["90", "39", "7"]
    f = rings_figures(day)
    assert f.mean_nm is None and f.first_mm is None and f.rings_in_view is None
    assert nr.colour(day, 0.0) == pytest.approx((0.0, 0.0, 0.0), abs=1e-12)
    # The first order's yellow: red and green over blue; far out, white.
    r, g, b = nr.colour(day, 200e-9)
    assert r > g > b and r - b > 0.5
    far = nr.colour(day, 50e-6)
    assert max(far) - min(far) < 0.01
    # A band holding a whole fringe more at one end than the other has none.
    assert nr.fading(day, 0.0, 500.0) == 1.0 and abs(nr.fading(day, 25e-6, 500.0)) < 0.01


def test_a_flat_s_fringes_are_straight_and_1_47_mm_apart():
    flat = nr.Rings(glass="flat")
    f = rings_figures(flat)
    assert f"{f.spacing_mm:.2f}" == "1.47" and f.rings_in_view == 4
    assert f.first_mm is None and f.washout_mm is None
    # Straight: the gap does not change along y.
    assert nr.gap_m(flat, 1e-3, -2e-3) == nr.gap_m(flat, 1e-3, 2e-3) == nr.gap_m(flat, 1e-3, 0.0)
    level = rings_figures(nr.Rings(glass="flat", wedge_um_cm=0.0))
    assert level.spacing_mm is None and level.rings_in_view == 0


def test_a_hollow_bends_the_fringes_by_its_depth_in_half_waves():
    red = nr.Rings(light="mono", mono_nm=700.0, glass="flat", wedge_um_cm=0.0, hollow_um=1.05)
    assert f"{rings_figures(red).hollow_rings:.1f}" == "3.0"
    assert nr.gap_m(red, nr.HOLLOW_AT_M, 0.0) == pytest.approx(1.05e-6, rel=1e-12)
    assert nr.gap_m(red, nr.HOLLOW_AT_M + nr.HOLLOW_WIDTH_M, 0.0) == pytest.approx(1.05e-6 / math.e, rel=1e-12)
    # Under the lens the hollow deepens the gap the same.
    dent = nr.Rings(hollow_um=0.6)
    assert nr.gap_m(dent, 2e-3, 0.0) - nr.gap_m(PAGE, 2e-3, 0.0) == pytest.approx(0.6e-6, rel=1e-12)


def test_the_dark_rings_are_counted_past_the_middle_up_to_the_edge():
    step = 589.2935 / 2 * 1e-9
    assert nr.dark_rings_between(PAGE, 0.0, 15 * step) == 15
    assert nr.dark_rings_between(PAGE, 0.0, 15 * step * 0.999) == 14
    young = nr.Rings(gap="oil", plate="flint")
    half = 589.2935 / 2 / 1.538 * 1e-9
    assert nr.dark_rings_between(young, 0.0, 0.5 * half) == 1
    assert nr.dark_rings_between(young, 0.0, 0.49 * half) == 0
    assert nr.dark_gap_m(young, 1) == pytest.approx(0.5 * half, rel=1e-12)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="the light is one of"):
        nr.Rings(light="candle")
    with pytest.raises(ValueError, match="the glass on the plate"):
        nr.Rings(glass="prism")
    with pytest.raises(ValueError, match="the gap's filling"):
        nr.Rings(gap="honey")
    with pytest.raises(ValueError, match="the plate's glass"):
        nr.Rings(plate="quartz")
    with pytest.raises(ValueError, match="the side seen from"):
        nr.Rings(seen="aside")
    with pytest.raises(ValueError, match="380 to 780 nm"):
        nr.Rings(mono_nm=200.0)
    with pytest.raises(ValueError, match=r"0\.1 to 100 m"):
        nr.Rings(radius_m=math.nan)
    with pytest.raises(ValueError, match="naught to 100 µm"):
        nr.Rings(wedge_um_cm=-1.0)
    with pytest.raises(ValueError, match="naught to 10 µm"):
        nr.Rings(hollow_um=11.0)
    with pytest.raises(ValueError, match=r"0\.1 to 50 mm"):
        nr.Rings(field_mm=0.0)
    with pytest.raises(ValueError, match="naught or more"):
        nr.share(PAGE, -1e-9, 589.0)
    with pytest.raises(ValueError, match="naught or more"):
        nr.visibility(PAGE, math.inf)
    with pytest.raises(ValueError, match="coloured, not dark"):
        nr.dark_gap_m(nr.Rings(light="white"), 1)
    with pytest.raises(ValueError, match="naught or more"):
        nr.dark_gap_m(PAGE, -1)
    with pytest.raises(ValueError, match="naught-th"):
        nr.dark_gap_m(nr.Rings(seen="below"), 0)
    with pytest.raises(ValueError, match="only a lens"):
        nr.ring_radius_m(nr.Rings(glass="flat"), 1)
    with pytest.raises(ValueError, match="runs up from naught"):
        nr.dark_rings_between(PAGE, 2e-6, 1e-6)
    with pytest.raises(ValueError, match="coloured, not dark"):
        nr.dark_rings_between(nr.Rings(light="white"), 0.0, 1e-6)


def test_the_six_checks_hold():
    found = results("rings")
    assert [r.key for r in found] == ["squares", "newton", "water", "young", "fizeau", "contour"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rings")}
    assert found["squares"].expected == 6.0
    assert f"{found['newton'].expected:.3f}" == "5.144" and f"{found['newton'].measured:.3f}" == "5.163"
    assert f"{100 * found['newton'].deviation:.2f}" == "0.36"
    # Its allowance, 2 %: Newton's own step from above the glass to between them, 80 to 79, is 1.3 %.
    assert found["newton"].tolerance == 0.02 and f"{100 * (80 / 79 - 1):.1f}" == "1.3"
    assert found["water"].tolerance == 0.01 and found["fizeau"].tolerance == 0.012
    assert f"{100 * 12 / 986:.1f}" == "1.2"
    assert f"{found['water'].measured:.4f}" == "0.7502"
    assert f"{found['young'].expected:.4f}" == "0.0827"
    assert f"{found['fizeau'].measured:.1f}" == "987.1" and f"{100 * found['fizeau'].deviation:.2f}" == "0.42"
    assert found["contour"].expected == pytest.approx(3.0, rel=1e-12)
    assert found["contour"].setting["hollow_um"] == pytest.approx(1.05, rel=1e-12)
    assert found["newton"].setting["light"] == "mono" and found["young"].setting["plate"] == "flint"
