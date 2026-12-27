"""The kettledrum's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the tones without air, in a wall and over the kettle; the
air they carry against the head's own weight; what was measured on a real drum and how far off the model is; how fast
the swings die; the kettle's depth. And the engine's integrals against others worked out here, the slow way; the
refusals; the checks' figures.
"""

from __future__ import annotations

import math
from collections.abc import Callable

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kettledrum as drum
from staunlabor.domain.experiments import timpani_figures as figures
from staunlabor.domain.experiments.drum_membrane import bessel_j, bessel_zero, norm_sq

pytestmark = pytest.mark.unit

#: Packer's tables 7.1 and 7.2, after Christian and others: a drum of 64 cm at 5360 N/m, (1,1) to (5,1); the time to
#: fall by 60 dB, s.
MEASURED_HZ = (172, 258, 340, 420, 501)
MEASURED_S = (0.8, 1.7, 2.7, 1.7, 2.6)
#: Packer's table 6.1, after Christian and others: (3,1) and (5,1) calculated from the sound sent off alone, s.
CALCULATED_S = (4.6, 16.2)
#: Rossing: the typical fourth and fifth over the principal tone.
TYPICAL = (2.44, 2.90)


def at(surround: str = "kettle", **changes: float) -> drum.DrumheadFigures:
    return figures(drum.Drum(surround=surround, **changes))


def spelt(values: tuple[float, ...], digits: int = 2) -> str:
    return " ".join(f"{v:.{digits}f}" for v in values)


def simpson(f: Callable[[float], float], lo: float, hi: float, n: int = 2000) -> float:
    step = (hi - lo) / n
    return step / 3 * sum((1 if i in (0, n) else 4 if i % 2 else 2) * f(lo + i * step) for i in range(n + 1))


def test_the_page_starts_over_the_kettle_struck_10_cm_from_the_rim():
    assert drum.Drum() == drum.Drum("kettle", 5360, 22, 38, 0)
    assert drum.RADIUS_M * 100 - drum.Drum().strike_cm == pytest.approx(10)
    # The thesis's best depth, 1.2 radii, to the centimetre.
    assert round(1.2 * drum.RADIUS_M * 100) == drum.Drum().depth_cm


def test_the_five_tones_without_air_in_a_wall_and_over_the_kettle():
    assert spelt(at("none").parts[1:]) == "2.00 2.68 3.33 3.96 4.58"
    assert spelt(at("wall").parts[1:]) == "2.00 2.94 3.85 4.74 5.61"
    assert spelt(at().parts[1:]) == "2.00 3.03 3.99 4.93 5.85"
    assert spelt(at().tones_hz, 0) == "147 179 272 358 442 525"
    # The air alone brings them most of the way.
    assert spelt((at("none").off_semitones, at("wall").off_semitones, at().off_semitones), 1) == "4.7 1.2 0.4"


def test_the_lowest_of_the_five_carries_more_air_than_the_head_weighs_and_the_others_less():
    air = at().air_kg_m2
    assert f"{air[1]:.2f} {air[5]:.2f} {drum.DENSITY_KG_M2:.2f}" == "0.34 0.11 0.26"
    assert air[1] > drum.DENSITY_KG_M2 > air[2] > air[3] > air[4] > air[5] > 0
    assert f"{at('none').tones_hz[1]:.0f}" == "273"


def test_the_model_against_the_drum_that_was_measured():
    model = at().tones_hz[1:]
    assert spelt(tuple(2 * hz / 172 for hz in MEASURED_HZ)) == "2.00 3.00 3.95 4.88 5.83"
    assert f"{model[0] / MEASURED_HZ[0] - 1:.3f}" == "0.043"
    for hz, real in zip(model, MEASURED_HZ, strict=True):
        assert 0 <= (hz / model[0]) / (real / MEASURED_HZ[0]) - 1 < 0.011
    assert model[3] / model[0] == pytest.approx(TYPICAL[0], rel=0.011)
    assert model[4] / model[0] == pytest.approx(TYPICAL[1], rel=0.011)


def test_the_high_swings_ring_far_too_long_and_the_principal_one_as_measured():
    ring = [s or 0.0 for s in at().ring_s]
    assert spelt(tuple(ring[:2]), 2) == "0.05 0.81"
    assert f"{ring[1]:.1f} {ring[3]:.1f} {ring[5]:.0f}" == "0.8 5.2 44"
    assert (MEASURED_S[0], MEASURED_S[2], MEASURED_S[4]) == (0.8, 2.7, 2.6)
    # A closer calculation of the sound alone rings longer than the drum measured, and shorter than this model.
    assert CALCULATED_S == (4.6, 16.2)
    assert MEASURED_S[2] < CALCULATED_S[0] < ring[3] and MEASURED_S[4] < CALCULATED_S[1] < ring[5]
    assert f"{at('wall').ring_s[1]:.1f}" == "0.3"
    assert at("none").ring_s == (None,) * 6


def test_first_the_thud_then_the_note_and_in_the_middle_only_the_thud():
    assert at().loudest == 0
    assert at().level_db[0] == 0
    assert at(time_s=0.05).loudest == 2
    assert at(time_s=1).loudest == 4
    assert at(time_s=at().ring_s[0] or 0).level_db[0] == pytest.approx(-60)
    middle = at(strike_cm=0)
    assert middle.loudest == 0 and middle.level_db[1:] == (None,) * 5
    assert at("none").loudest is None and at("none").level_db == (None,) * 6


def test_a_flat_kettle_puts_the_tones_off():
    assert f"{at(depth_cm=10).off_semitones:.1f} {at(depth_cm=38).off_semitones:.1f}" == "1.8 0.4"
    # As Rossing says: less air in the kettle lifts the swing without a still line and lowers the one with one.
    assert at(depth_cm=10).tones_hz[0] > at().tones_hz[0]
    assert at(depth_cm=10).tones_hz[1] < at().tones_hz[1]
    assert at(depth_cm=10).air_kg_m2[0] < 0


@pytest.mark.parametrize("m", drum.MODES)
def test_the_wavenumbers_in_a_swing_are_its_hankel_transform(m: int):
    j = bessel_zero(m, 1)
    for kappa in (0.4, 1.7, 9.0):
        transform = simpson(lambda r, kappa=kappa: bessel_j(m, j * r) * bessel_j(m, kappa * r) * r, 0, 1, 400)
        # B is the integral of 2·H²/J_{m+1}(j)² over the wavenumbers.
        assert drum._spectrum(m, kappa) == pytest.approx(2 * (transform / bessel_j(m + 1, j)) ** 2, rel=1e-8)
    assert drum._spectrum(m, j) == pytest.approx(drum._spectrum(m, j + 1e-5), rel=1e-4)


@pytest.mark.parametrize("m", drum.MODES)
def test_the_equal_steps_give_the_open_air_s_integrals(m: int):
    k = 0.9
    fine = simpson(lambda u: drum._spectrum(m, math.hypot(k, u)), 0, 40)
    assert drum._outside(m, k) == pytest.approx(fine, rel=1e-4)
    sent = simpson(lambda a: drum._spectrum(m, k * math.sin(a)) * k * math.sin(a), 0, math.pi / 2)
    assert drum._radiated(m, k) == pytest.approx(sent, rel=1e-5)


@pytest.mark.parametrize("m", drum.MODES)
def test_the_kettle_s_shapes_weigh_as_their_overlap_with_the_swing(m: int):
    j, k, depth = bessel_zero(m, 1), 0.7, 1.2
    own = norm_sq(m, 1) / (2 * math.pi if m == 0 else math.pi)
    total = 0.0
    for y in drum._flat(m)[:4]:
        both = simpson(lambda r, y=y: bessel_j(m, j * r) * bessel_j(m, y * r) * r, 0, 1, 400)
        square = simpson(lambda r, y=y: bessel_j(m, y * r) ** 2 * r, 0, 1, 400)
        q = complex(y * y - k * k) ** 0.5
        total += (
            both
            * both
            / square
            / own
            / (q * (math.e ** (q * depth) - math.e ** (-q * depth)))
            * (math.e ** (q * depth) + math.e ** (-q * depth))
        ).real
    # The four shapes left out here weigh less than three thousandths.
    assert drum._inside(m, k, depth) == pytest.approx(total, rel=3e-3)


def test_each_tone_fits_the_load_it_makes():
    for surround in ("wall", "kettle"):
        for tension in (3000, 5360, 9000):
            f = at(surround, tension_n_m=tension)
            for m in drum.MODES:
                heavy = drum.DENSITY_KG_M2 + f.air_kg_m2[m]
                by_hand = bessel_zero(m, 1) / (2 * math.pi * drum.RADIUS_M) * math.sqrt(tension / heavy)
                assert f.tones_hz[m] == pytest.approx(by_hand, rel=1e-9)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"surround": "box"}, "one of none, wall, kettle"),
        ({"tension_n_m": 2999}, "tension, N/m, is 3000 to 9000"),
        ({"tension_n_m": math.nan}, "tension, N/m, is 3000 to 9000"),
        ({"strike_cm": 31}, "strike, cm from the middle, is 0 to 30"),
        ({"depth_cm": 9}, "kettle's depth, cm, is 10 to 80"),
        ({"time_s": 3.1}, "time, s, is 0 to 3"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        drum.Drum(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("timpani")}
    assert set(found) == {"bare_lowest", "bare_second", "principal", "second", "fourth", "ring"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    bare = found["bare_lowest"]
    assert f"{bare.expected:.1f} {bare.measured:.1f}" == "171.2 171.1"
    assert f"{found['bare_second'].measured:.4f}" == "1.3403"
    assert f"{found['principal'].measured:.0f}" == "179"
    assert f"{found['second'].measured:.3f} {found['second'].deviation:.3f}" == "1.514 0.009"
    assert f"{found['fourth'].measured:.3f} {found['fourth'].deviation:.3f}" == "2.466 0.011"
    assert f"{found['ring'].measured:.2f}" == "0.81"
