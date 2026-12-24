"""Two points, one touch, checked: how densely the fibres for fine detail stand at the
fingertip, against Corniani and Saal's words; how far apart they end in the palm, against
Tong, Mao and Goldreich; the rule's gap at the fingertip, against what Mancini's sixteen
needed; the rule's chance on the forearm, against every place of the fibres tried in turn
(derived); the palms' share of all touch fibres, against Corniani and Saal's words; and how
many times as many fibres the palms have as other skin, against their table's densities
(derived).

The task's row was written from memory: two millimetres at the fingertip and four
centimetres on the back. English Wikipedia's "Two-point discrimination" has 2 to 8 mm and
30 to 40 mm; Mancini and others measured 2.5 and 24.5 mm. Their paper gives the means as
bars only: the page's values were read off the figure's pixels. E. H. Weber's *De Tactu*
(1834) and S. Weinstein's tables (1968) were not read; Weinstein's value for the back was
read off Corniani and Saal's Figure 2B.

There is no time loop: the page draws the browser port (``simulate/twopoint.ts``), held to
this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import touch_two_point as engine

_CORNIANI = (
    "G. Corniani, H. P. Saal, “Tactile innervation densities across the whole body”, J. Neurophysiol. 124 (2020)"
)
_URL_CORNIANI = "https://doi.org/10.1152/jn.00313.2020"
_TONG = "J. Tong, O. Mao, D. Goldreich, “Two-point orientation discrimination versus the traditional two-point test”"
_URL_TONG = "https://doi.org/10.3389/fnhum.2013.00579"
_MANCINI = "F. Mancini et al., “Whole-body mapping of spatial acuity for pain and touch”, Ann. Neurol. 75 (2014)"
_URL_MANCINI = "https://doi.org/10.1002/ana.24179"

_DENSE = Source(
    cite=f"{_CORNIANI}, §Glabrous Skin of the Hand",
    url=_URL_CORNIANI,
    quote="SAI fibers are densely concentrated in the fingertips at around 70 units/cm2 at its distal end, and less so "
    "in the more proximal area of the hand with 46 units/cm2 in the middle phalanx and 10 units/cm2 in the palm",
)
_SPACING = Source(
    cite=f"{_TONG}, Front. Hum. Neurosci. 7 (2013) 579, Figure 7",
    url=_URL_TONG,
    quote="estimated SA-1 receptive field spacing (Johansson and Vallbo, 1979; Olausson et al., 2000): fingertip "
    "(1.20 mm), finger base (1.77 mm), palm (3.53 mm), forearm (5.00 mm).",
)
_TEXTBOOK = Source(
    cite=f"{_TONG}, Front. Hum. Neurosci. 7 (2013) 579, Introduction",
    url=_URL_TONG,
    quote="It has been assumed that two points are distinguishable from one only when the two points are sufficiently "
    "separated to evoke spatially distinct foci of neural activity",
)
_BARS = Source(
    cite=f"{_MANCINI}, Figure 2, “Touch”, simultaneous stimuli (the bar's height read off its pixels)",
    url=_URL_MANCINI,
    quote="Mean 2-point discrimination (2PD) thresholds for pain and touch across the body surface. Thresholds were "
    "measured in 2 separate groups of participants, using either simultaneous stimuli (top panel, n = 16) or "
    "successive stimuli (bottom panel, n = 10).",
)
_LIMITS = Source(
    cite=f"{_MANCINI}, §Subjects and Methods",
    url=_URL_MANCINI,
    quote="The distance between the 2 stimuli was initially adjusted in steps of 3cm, and then progressively reduced "
    "until the minimal distance at which the stimuli were correctly discriminated on 3 consecutive stimulations was "
    "reached. This distance was defined as the spatial discrimination threshold.",
)
_PALMS = Source(
    cite=f"{_CORNIANI}, Abstract",
    url=_URL_CORNIANI,
    quote="Fifteen percent of fibers innervate the palmar skin of both hands and 19% the region surrounding the face and "
    "lips.",
)
_TABLE = Source(
    cite=f"{_CORNIANI}, Table 1",
    url=_URL_CORNIANI,
    quote="[No. of Afferents; Innervation Density, units/cm2; Skin Area, cm2] Hand 16,500; 90; 184 … Total 230,000; "
    "15; 15,000 … Entries for the hand and foot sole refer to a single body part, while all other estimates are "
    "bilateral.",
)

#: How many places of the fibres under the forearm's points are tried.
_TRIED = 20_000


def _share_with_a_calm_fibre(gap: float, spacing: float) -> float:
    """Every place of the row of fibres tried in turn: the two nearest fibres sought by
    distance, and the touch counted when another stands between them."""
    counted = 0
    for i in range(_TRIED):
        fibres = [(k + (i + 0.5) / _TRIED) * spacing for k in range(-4, 4)]
        left = min(fibres, key=lambda x: abs(x + gap / 2))
        right = min(fibres, key=lambda x: abs(x - gap / 2))
        counted += any(left < x < right for x in fibres)
    return counted / _TRIED


def _setting(place: str = "fingertip", gap_mm: float = 3.0) -> dict[str, float | str]:
    return {"place": place, "gap_mm": gap_mm}


CASES: tuple[Case, ...] = (
    Case(
        key="tip_density",
        unit="1/cm²",
        expected=lambda: 70.0,
        measured=lambda: engine.figures(engine.Touch()).per_cm2,
        # The source says "around 70"; the page's 1.2 mm, read off a figure, make 69.4.
        tolerance=0.02,
        sources=(_DENSE,),
        setting=_setting(),
    ),
    Case(
        key="palm_spacing",
        unit="mm",
        expected=lambda: 3.53,
        measured=lambda: engine.figures(engine.Touch("palm")).spacing_mm,
        # 3.55 mm read off a figure to a twentieth of a millimetre.
        tolerance=0.01,
        sources=(_SPACING,),
        setting=_setting("palm"),
    ),
    Case(
        key="tip_gap",
        unit="mm",
        expected=lambda: 2.5,
        measured=lambda: engine.figures(engine.Touch(gap_mm=2.4)).sure_mm,
        # The rule's 2.4 mm against a bar read to half a millimetre.
        tolerance=0.05,
        sources=(_BARS, _LIMITS),
        setting=_setting(gap_mm=2.4),
    ),
    Case(
        key="forearm_chance",
        unit="%",
        # 10 mm over 6.35 mm, less one: 57.5 of 100 places have a calm fibre between.
        expected=lambda: 100 * _share_with_a_calm_fibre(10.0, 6.35),
        measured=lambda: 100 * engine.figures(engine.Touch("forearm", 10.0)).chance,
        # Counting 20,000 places resolves one in 20,000, not 1e-6.
        tolerance=1e-4,
        sources=(_TEXTBOOK,),
        derived=True,
        setting=_setting("forearm", 10.0),
    ),
    Case(
        key="palms",
        unit="%",
        expected=lambda: 15.0,
        measured=lambda: 100 * engine.body()["hands"].fibres,
        # The table's own rows make 14.4 %; the source rounds to 15.
        tolerance=0.05,
        sources=(_PALMS,),
        setting=_setting("palm", 7.5),
    ),
    Case(
        key="six_times",
        unit="",
        # 90 fibres on a square centimetre of palm against 15 on the average skin.
        expected=lambda: 90 / 15,
        measured=lambda: engine.body()["hands"].times,
        # The source's 90 and 15 are rounded; the page divides the fibres and areas themselves.
        tolerance=0.03,
        sources=(_TABLE,),
        derived=True,
        setting=_setting("palm", 7.5),
    ),
)
