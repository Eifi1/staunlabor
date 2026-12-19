"""The rope round the bollard, checked: Euler's own table, four and a half
turns at his usual λ = 1/3 (a twelfth of a livre holds 1000 livres); his half
turn's upper limit, 2.84965 times the weight to raise it; German Wikipedia's
steel wire on a steel bollard, three turns leave 5.9 %; Samson's mooring line
on the eighth wrap, 100 tons down to 0.7; English Wikipedia's factor of
153,552,935 for five turns at 0.6, a child holding two supercarriers; and the
pull that stops a running rope against the one that holds it (derived, from
Kane's measured coefficients).

The task's references were written from memory. Euler's paper was read from
the scan of the Mémoires at the Internet Archive (pp. 265–278, read 16 March
1758, the volume for 1762 printed 1769); Jung, Pan and Kang's capstan with a
stiff rope (2008) was not read: its journal is *Mechanism and Machine Theory*
43, 661, not the *Proceedings of the Royal Society* the task named.

There is no time loop: the page draws the browser port (``simulate/capstan.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import capstan as engine

_URL_EN = "https://en.wikipedia.org/wiki/Capstan_equation"
_URL_EULER = "https://archive.org/details/euler-e382"
_CITE_EULER = (
    "L. Euler, “Remarques sur l'effet du frottement dans l'équilibre”, Mémoires de l'académie des sciences de "
    "Berlin 18 (1762, printed 1769), 265–278 (E382; the scan at the Internet Archive, ſ read as s)"
)

_CAPSTAN = Source(
    cite="Wikipedia, “Capstan equation”, §Physics",
    url=_URL_EN,
    quote="The capstan equation describes the magnitude of the loading force causing slip, as a function of the "
    "holding force: T_load = T_hold e^(μφ), where … μ is the static or dynamic coefficient of friction between the "
    "rope and capstan materials, φ is the total angle swept by all turns of the rope, measured in radians (i.e., "
    "with one full turn the angle φ = 2π).",
)
_RANGE = Source(
    cite="Wikipedia, “Capstan equation”, §Physics",
    url=_URL_EN,
    quote="In a generalized form, the cable does not slip on the cylinder if the ratio of the two tensions lies "
    "within this range: e^(−μφ) ≤ T2/T1 ≤ e^(μφ). When the tension ratio lies outside this range, the cumulative "
    "friction force is overcome, and the cable will accelerate and slip relative to the cylinder.",
)
_NIMITZ = Source(
    cite="Wikipedia, “Capstan equation”, §Applications",
    url=_URL_EN,
    quote="For instance, the factor of 153,552,935 above (from 5 turns around a capstan with a coefficient of "
    "friction of 0.6) means, in theory, that a small child would be capable of holding (but not moving) the weight "
    "of two USS Nimitz supercarriers (97,000 tons each, but for the child it would be only a little more than "
    "1 kg).",
)
_EULER_9 = Source(
    cite=f"{_CITE_EULER}, §9, p. 269",
    url=_URL_EULER,
    quote="Par conséquent, si nous nommons l'amplitude de la corde entiere ALMNB = γ, la tension à l'autre bout B "
    "sera = P e^(−λγ), & une telle force appliquée en D sera suffisante pour maintenir le poids P en équilibre; en "
    "sorte que, si cette force étoit moindre, le corps P descendroit actuellement. Cependant une force plus grande "
    "appliquée en D ne sera que maintenir le poids P en repos, jusqu'à ce qu'elle surpasse la quantité P e^(λγ), "
    "où elle fera monter le poids P",
)
_EULER_10 = Source(
    cite=f"{_CITE_EULER}, §10, p. 270",
    url=_URL_EULER,
    quote="Si nous supposons λ = 1/3, à cause de π = 3,14159, ces deux limites seront pour le poids Q: la moindre "
    "= 0,35092 P, la plus grande = 2,84965 P.",
)
_EULER_13 = Source(
    cite=f"{_CITE_EULER}, §13, p. 271",
    url=_URL_EULER,
    quote="Supposons, comme il arrive ordinairement, λ = 1/3, & nous aurons pour chaque nombre de tours & "
    "demi-tours comme la table suivante fait voir. … 4½ tours 0,000081 P … La figure représente le cas de quatre "
    "tours & demi; donc, si le poids P étoit de 1000 livres, pour empêcher sa descente, il suffiroit d'employer en "
    "Q un poids de 81/1000, ou d'une douzieme partie d'une livre",
)
_EULER_12 = Source(
    cite=f"{_CITE_EULER}, §12, pp. 270–271",
    url=_URL_EULER,
    quote="ou deux tours & demi, ce qui donne γ = 5π; ou trois tours & demi, ce qui donne γ = 7π, & ainsi de suite. "
    "Dans ces cas, le plus petit poids Q capable d'arrêter le poids P, sera pour le premier Q = e^(−λπ) P; pour le "
    "second Q = e^(−3λπ) P",
)
_BOLLARD = Source(
    cite="Wikipedia (de), “Euler-Eytelwein-Formel”, §Auswirkung",
    url="https://de.wikipedia.org/wiki/Euler-Eytelwein-Formel",
    quote="So benötigt ein Stahlseil, welches über einen Schiffspoller ebenfalls aus Stahl gelegt wird (μ_H ≈ 0,15), "
    "zum Halten bestenfalls nur noch: … bei drei vollständigen Umschlingungen bzw. zwei Rundtörns (α = 6π = "
    "1080°): F_h ≈ 5,9 % der Kraft F_z, den Rest besorgt jeweils die Haftreibung.",
)
_SAMSON = Source(
    cite="Samson Rope Technologies, Technical Bulletin “Coefficient of Friction (CoF)” (revised Jan. 2019), "
    "Figures 3 and 4",
    url="https://www.samsonrope.com/docs/default-source/technical-bulletins/tb_coeffecient_of_friction.pdf",
    quote="FIGURE 3 Samson product CoF values relative to one other based on contact with a steel drum with a "
    "surface roughness of approximately 100 to 300 RMS. … AmSteel-® Blue μ = 0.10 T1 = 100 tons … T2= 0.7 tons … "
    "FIGURE 4 Rope with higher CoF will see greater load reduction over identical wrap counts. On the 8th wrap, "
    "Quantum-X (bottom left) reduces incoming load T1 by 15x more than Saturn-12 (top left).",
)
_KANE = Source(
    cite="B. C. Kane, “Friction Coefficients for Arborist Ropes Passing Through Cambium Saver Rings”, "
    "Arboriculture & Urban Forestry 33 (1), 31–42 (2007), Results and Table 2",
    url="https://doi.org/10.48044/jauf.2007.004",
    quote="For all ropes, the mean kinetic friction coefficient value was 93% of the mean value for static friction "
    "coefficient, which is similar to the 90% value reported for wire ropes (Nabijou and Hobbs 1995). … "
    "Table 2. Mean static (μS) and kinetic (μK) friction coefficients … XTCS STEEL 0.25 (0.002) a 0.23 (0.002) a",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_TURN = 2 * 3.141592653589793
_G = 9.80665
_EULER_LAMBDA = 1 / 3
_WIRE_MU = 0.15
_HMPE_MU = 0.10
_CLIMB_STATIC, _CLIMB_SLIDING = 0.25, 0.23
#: Two supercarriers of 97,000 tonnes and Samson's 100 tons, as weights.
_NIMITZ_N = 2 * 97_000_000 * _G
_SAMSON_N = 100_000 * _G


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's boat and hand on a
    climbing rope round a 15 cm post, and what the case changes."""
    out: dict[str, float | str] = {
        "pair": "climbing",
        "turns": 1.0,
        "mu_static": _CLIMB_STATIC,
        "mu_kinetic": _CLIMB_SLIDING,
        "load_n": 20_000.0,
        "hand_n": 200.0,
        "radius_m": 0.15,
    }
    out.update(values)
    return out


def _pair(name: str) -> dict[str, float | str]:
    static, sliding = engine.PAIRS[name]
    return {"pair": name, "mu_static": static, "mu_kinetic": sliding}


_EULER_PAIR = _pair("euler")
_EULER_TABLE = {"turns": 4.5, "load_n": 1_000_000.0, "hand_n": 1_000_000.0 / 12}
_EULER_HALF = {"turns": 0.5, "load_n": 1000.0, "hand_n": 2850.0}
_WIRE = {**_pair("wire"), "turns": 3.0, "hand_n": 1200.0}
_HMPE = {**_pair("hmpe"), "turns": 8.0, "load_n": _SAMSON_N, "hand_n": 6500.0}
_SIX = {"pair": "custom", "mu_static": 0.6, "mu_kinetic": 0.6 * 0.93, "turns": 5.0, "load_n": _NIMITZ_N}
_CARRIERS = {**_SIX, "hand_n": 1.3 * _G}
_CATCH = {"turns": 3.0}


def _engine(values: dict[str, float | str]) -> engine.Bollard:
    """The engine's bollard for a case's setting (the pair's name is the page's)."""
    keys = ("turns", "mu_static", "mu_kinetic", "load_n", "hand_n", "radius_m")
    full = _setting(**values)
    return engine.Bollard(**{k: float(full[k]) for k in keys})


CASES: tuple[Case, ...] = (
    Case(
        key="euler_table",
        unit="N",
        # 1000 kN · e^(−9π/3) = 80.7 N: Euler's 0,000081 P, a twelfth of a livre for 1000 livres.
        expected=lambda: 1_000_000.0 * math.exp(-9 * _EULER_LAMBDA * 3.141592653589793),
        measured=lambda: engine.figures(_engine({**_EULER_PAIR, **_EULER_TABLE}), "rest").hold_n,
        # The source's formula by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_EULER_13, _EULER_12, _EULER_9),
        setting=_setting(**_EULER_PAIR, **_EULER_TABLE),
    ),
    Case(
        key="euler_half",
        unit="N",
        # 1000 N · e^(π/3) = 2849.65 N: Euler's "la plus grande = 2,84965 P" for half a turn.
        expected=lambda: 1000.0 * math.exp(_EULER_LAMBDA * 3.141592653589793),
        measured=lambda: engine.figures(_engine({**_EULER_PAIR, **_EULER_HALF}), "rest").haul_n,
        tolerance=1e-12,
        sources=(_EULER_10, _EULER_9),
        setting=_setting(**_EULER_PAIR, **_EULER_HALF),
    ),
    Case(
        key="bollard",
        unit="",
        # e^(−0.15 · 6π) = 0.0592: the source's "F_h ≈ 5,9 % der Kraft F_z".
        expected=lambda: math.exp(-_WIRE_MU * 3 * _TURN),
        measured=lambda: engine.figures(_engine(_WIRE), "rest").share,
        tolerance=1e-12,
        sources=(_BOLLARD, _CAPSTAN),
        setting=_setting(**_WIRE),
    ),
    Case(
        key="samson",
        unit="N",
        # 100 t · g · e^(−0.10 · 16π) = 6433 N, the weight of 0.656 t: the bulletin's "T2= 0.7 tons".
        expected=lambda: _SAMSON_N * math.exp(-_HMPE_MU * 8 * _TURN),
        measured=lambda: engine.figures(_engine(_HMPE), "rest").hold_n,
        tolerance=1e-12,
        sources=(_SAMSON, _CAPSTAN),
        setting=_setting(**_HMPE),
    ),
    Case(
        key="nimitz",
        unit="",
        # e^(0.6 · 10π) = 153,552,935: the factor the source names; 194,000 t through it is 1.26 kg.
        expected=lambda: math.exp(0.6 * 5 * _TURN),
        measured=lambda: engine.figures(_engine(_CARRIERS), "rest").factor,
        tolerance=1e-12,
        sources=(_NIMITZ, _CAPSTAN),
        setting=_setting(**_CARRIERS),
    ),
    Case(
        key="catch",
        unit="",
        # e^((0.25 − 0.23) · 6π) = 1.458: three turns that hold with 180 N need 262 N to stop the rope.
        expected=lambda: math.exp((_CLIMB_STATIC - _CLIMB_SLIDING) * 3 * _TURN),
        measured=lambda: (lambda f: f.catch_n / f.hold_n)(engine.figures(_engine(_CATCH), "rest")),
        # A quotient of two exponentials against one exponential: rounding only.
        tolerance=1e-12,
        sources=(_KANE, _CAPSTAN, _RANGE),
        derived=True,
        setting=_setting(**_CATCH),
    ),
)
