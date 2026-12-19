"""The pendulum pumped by its rope, checked: a quick pull at the bottom against
the angular momentum Butikov and Cornell's swing talk keep; one pull and one
let-out against Butikov's ``E₂ = E₁·((1 + m)/(1 − m))³``; the reversed rhythm
against his reversed phase and Sanmartín's inverted pumping; a swing pumped at
his threshold ``m = π/(6Q)`` against the amplitude it keeps; a pull 45° after
the bottom against McMillan et al.'s ``(T − T′)·ΔL``, nothing to first order
(derived); and the Botafumeiro's 20.6 m rope raised 2.9 m from about 13°, the
pulls to its 82° (derived from Butikov's factor and the Zaragoza account of
Sanmartín's numbers).

The task's references were written from memory. Wirkus, Rand and Ruina's "How
to Pump a Swing" (College Math. J. 29, 1998, 266–275) could not be read (the
publisher's page refused); its point, the swing's speed raised by the angular
momentum kept as the rider stands, is quoted from a Cornell talk that cites
it. Case and Swanson (Am. J. Phys. 58, 1990, 463) is about pumping a swing
seated, a driven oscillator; Case (1996) argues the standing swinger drives it
too: neither is the rope's pendulum, so neither is used. Landau and Lifshitz's
§27 was not read. Butikov's "Pendulum with a square-wave modulated length" was
read in full from his preprint, the Botafumeiro's figures from Sanmartín's
abstract, Wikipedia and a Zaragoza thesis that took them from Sanmartín.

What is measured is the engine as the page runs it: :func:`advance` stepped at
2 ms with the automatic hand, its runs' turning points and pulls, and the jump
:func:`pull_in` the page's own hand makes. The expected values are the sources'
formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pumped_pendulum as engine

_URL_BUTIKOV = "https://butikov.itmo.ru/Applets/PendulumSquareWave.pdf"
_CITE_BUTIKOV = (
    "E. I. Butikov, “Pendulum with a square-wave modulated length”, Int. J. Non-Linear Mech. 55 (2013) 25–34, "
    "doi:10.1016/j.ijnonlinmec.2013.04.011, the author's preprint"
)
_URL_SANMARTIN = "https://doi.org/10.1119/1.13798"
_CITE_SANMARTIN = (
    "J. R. Sanmartín, “O Botafumeiro: Parametric pumping in the Middle Ages”, Am. J. Phys. 52 (1984) 937–945, abstract"
)

_MOMENTUM = Source(
    cite=f"{_CITE_BUTIKOV}, §3",
    url=_URL_BUTIKOV,
    quote="During abrupt radial displacements of the bob along the pendulum rod, the angular momentum L = J φ̇ = "
    "M l² φ̇ is conserved (M is mass of the bob, J = M l² is the moment of inertia about the pivot). Therefore the "
    "angular velocity changes at this moment from φ̇1 to (1 + ml)²/(1 − ml)² φ̇1.",
)
_TALK = Source(
    cite="Cornell University, Department of Mathematics, slides “swing2017” (11 March 2017), after S. Wirkus, "
    "R. Rand, A. Ruina, The College Mathematics Journal 29 (1998) 266–275",
    url="https://pi.math.cornell.edu/files/Community/5080/2017mar11/swing2017.pdf",
    quote="Physics of why it works: Conservation of angular momentum. Angular momentum = L^2 x’. (L^2 before squat) "
    "(x’ before squat) = (L^2 after squat) (x’ after squat). x’ after = (L^2 before/L^2 after) x’ before",
)
_CUBED = Source(
    cite=f"{_CITE_BUTIKOV}, §3, eqs. (2)–(4)",
    url=_URL_BUTIKOV,
    quote="Let the changes in the length l of the pendulum occur between l1 = l0 (1 + ml) and l2 = l0 (1 − ml), where "
    "ml is the dimensionless depth of modulation … ½ v1² ((1 + ml)/(1 − ml))² = g l0 (1 − ml)(1 − cos φm). (2) … "
    "½ v2² = g l0 (1 + ml)(1 − cos φm). (3) From Eqs.(2)–(3) we find: v2² = v1² ((1 + ml)/(1 − ml))³, E2 = E1 "
    "((1 + ml)/(1 − ml))³ (4)",
)
_FEEDBACK = Source(
    cite=f"{_CITE_BUTIKOV}, §4",
    url=_URL_BUTIKOV,
    quote="We can include this feedback loop in our model by requiring that instantaneous upward shifts of the bob of "
    "the pendulum occur exactly at the time moments, at which the pendulum crosses the equilibrium position, and that "
    "backward shifts of the bob to the end of the rod occur exactly at extreme positions of the pendulum. Such "
    "manipulations provide the optimal active control for the most effective and rapid pumping.",
)
_REVERSED = Source(
    cite=f"{_CITE_BUTIKOV}, §4",
    url=_URL_BUTIKOV,
    quote="The strategy of optimal active control for the most rapid damping of existing oscillations on the basis of "
    "feedback consists in reversing the phase of modulation. Namely, the length of the pendulum must be increased at "
    "moments of crossing the equilibrium position, and the length must be reduced at extreme positions.",
)
_INVERTED = Source(
    cite=_CITE_SANMARTIN,
    url=_URL_SANMARTIN,
    quote="If the pumping cycle is inverted once the maximum amplitude has been attained, the Censer could be swiftly "
    "brought to rest, avoiding the usual violent stop.",
)
_THRESHOLD = Source(
    cite=f"{_CITE_BUTIKOV}, §3, eq. (8)",
    url=_URL_BUTIKOV,
    quote="Comparing equations (6) and (7), we obtain the following estimate for the threshold (minimal) value "
    "(ml)min of the depth of modulation corresponding to the excitation of the principal parametric resonance: "
    "(ml)min = (1/3) γT = (1/6) γT0 = π/(6Q). (8) Here we introduced the dimensionless quality factor Q = ω0/(2γ) to "
    "characterize the strength of viscous friction in the system.",
)
_REGENERATION = Source(
    cite=f"{_CITE_BUTIKOV}, §3",
    url=_URL_BUTIKOV,
    quote="This mode of steady oscillations (which have a constant amplitude in spite of the dissipation of energy) is "
    "called parametric regeneration.",
)
_ZARAGOZA = Source(
    cite="E. Fernández González, “Diseño y presentación de material divulgativo matemático”, Trabajo fin de grado, "
    "Universidad de Zaragoza (2015), §2.5.1, after J. R. Sanmartín, Investigación y Ciencia 161 (1990) 127–137",
    url="https://zaguan.unizar.es/record/31708/files/TAZ-TFG-2015-1939.pdf",
    quote="Tras el empujón inicial la amplitud de las oscilaciones es de unos 13º aproximadamente. La longitud máxima "
    "de la cuerda son 20,6 m y cada vez que pasa por la vertical, los tiraboleiros lo alzan unos 2,9 metros, "
    "soltando la misma longitud de cuerda cuando llega al punto más alto de cada oscilación.",
)
_OBSERVED = Source(
    cite=_CITE_SANMARTIN,
    url=_URL_SANMARTIN,
    quote="Maximum angular amplitude attainable, and number of cycles and time needed to attain it, are calculated; "
    "the results agree with observed values (∼82°, ∼17 cycles, ∼80 seconds) to the few percent accuracy of both the "
    "analysis and the observations and parameter measurements.",
)
_RADIAL = Source(
    cite="M. McMillan, D. Blasing, H. M. Whitney, “Radial forcing and Edgar Allan Poe’s lengthening pendulum”, "
    "Am. J. Phys. 81 (2013) 682, arXiv:1309.2907, §IV",
    url="https://arxiv.org/abs/1309.2907",
    quote="The work required to make this change is Ft · ∆ℓ, and is added to the scythe’s energy. Furthermore, let the "
    "scythe down by the same small ∆ℓ at a later time t′. This time the scythe does work Ft′ · ∆ℓ on the driving "
    "mechanism. The net change in the scythe’s energy after both impulses is (Ft − Ft′) · ∆ℓ. … The radial force for "
    "the swinging pendulum is highest at the bottom and lowest at the peaks of the swing.",
)
_DE_WIKI = Source(
    cite="Wikipedia (de), “Botafumeiro”, §Gebrauch",
    url="https://de.wikipedia.org/wiki/Botafumeiro",
    quote="Um dem Weihrauchfass nach und nach die notwendige Energie zu geben, verkürzen die Männer das Seil durch "
    "Ziehen beim Durchgang durch den Tiefpunkt etwas nach oben, und lassen es bei der maximalen Auslenkung an den "
    "Wendepunkten wieder um die gleiche Strecke los",
)

#: The checks' ropes, written out by hand: 2 m with a tenth pulled in; the
#: Botafumeiro's 20.6 m raised 2.9 m.
_LONG_M = 2.0
_SHORT_M = 1.8
_CENSER_LONG_M = 20.6
_CENSER_RAISE_M = 2.9
#: Butikov's threshold depth for Q = 100, as a share of the long rope: l₁ − l₂ = 2·m·l₀, l₁ = l₀·(1 + m).
_Q = 100.0
_M_MIN = math.pi / (6 * _Q)
_AT_THRESHOLD = 2 * _M_MIN / (1 + _M_MIN)
#: The threshold case's start, and the swings it is watched for.
_SMALL_DEG = 5.0
_SWINGS = 20


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the 2 m rope, a tenth pulled in, let go
    at 10°, no friction, the automatic hand pulling at the bottom, and what the
    case changes."""
    out: dict[str, float | str] = {
        "length_m": _LONG_M,
        "pull": 0.1,
        "start_deg": 10.0,
        "friction": "off",
        "timing_deg": 0.0,
        "hand": "auto",
    }
    out.update(values)
    return out


def _rope(setting: dict[str, float | str]) -> engine.Rope:
    return engine.Rope(
        length_m=float(setting["length_m"]),
        pull=float(setting["pull"]),
        start_deg=float(setting["start_deg"]),
        friction=setting["friction"] == "on",
        timing_deg=float(setting["timing_deg"]),
    )


_SPIN = _setting()
_CUBE = _setting()
_BRAKE = _setting(start_deg=30.0, timing_deg=90.0)
_KEEP = _setting(pull=_AT_THRESHOLD, start_deg=_SMALL_DEG, friction="on")
_HALFWAY = _setting(pull=0.05, timing_deg=45.0)
_CENSER = _setting(length_m=_CENSER_LONG_M, pull=_CENSER_RAISE_M / _CENSER_LONG_M, start_deg=13.0)


def _spin_measured() -> float:
    """The bob swung down to the bottom by the engine's steps, the hand idle,
    then pulled in: its angular velocity after over before."""
    rope = _rope(_SPIN)
    s = engine.start(rope)
    while s.theta_rad > 0:
        s, _ = engine.advance(rope, s, engine.STEP_S, False)
    return engine.pull_in(rope, s).omega_rad_s / s.omega_rad_s


def _angle_after(one_minus_cos: float) -> float:
    return math.degrees(math.acos(1 - one_minus_cos))


def _turn(setting: dict[str, float | str], index: int, duration_s: float) -> float:
    return engine.turns(engine.run(_rope(setting), duration_s))[index]


def _halfway_by_hand() -> float:
    """McMillan et al.'s ``(T − T′)·ΔL`` over a small swing ``θ = A·sin χ``:
    ``T/(M·g) = 1 − θ²/2 + L·θ'²/g`` at ``χ = δ`` less at ``χ = δ + 90°`` is
    ``(3/2)·A²·cos 2δ``, over the swing's ``½·L·A²``: ``1 + 3·(ΔL/L)·cos 2δ``."""
    return 1 + 3 * float(_HALFWAY["pull"]) * math.cos(math.radians(2 * float(_HALFWAY["timing_deg"])))


def _censer_pulls() -> float:
    """The engine's pulls before the first turning point at 82° or more."""
    r = engine.run(_rope(_CENSER), 60.0)
    pulls = 0
    for _, kind, value in r.events:
        if kind == "pull":
            pulls += 1
        if kind == "turn" and value >= 82:
            return float(pulls)
    return math.inf


def _censer_by_hand() -> float:
    """Butikov's factor ``(l₁/l₂)³`` on ``1 − cos A`` a pull, from 13° to 82°."""
    q = _CENSER_LONG_M / (_CENSER_LONG_M - _CENSER_RAISE_M)
    grow = (1 - math.cos(math.radians(82))) / (1 - math.cos(math.radians(13)))
    return float(math.ceil(math.log(grow) / (3 * math.log(q))))


CASES: tuple[Case, ...] = (
    Case(
        key="spin_up",
        unit="",
        # (2 m/1.8 m)² = 1.2346: the bob swings a quarter faster after the pull.
        expected=lambda: (_LONG_M / _SHORT_M) ** 2,
        measured=_spin_measured,
        # The same ratio by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_MOMENTUM, _TALK),
        setting=_SPIN,
    ),
    Case(
        key="cubed",
        unit="°",
        # 1 − cos 10° = 0.015192, times (2/1.8)³ = 1.3717: 0.020840, 11.72° at the next turning point.
        expected=lambda: _angle_after((_LONG_M / _SHORT_M) ** 3 * (1 - math.cos(math.radians(10)))),
        measured=lambda: _turn(_CUBE, 0, 3.0),
        # The turning point found within a 2 ms step, the steps' own error: 10⁻⁹ is far above both.
        tolerance=1e-9,
        sources=(_CUBED, _FEEDBACK, _DE_WIKI),
        setting=_CUBE,
    ),
    Case(
        key="brake",
        unit="°",
        # Four let-outs at the bottom, each 0.9³: 0.9¹² = 0.2824 of 1 − cos 30°, 15.81°.
        expected=lambda: _angle_after((_SHORT_M / _LONG_M) ** 12 * (1 - math.cos(math.radians(30)))),
        measured=lambda: _turn(_BRAKE, 4, 8.0),
        tolerance=1e-9,
        sources=(_REVERSED, _INVERTED, _CUBED),
        setting=_BRAKE,
    ),
    Case(
        key="threshold",
        unit="",
        # At m = π/600, 1.04 % of the rope, the swing keeps its 5° over 20 swings.
        expected=lambda: 1.0,
        measured=lambda: _turn(_KEEP, 2 * _SWINGS - 1, 2 * _SWINGS * 3.0) / _SMALL_DEG,
        # Butikov's estimate is first order in m and in 1/Q: 10 % more pull grows
        # the swing by 7 % in that time, 10 % less shrinks it by 6 %; 1 % allowed.
        tolerance=0.01,
        sources=(_THRESHOLD, _REGENERATION),
        setting=_KEEP,
    ),
    Case(
        key="timing",
        unit="",
        # cos 90° = 0: pulled 45° after the bottom and let out 45° before the turning point, nothing to first order.
        expected=_halfway_by_hand,
        measured=lambda: engine.figures(_rope(_HALFWAY)).timing_gain,
        # The rule is first order in the pull; the next order, 6·s² = 0.015 for s = 5 %, is allowed.
        tolerance=6 * 0.05**2,
        sources=(_RADIAL, _CUBED),
        derived=True,
        setting=_HALFWAY,
    ),
    Case(
        key="botafumeiro",
        unit="",
        # (1 − cos 82°)/(1 − cos 13°) = 33.6, ln 33.6/(3·ln(20.6/17.7)) = 7.7: the 8th pull.
        expected=_censer_by_hand,
        measured=_censer_pulls,
        tolerance=1e-12,
        sources=(_ZARAGOZA, _CUBED, _OBSERVED),
        derived=True,
        setting=_CENSER,
    ),
)
