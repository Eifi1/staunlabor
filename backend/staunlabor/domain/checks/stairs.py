"""The echo that chirps, checked: the glide of the pyramid at Chichén Itzá as
Bilsen computes it, its first tone, its last and its length, against his
equations 1 to 4 worked by hand; Lubman's tone of the steps seen along the
stairs, which is the page's second harmonic; Huygens' staircase at Chantilly,
its 17-inch treads seen level, against Bilsen's recording of the echoes there
(a measurement); and the rule of the step projected on the line of sight, far
off (derived).

The task's references were written from memory. Declercq, Degrieck, Briers and
Leroy (2004) was read as its abstract only (the publisher's page is paywalled);
Bilsen's letter (2006), which reckons the same glide from a sequence of
reflections, was read in full from the author's own copy, archived, and so was
his longer paper on Huygens and Chantilly (NAG-Journaal 178, 2006). Lubman's
figures are his lay paper's of 1998. English Wikipedia has no article
"Picket fence effect"; the name is Lubman's.

There is no time loop: the page draws the browser port (``simulate/stairs.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import staircase_echo as engine

_URL_GLIDE = "https://web.archive.org/web/20190509050316/https://fabilsen.home.xs4all.nl/RPglide.pdf"
_URL_NATURE = "https://web.archive.org/web/20190509050142/https://fabilsen.home.xs4all.nl/RPnature.pdf"
_CITE_GLIDE = (
    "F. A. Bilsen, “Repetition Pitch glide from the step pyramid at Chichen Itza”, J. Acoust. Soc. Am. 120, "
    "594–596 (2006), doi:10.1121/1.2213570, the author's copy"
)

_GLIDE = Source(
    cite=f"{_CITE_GLIDE}, abstract and §II",
    url=_URL_GLIDE,
    quote="Alternatively, considering the echo as a sequence of reflections, and given the dimensions of the pyramid "
    "and source-receiver position, the chirp is predicted correctly as a Repetition Pitch glide of which the pitch "
    "height is continuously decreasing within 177 ms from 796 to 471 Hz-equivalent. … The calculated fundamental "
    "glides from 796 to 471 Hz within a time span of 177 ms, the latter value being the sum of all individual delays.",
)
_EQUATIONS = Source(
    cite=f"{_CITE_GLIDE}, §II, eqs. (1)–(4)",
    url=_URL_GLIDE,
    quote="The steps of the staircase are numbered n = −7 to 84, with n = 0 being the step at ear (microphone) "
    "height. Dimensions are given in meters. The sound path length S(n) from source-receiver position to step n of "
    "the staircase is calculated with Pythagoras' theorem as follows: S(n) = [(11.8 + n × 0.263)² + (n × 0.263)²]^1/2 "
    "with n = −7, . . . ,0, . . . ,84. (1) Then, with a sound velocity at the site of 343 m/s, the traveling time back "
    "and forth, T(n) (in seconds), follows as T(n) = 2 × S(n)/343 with n = −7, . . . ,0, . . . ,84. (2) The time "
    "interval or delay time τ(n) between successive reflections at the receiver position then is given by "
    "τ(n) = T(n + 1) − T(n) with n = −7, . . . ,0, . . . ,84. (3) Finally, the instantaneous value of the "
    "“fundamental” follows as the reciprocal value of τ(n) and the “harmonics” f_m of the fundamental are given by "
    "f_m(n) = m/τ(n) with m = 1,2,3,4, . . . . (4)",
)
_FIGURE = Source(
    cite=f"{_CITE_GLIDE}, Fig. 2",
    url=_URL_GLIDE,
    quote="Source-receiver position is at a height of 1.8 m at a distance of 10 m from the foot of the pyramid. Step "
    "width is 0.263 m. Steps are numbered n = −7 to 84.",
)
_RP = Source(
    cite="Wikipedia, “Repetition pitch”, §Pitch and delay time",
    url="https://en.wikipedia.org/wiki/Repetition_pitch",
    quote="In general, the perceived RP (expressed in Hz-equivalent) is equal to the reciprocal value of the delay "
    "time (T) between the original and the repeated sound, or in formula: RP = 1/T (with T expressed in seconds).",
)
_LUBMAN = Source(
    cite="D. Lubman, “Archaeological acoustic study of chirped echo from the Mayan pyramid at Chichen Itza”, "
    "lay language paper 2pAAa1, 136th meeting of the Acoustical Society of America (1998), appendix",
    url="https://acoustics.org/pressroom/httpdocs/136th/lubman.htm",
    quote="The time between succesive echoes is proportional to the length of the step tread length, T, and the "
    "frequency is roughly f = c/T, where c = the speed of sound, about 343 m/sec. … In the limit the time between "
    "successive echoes is proportional to the hypotenuse of the triangle consisting of the tread length and rise "
    "height. … The average tread length T was measured as 26.2 cm (10.3 inches) This gives a maximum chirp starting "
    "frequency of about 1310 Hz The average riser height was measured at 26.4 cm. This gives a hypotenuse length of "
    "37.3 cm (14.68 inches) and a minimum chirp ending frequency of 922 Hz.",
)
_HARMONICS = Source(
    cite=f"{_CITE_GLIDE}, §I",
    url=_URL_GLIDE,
    quote="It occurred to the present author, within the framework of the Repetition Pitch theory, that the lighter "
    "areas in this sonogram suggest the presence of spectral energy at the second, third, and fourth harmonic of a "
    "gliding (absent) fundamental frequency.",
)
_HUYGENS = Source(
    cite="C. Huygens to [Ph. de la Hire], [November 1693], Œuvres complètes X, no. 2840, pp. 570–571 (DBNL)",
    url="https://www.dbnl.org/tekst/huyg003oeuv10_01/huyg003oeuv10_01_0186.php",
    quote="ainsi je concevois que chaque bruit tant soit peu distinguè qui venoit de la fontaine, estant reflechi "
    "contre les marches du degrè, devoit arriver a l'oreille de chacune d'autant plus tard qu'elle estoit plus "
    "eloignée, et cela par des differences de temps justement egales a celuy que les ondoiements de l'air emploient "
    "a aller et venir autant qu'estoit la largeur d'une marche. Ayant mesurè cette largueur qui estoit de 17 pouces, "
    "je fis un rouleau de papier qui avoit cette longueur, et je trouvai qu'il avoit le mesme ton qu'on entendoit au "
    "bas du degrè.",
)
_CHANTILLY = Source(
    cite="F. A. Bilsen, “Huygens on pitch perception; staircase reflections reconsidered”, NAG-Journaal 178 "
    "(March 2006), §3.2, the author's copy",
    url=_URL_NATURE,
    quote="From the time scale it can be deduced that the first 9 step reflections came within a total time span of "
    "24.337 ms. This implies an average delay time of τ = 2.704 ms. Alternatively, a step width of 17 inches was "
    "reported by Huygens [4], i.e. 17x27 = 459 mm. Compare the measurement by the present author of 46 cm on the "
    "average, in agreement with Minnaert [7]. From this a corresponding delay time is calculated as "
    "τ = 2x459/340 = 2.7 ms, in splendid agreement with the calculation from the audio track. Finally, a stationary "
    "Repetition Pitch is predicted of f0 = 1000/2.7 = 370 Hz-equivalent.",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”, lead",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At 20 °C (68 °F), the speed of sound in air is about 343 m/s",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_C = 343.0
_STEP = 0.263
_AHEAD = 11.8
#: Bilsen's steps n = −7 … 84, step 0 at the ear's height.
_LOWEST, _HIGHEST = -7, 84
#: Lubman's measured steps at the pyramid.
_TREAD, _RISER = 0.262, 0.264
#: Huygens' 17 inches at Bilsen's 27 mm; Bilsen's nine gaps in 24.337 ms.
_CHANTILLY_M = 17 * 0.027
_CHANTILLY_GAP_S = 24.337e-3 / 9


def _bilsen_s(n: int) -> float:
    """Bilsen's eqs. (1) and (2): ``T(n) = 2·S(n)/343``,
    ``S(n) = [(11.8 + n·0.263)² + (n·0.263)²]^½``."""
    return 2 * math.sqrt((_AHEAD + n * _STEP) ** 2 + (n * _STEP) ** 2) / _C


def _bilsen_hz(n: int) -> float:
    """Eqs. (3) and (4), the fundamental: ``1/τ(n)``, ``τ(n) = T(n + 1) − T(n)``."""
    return 1 / (_bilsen_s(n + 1) - _bilsen_s(n))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's stairs and clapper, and what
    the case changes."""
    out: dict[str, float | str] = {
        "tread_m": _TREAD,
        "riser_m": _RISER,
        "steps": 92.0,
        "distance_m": 10.0,
        "ear_m": 1.8,
    }
    out.update(values)
    return out


#: Bilsen's pyramid on the page: his step 0 at the ear, 11.8 m ahead, is the
#: page's seventh, so the foot is 11.8 − 7·0.263 = 9.959 m off, the ear 1.841 m up.
_BILSEN = {
    "tread_m": _STEP,
    "riser_m": _STEP,
    "steps": float(_HIGHEST - _LOWEST + 1),
    "distance_m": _AHEAD + _LOWEST * _STEP,
    "ear_m": -_LOWEST * _STEP,
}
_PAGE_BILSEN = engine.Stairs(
    tread_m=_STEP, riser_m=_STEP, steps=92, distance_m=_BILSEN["distance_m"], ear_m=_BILSEN["ear_m"]
)
#: The page's stairs seen from 50 m: the top two steps 77 m off.
_FAR = engine.Stairs(distance_m=50.0)


def _far_rule_hz() -> float:
    """The step projected on the line of sight to the point halfway between the
    top two steps' points: ``c/(2·(T·cos θ + H·sin θ))``."""
    k = 90.5
    theta = math.atan2(k * _RISER - 1.8, 50.0 + k * _TREAD)
    return _C / (2 * (_TREAD * math.cos(theta) + _RISER * math.sin(theta)))


CASES: tuple[Case, ...] = (
    Case(
        key="bilsen",
        unit="Hz",
        # 1/(T(−6) − T(−7)) = 796.38 Hz: the clap's first two echoes, from the foot and the step above it.
        expected=lambda: _bilsen_hz(_LOWEST),
        measured=lambda: engine.figures(_PAGE_BILSEN).first_hz,
        # The same equations by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_GLIDE, _EQUATIONS, _FIGURE, _RP),
        setting=_setting(**_BILSEN),
    ),
    Case(
        key="bilsen_end",
        unit="Hz",
        # 1/(T(84) − T(83)) = 471.32 Hz: the top two steps' echoes.
        expected=lambda: _bilsen_hz(_HIGHEST - 1),
        measured=lambda: engine.figures(_PAGE_BILSEN).last_hz,
        tolerance=1e-9,
        sources=(_GLIDE, _EQUATIONS, _FIGURE),
        setting=_setting(**_BILSEN),
    ),
    Case(
        key="span",
        unit="ms",
        # T(84) − T(−7) = 176.84 ms, the 91 delays added up: Bilsen's 177 ms.
        expected=lambda: 1000 * (_bilsen_s(_HIGHEST) - _bilsen_s(_LOWEST)),
        measured=lambda: 1000 * engine.figures(_PAGE_BILSEN).span_s,
        tolerance=1e-9,
        sources=(_GLIDE, _EQUATIONS, _FIGURE),
        setting=_setting(**_BILSEN),
    ),
    Case(
        key="lubman",
        unit="Hz",
        # 343/√(0.262² + 0.264²) = 922.19 Hz: Lubman's c over the hypotenuse, his 922 Hz.
        expected=lambda: _C / math.sqrt(_TREAD**2 + _RISER**2),
        measured=lambda: engine.slope_hz(engine.Stairs(), 2),
        tolerance=1e-12,
        sources=(_LUBMAN, _HARMONICS, _EQUATIONS),
        setting=_setting(),
    ),
    Case(
        key="chantilly",
        unit="Hz",
        # Recorded: 1/2.704 ms = 369.8 Hz; the page's c/(2T) for 45.9 cm, 373.6 Hz, is 1.0 % higher.
        expected=lambda: 1 / _CHANTILLY_GAP_S,
        measured=lambda: engine.figures(engine.Stairs(tread_m=_CHANTILLY_M, steps=10)).level_hz,
        # Bilsen reckons with 340 m/s, the page with 343 m/s, 0.9 % apart; Huygens' inch at 27 mm.
        tolerance=0.02,
        sources=(_CHANTILLY, _HUYGENS, _SOUND),
        setting=_setting(tread_m=_CHANTILLY_M, steps=10.0),
    ),
    Case(
        key="far_field",
        unit="Hz",
        # Seen from 50 m, the top two steps 77 m off: the projected step gives 524.84 Hz.
        expected=_far_rule_hz,
        measured=lambda: engine.figures(_FAR).last_hz,
        # The rule leaves out terms of the order (L/r)², here (0.37 m/77 m)² = 2·10⁻⁵.
        tolerance=3e-5,
        sources=(_EQUATIONS, _LUBMAN),
        derived=True,
        setting=_setting(distance_m=50.0),
    ),
)
