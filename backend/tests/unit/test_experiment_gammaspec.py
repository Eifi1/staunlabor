"""The gamma spectrum against measurements, and every figure the page `gammaspec` states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gamma_spectrum as engine
from staunlabor.domain.experiments import gammaspec_figures

pytestmark = pytest.mark.unit

PAGE = engine.Look()
GRANITE = engine.Look("granite")
#: R. L. Heath's peak-to-total ratios for a crystal of 3 by 3 inches, the source 10 cm away: MeV and share.
HEATH = ((0.323, 0.820), (0.478, 0.668), (0.6616, 0.536), (0.835, 0.474), (1.114, 0.395), (1.78, 0.290))
#: The mushrooms' median activities per kilogram fresh, and the granite's per kilogram, as their papers have them.
BOLETE_BQ = {"K-40": 91.7, "Cs-137": 61.9}
#: Bismuth-214's line of 1.530 in a hundred at 665.453 keV (LNHB), which the page leaves out.
LEFT_OUT_KEV = 665.453
#: Lines of the granite's chains the page names as left out (LNHB): keV and how many in 100 decays.
GRANITE_LACKS = {"Ra-224": (240.986, 4.12), "Pb-210": (46.539, 4.252), "U-235": (185.720, 57.0)}
#: The germanium detector's blur at 1.33 MeV as the mushrooms' article gives it twice, keV.
GERMANIUM_KEV = (1.72, 2.0)


def germanium(look: engine.Look) -> engine.Look:
    return replace(look, crystal="germanium", blur_pct=engine.CRYSTALS["germanium"].blur_pct)


def test_the_bolete_has_two_lines_and_each_names_one_nucleus():
    assert [(line.nucleus, f"{line.kev:.1f}") for line in engine.lines("bolete")] == [
        ("K-40", "1460.8"),
        ("Cs-137", "661.7"),
    ]
    assert engine.SAMPLES["bolete"] == BOLETE_BQ
    for mark, name in ((661.7, "Cs-137"), (1460.8, "K-40")):
        shown = gammaspec_figures(replace(PAGE, mark_kev=mark))
        assert shown.fitting == shown.present == (name,)


def test_the_granite_has_31_lines_of_eight_nuclei():
    lines = engine.lines("granite")
    assert len(lines) == 31 and len({line.nucleus for line in lines}) == 8


def test_the_granite_lacks_the_lines_the_page_names_and_uranium_would_share_radium_s_peak():
    assert not set(GRANITE_LACKS) & set(engine.NUCLEI)
    assert [f"{GRANITE_LACKS[name][0]:.1f}" for name in GRANITE_LACKS] == ["241.0", "46.5", "185.7"]
    assert [round(GRANITE_LACKS[name][1]) for name in ("Ra-224", "Pb-210")] == [4, 4]
    ((radium, _),) = engine.NUCLEI["Ra-226"]
    assert f"{radium:.1f}" == "186.2"
    # Closer than even germanium's blur there.
    assert radium - GRANITE_LACKS["U-235"][0] < engine.width_kev(radium, engine.CRYSTALS["germanium"].blur_pct)


def test_the_two_lines_at_596_kev_melt_in_iodide_and_part_in_germanium():
    blurred = gammaspec_figures(replace(GRANITE, mark_kev=596.0))
    assert blurred.present == ("Tl-208", "Bi-214")
    # 583.2 and 609.3 keV: 26 keV apart, less than the 47 keV of blur.
    assert f"{609.312 - 583.187:.0f} {blurred.width_kev:.0f}" == "26 47"
    sharp = germanium(replace(GRANITE, mark_kev=596.0))
    assert gammaspec_figures(sharp).fitting == ()
    assert f"{gammaspec_figures(sharp).width_kev:.1f}" == "1.3"
    for mark, name in ((583.2, "Tl-208"), (609.3, "Bi-214")):
        assert gammaspec_figures(replace(sharp, mark_kev=mark)).fitting == (name,)


def test_the_valley_between_the_two_lines_is_there_in_germanium_alone():
    def counted(look: engine.Look, kev: float) -> int:
        return engine.spectrum(look, kev - 6, 12, 1)[0]

    assert counted(GRANITE, 596) > 0.8 * counted(GRANITE, 609.3)
    sharp = germanium(GRANITE)
    assert counted(sharp, 596) < 0.2 * counted(sharp, 609.3)


def test_the_blur_is_the_one_asked_for_at_caesium_and_grows_as_the_root():
    assert engine.width_kev(engine.REFERENCE_KEV, 7.5) == pytest.approx(0.075 * engine.REFERENCE_KEV)
    assert f"{engine.width_kev(661.7, 7.5):.0f}" == "50" and f"{engine.width_kev(661.7, 0.21):.1f}" == "1.4"
    assert engine.width_kev(4 * 300, 7.5) == pytest.approx(2 * engine.width_kev(300, 7.5))
    # Drawn: 76 % of a bell curve lies within its full width at half height.
    smoke = engine.Look("smoke", mark_kev=59.5)
    width = gammaspec_figures(smoke).width_kev
    inside = engine.spectrum(smoke, 59.54 - width / 2, width, 1)[0]
    assert inside / smoke.counts == pytest.approx(math.erf(math.sqrt(math.log(2))), abs=0.015)


def test_whole_pulses_lie_a_little_above_heath_s_measurements_at_every_energy():
    crystal = engine.CRYSTALS["nai"]
    for mev, measured in HEATH:
        draw = engine._mulberry(7)
        kept = [k for k in (engine._kept(draw, crystal, 1000 * mev) for _ in range(12_000)) if k > 0]
        whole = sum(1 for k in kept if 1000 * mev - k < 1e-6) / len(kept)
        assert -0.01 < whole - measured < 0.055, mev


def test_no_single_bounce_passes_the_edge_and_the_gap_behind_it_is_nearly_empty():
    shown = gammaspec_figures(engine.Look("banana", mark_kev=1460.8))
    assert f"{shown.line_kev:.1f} {shown.edge_kev:.0f}" == "1460.8 1243"
    assert f"{engine.edge_kev(661.6553):.0f} {661.6553 - engine.edge_kev(661.6553):.0f}" == "477 184"
    kept = [p.kept_kev for p in engine.pulses("banana", "nai").pulses]
    below = sum(1 for k in kept if 1143 < k <= shown.edge_kev)
    gap = sum(1 for k in kept if shown.edge_kev < k <= shown.edge_kev + 100)
    assert gap < below / 2


def test_the_page_s_shares():
    caesium = gammaspec_figures(PAGE)
    assert f"{100 * caesium.whole_share:.0f} {100 * caesium.caught_share:.0f}" == "58 59"
    cobalt = gammaspec_figures(engine.Look("cobalt", mark_kev=1332.5))
    assert f"{100 * cobalt.whole_share:.0f}" == "39"
    smoke = gammaspec_figures(engine.Look("smoke", mark_kev=59.5))
    assert f"{100 * smoke.whole_share:.0f}" == "100"


def test_a_banana_takes_eleven_days_for_what_a_smoke_detector_gives_in_46_seconds():
    banana = gammaspec_figures(engine.Look("banana", mark_kev=1460.8))
    assert f"{banana.time_s / 86400:.0f}" == "11"
    assert f"{engine.lines('banana')[0].per_s:.1f}" == "1.3"
    assert f"{gammaspec_figures(engine.Look('smoke')).time_s:.0f}" == "46"
    assert f"{gammaspec_figures(GRANITE).time_s / 60:.0f}" == "22"
    assert gammaspec_figures(replace(PAGE, counts=0)).time_s == 0
    # The face, 7.6 cm across, takes 3 of 100 quanta from 10 cm away.
    assert f"{100 * (1 - 10 / math.hypot(10, engine.RADIUS_CM)) / 2:.1f}" == "3.3"


def test_a_mark_where_the_sample_has_no_line_finds_the_table_s_alone():
    shown = gammaspec_figures(engine.Look("banana", mark_kev=661.7))
    assert shown.fitting == ("Cs-137",) and shown.present == () and shown.line_kev is None and shown.whole_share is None
    assert gammaspec_figures(replace(PAGE, mark_kev=1900.0)).fitting == ()


def test_the_line_left_out_would_blur_into_caesium_s_in_iodide_and_not_in_germanium():
    off = LEFT_OUT_KEV - engine.REFERENCE_KEV
    assert f"{off:.1f}" == "3.8"
    assert off < engine.width_kev(661.7, 7.5) / 2 and off > engine.width_kev(661.7, 0.21)


def test_a_pair_leaves_511_kev_less_or_1022_when_its_quanta_escape():
    thallium = [
        p.kept_kev
        for p in engine.pulses("granite", "germanium").pulses
        if engine.lines("granite")[p.line].kev == 2614.511
    ]
    for lost in (engine.ELECTRON_KEV, 2 * engine.ELECTRON_KEV):
        assert sum(1 for k in thallium if abs(2614.511 - lost - k) < 1e-6) > 10


def test_no_pulse_keeps_more_than_its_quantum_had_and_the_same_come_every_time():
    run = engine.pulses("granite", "nai")
    sent = engine.lines("granite")
    assert len(run.pulses) == engine.MOST_COUNTS < run.quanta
    assert all(0 < p.kept_kev <= sent[p.line].kev + 1e-6 for p in run.pulses)
    engine.pulses.cache_clear()
    assert engine.pulses("granite", "nai") == run


def test_a_spectrum_holds_the_counts_asked_for():
    look = replace(PAGE, counts=500)
    assert sum(engine.spectrum(look, -500, 4000, 1)) == 500
    assert sum(engine.spectrum(look, 0, 10, 200)) <= 500
    assert engine.spectrum(replace(look, counts=0), 0, 10, 5) == [0] * 5


@pytest.mark.parametrize(
    "change",
    [
        {"sample": "bone"},
        {"crystal": "glass"},
        {"blur_pct": 0.05},
        {"blur_pct": 16},
        {"mark_kev": 10},
        {"mark_kev": math.nan},
        {"counts": -1},
        {"counts": 20_001},
        {"counts": 2.5},
    ],
)
def test_it_refuses_what_the_page_cannot_set(change):
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("gammaspec")}
    assert list(by_key) == ["potassium", "caesium_whole", "cobalt_whole", "germanium", "edge", "caught"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['caesium_whole'].measured:.1f} {by_key['cobalt_whole'].measured:.1f}" == "57.7 39.2"
    assert f"{by_key['germanium'].measured:.2f} {by_key['edge'].expected:.1f}" == "1.97 1243.4"
    assert by_key["germanium"].tolerance == 0.15 and by_key["germanium"].expected == GERMANIUM_KEV[1]
    assert all(abs(by_key["germanium"].measured / kev - 1) < 0.15 for kev in GERMANIUM_KEV)
    assert f"{by_key['caught'].expected:.1f} {by_key['caught'].measured:.1f}" == "49.2 48.6"
    assert [k for k, r in by_key.items() if r.derived] == ["edge", "caught"]
