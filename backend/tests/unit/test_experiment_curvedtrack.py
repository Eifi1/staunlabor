"""The track that bends, against the physics its page states.

Every figure in the page's sentences is asserted here: 14.0 cm at 63 MeV/c and 111 cm at 500, 3 mm off a straight line; what 6 mm of
lead leave of a positron; the speeds and droplets of the three particles; a proton's reach against Anderson's 5 mm and NIST's tables;
which side each charge bends to; the track that reads both ways; every status line's case, the sliders' ends among them; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import json
import math
import re
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import curvedtrack_figures as figures
from staunlabor.domain.experiments import magnetic_track as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
#: What Anderson's lecture says of his photograph: the energies, MeV, the proton's reach and the track's length, mm.
ANDERSON_AFTER_MEV = 23
ANDERSON_PROTON_MM = 5
ANDERSON_TRACK_MM = 50

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/curvedtrack"
COMMA = ("es", "fr", "it", "hu")


def _words(code: str) -> dict:
    """The page's words with plain spaces and decimal points, whatever the language writes."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if code in COMMA:
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    return json.loads(text)["experiments"]


#: NIST's ESTAR table for electrons in lead, the rows used here: the energy, MeV, and the range, g/cm² (physics.nist.gov, Star/ESTAR).
ESTAR_LEAD = ((17.5, 8.713), (20.0, 9.399), (60.0, 15.74), (70.0, 16.70))


def _between(x: float, low: tuple[float, float], high: tuple[float, float]) -> float:
    return low[1] + (high[1] - low[1]) * (x - low[0]) / (high[0] - low[0])


def _with(**change) -> engine.CurvedtrackFigures:
    return figures(engine.Setup(**{"particle": "electron", "momentum_mev": 63.0, **change}))


def test_the_page_starts_with_a_positron_of_63_mev_from_below_at_6_mm_of_lead():
    assert (PAGE.particle, PAGE.charge, PAGE.from_below) == ("electron", 1, True)
    assert (PAGE.momentum_mev, PAGE.field_t, PAGE.plate_mm) == (63.0, 1.5, 6.0)
    assert 2 * engine.HALF_CM == 17


def test_the_radius_is_14_cm_at_63_and_111_cm_at_500_which_leaves_3_mm_over_the_chamber():
    f = figures(PAGE)
    assert f"{f.before.radius_cm:.1f}" == "14.0"
    fast = _with(momentum_mev=500.0, plate_mm=0.0)
    assert f"{fast.before.radius_cm:.0f}" == "111"
    # The bow of an arc over a chord of 17 cm: r − √(r² − 8.5²).
    r = fast.before.radius_cm
    assert f"{10 * (r - math.sqrt(r * r - 8.5**2)):.0f}" == "3"
    assert _with(momentum_mev=126.0).before.radius_cm == pytest.approx(2 * f.before.radius_cm, rel=1e-12)


def test_the_track_lies_on_the_circle_of_its_radius():
    """Without lead an electron loses only 2.2 keV a centimetre, so its track is a circle about a point at its radius."""
    f = _with(momentum_mev=100.0, plate_mm=0.0)
    r = f.before.radius_cm
    assert all(math.hypot(x + r, y) == pytest.approx(r, rel=2e-3) for x, y, _ in f.before_cm + f.after_cm)


def test_six_millimetres_of_lead_leave_a_positron_16_9_mev_c_and_3_8_cm():
    after = figures(PAGE).after
    assert after is not None
    assert f"{after.momentum_mev:.1f}" == "16.9" and f"{after.radius_cm:.1f}" == "3.8"
    assert f"{after.kinetic_mev:.1f}" == "16.4"
    # The formula takes somewhat too much: NIST's ranges leave 19 MeV. Anderson's positron had more left than either mean.
    low, high, below, above = ESTAR_LEAD
    left_g = _between(figures(PAGE).before.kinetic_mev, below, above) - 0.6 * 11.35
    nist = _between(left_g, low[::-1], high[::-1])
    assert f"{nist:.0f}" == "19"
    assert math.floor(after.kinetic_mev) == 16 < nist < ANDERSON_AFTER_MEV


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_these_figures_in_every_language(code: str):
    words = _words(code)["curvedtrack"]
    assert set(re.findall(r"\d+", words["computed"]["real"])) == {"6", "19", "16", str(ANDERSON_AFTER_MEV)}
    assert "500 MeV/c" in words["model"]["mass"] and "4.5" in words["model"]["mass"]


def test_the_loss_in_lead_is_the_energy_and_one_critical_energy_a_radiation_length():
    a = _with(plate_mm=1.0)
    assert a.after is not None
    slope = a.lost_mev / 0.1
    middle = (a.before.kinetic_mev + a.after.kinetic_mev) / 2 + 0.511
    assert slope == pytest.approx((middle + 7.16) / 0.5612, rel=5e-3)
    assert engine.CRITICAL_MEV == {-1: 7.43, 1: 7.16}


def test_at_63_mev_c_the_three_differ_in_speed_and_droplets():
    positron, muon, proton = (_with(particle=name).before for name in ("electron", "muon", "proton"))
    assert positron.beta > 0.9999 and f"{positron.drops:.2f}" == "1.00"
    assert f"{muon.beta:.1f}" == "0.5"
    assert f"{100 * proton.beta:.1f}" == "6.7" and f"{proton.drops:.0f}" == "223"
    # The droplets give the mass back: m = p·√(n − 1).
    assert proton.momentum_mev * math.sqrt(proton.drops - 1) == pytest.approx(938.272, rel=1e-6)
    # At the slider's end the electron and the muon look almost alike, the proton does not yet.
    fast = [_with(particle=name, momentum_mev=500.0).before for name in ("electron", "muon", "proton")]
    assert fast[1].drops / fast[0].drops < 1.05 and f"{fast[2].drops / fast[0].drops:.1f}" == "4.5"


def test_6_mm_of_lead_stop_a_muon_of_63_and_take_7_7_mev_from_one_of_300():
    assert _with(particle="muon").after is None
    f = _with(particle="muon", momentum_mev=300.0)
    assert f.after is not None and f"{f.lost_mev:.1f}" == "7.7"


def test_a_proton_bent_as_anderson_s_track_gets_3_8_mm_not_50():
    f = _with(plate_mm=4.738)
    assert f.after is not None and f"{f.after.momentum_mev:.2f}" == "23.00"
    assert f"{10 * f.proton_range_cm:.1f}" == "3.8"
    assert 10 * f.proton_range_cm < ANDERSON_PROTON_MM < ANDERSON_TRACK_MM


@pytest.mark.parametrize(("energy", "range_g"), [(0.282, 4.870e-4), (1.0, 2.867e-3), (2.1, 9.535e-3), (47.0, 2.262)])
def test_protons_get_as_far_in_air_as_nist_has_it_to_7_per_cent(energy, range_g):
    ours = engine.slowed(938.272, energy, "air", math.inf)[1] * 1.205e-3
    assert ours == pytest.approx(range_g, rel=0.07)


def test_a_proton_of_47_mev_gets_as_far_in_lead_as_nist_has_it_to_3_per_cent():
    ours = engine.slowed(938.272, 47.0, "lead", math.inf)[1] * 11.35
    assert f"{100 * abs(ours / 4.551 - 1):.0f}" == "3"


def test_the_least_loss_of_both_materials_is_the_particle_data_group_s():
    mass = engine.MASS_MEV["muon"]
    for medium, least, off in (("air", 1.815 * 1.205e-3, 0.002), ("lead", 12.74, 0.013)):
        lowest = min(engine.bethe(mass, mass * (math.hypot(1, bg) - 1), medium) for bg in (2.5, 3.0, 3.5, 4.0))
        assert lowest == pytest.approx(least, rel=off)
    assert f"{1000 * engine.AIR_LEAST:.1f}" == "2.2"


def test_plus_bends_to_its_own_left_and_minus_to_its_right():
    # v × B with the field into the picture, B = (0, 0, −1): upwards (0, 1) gives (−1, 0).
    for charge, below in itertools.product((1, -1), (True, False)):
        up = 1 if below else -1
        assert figures(engine.Setup(charge=charge, from_below=below)).side == -charge * up
        track = figures(engine.Setup(charge=charge, from_below=below, plate_mm=0.0))
        assert track.before_cm[0][1] * up < 0 < track.after_cm[-1][1] * up
        assert track.before_cm[0][0] * track.side > 0 and track.after_cm[-1][0] * track.side > 0


def test_without_lead_a_positron_from_below_and_an_electron_from_above_leave_the_same_track():
    one, two = _with(plate_mm=0.0), _with(plate_mm=0.0, charge=-1, from_below=False)
    assert one.verdict == two.verdict == "twin"
    ours, theirs = one.before_cm + one.after_cm[1:], (two.before_cm + two.after_cm[1:])[::-1]
    assert len(ours) == len(theirs)
    # To a tenth of a millimetre: the little the gas takes is all that tells them apart.
    assert all(math.dist(a[:2], b[:2]) < 0.01 for a, b in zip(ours, theirs, strict=True))
    # With the lead they do not.
    assert _with().after_cm[-1][1] > 0 > _with(charge=-1, from_below=False).after_cm[-1][1]


def test_every_status_line_has_its_case():
    assert _with().verdict == "reads"
    assert _with(particle="muon", momentum_mev=150.0).verdict == "barely"
    assert _with(particle="proton", plate_mm=0.0).verdict == "slows"
    assert _with(particle="proton").verdict == "stopped"


def test_the_status_lines_hold_at_all_the_sliders_settings():
    momenta, plates = (35.0, 36.0, 50.0, 63.0, 100.0, 200.0, 350.0, 500.0), (0.0, 1.0, 2.0, 6.0, 9.0, 10.0, 15.0, 20.0)
    for particle, p, field, plate in itertools.product(engine.MASS_MEV, momenta, engine.FIELD_T, plates):
        f = _with(particle=particle, momentum_mev=p, field_t=field, plate_mm=plate)
        # The track always comes in through a wall, and stays in the chamber.
        x, y, _ = f.before_cm[0]
        assert max(abs(x), abs(y)) == pytest.approx(engine.HALF_CM, rel=1e-12)
        assert all(max(abs(a), abs(b)) <= engine.HALF_CM + 1e-9 for a, b, _ in f.before_cm + f.after_cm)
        if f.verdict in ("reads", "barely"):
            assert f.after is not None and plate > 0
            before, after = f.before.radius_cm, f.after.radius_cm
            # Written as the page writes them, the two never read alike, and none reads naught.
            shown = [f"{r:.2f}" if r < 1 else f"{r:.1f}" for r in (before, after)]
            assert shown[0] != shown[1] and float(shown[1]) > 0
            assert (after < before / 1.1) == (f.verdict == "reads") or after == pytest.approx(before / 1.1)
            assert f.verdict == "reads" or after > 0.9 * before
        assert (f.verdict == "stopped") == (f.after is None)
        assert f.verdict != "twin" or plate == 0


def test_the_steps_are_fine_enough():
    """A proton that slows in the gas, against steps five times as fine."""
    coarse = _with(particle="proton", plate_mm=0.0).after_cm[-1]
    x = y = angle = 0.0
    energy = engine.kinetic(938.27208943, 63.0)
    while energy > 1e-3:
        step = min(0.02, 0.004 * energy / engine.bethe(938.27208943, energy, "air"))
        half = energy - engine.bethe(938.27208943, energy, "air") * step / 2
        turn = step / (100 * math.sqrt(half * (half + 2 * 938.27208943)) / (engine.BEND * 1.5))
        x += step * math.sin(angle + turn / 2)
        y += step * math.cos(angle + turn / 2)
        angle, energy = angle + turn, energy - engine.bethe(938.27208943, half, "air") * step
    assert math.dist((-x, y), coarse[:2]) < 0.02


@pytest.mark.parametrize(
    "change",
    [
        {"particle": "pion"},
        {"charge": 0},
        {"momentum_mev": 34.9},
        {"momentum_mev": math.nan},
        {"field_t": 2.5},
        {"plate_mm": -1.0},
        {"plate_mm": 20.1},
    ],
)
def test_what_is_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError):
        engine.Setup(**change)


def test_the_checks_hold_and_give_the_figures_their_words_name():
    rows = {r.key: r for r in results("curvedtrack")}
    said = {
        "bend": ("14.0", "14.01"),
        "reach": ("7.9", "7.60"),
        "same_bend": ("0.40", "0.38"),
        "lead": ("35", "34.6"),
        "least": ("2.55", "2.58"),
        "radiated": ("16.4", "16.4"),
    }
    assert set(rows) == set(said)
    for key, words in said.items():
        for value, word in zip((rows[key].expected, rows[key].measured), words, strict=True):
            digits = len(word.partition(".")[2])
            assert f"{value:.{digits}f}" == word, key
    momentum = {key: row.setting["momentum_mev"] for key, row in rows.items()}
    assert [f"{momentum[k]:.{d}f}" for k, d in (("reach", 1), ("lead", 0), ("least", 0))] == ["62.8", "310", "328"]
    assert f"{rows['lead'].setting['plate_mm']:.2f}" == "2.02"
    assert f"{100 * (1 - rows['reach'].measured / rows['reach'].expected):.0f}" == "4"
