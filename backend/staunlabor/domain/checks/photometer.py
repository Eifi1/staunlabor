"""The grease spot between two lamps, checked: where the spot vanishes between
a candle and a light bulb, against the 1911 *Britannica*'s ``A : B = a² : b²``
and Wikipedia's candle and bulb; where equal bulbs balance with a disc half open
before one, against Talbot's law; the paper's reflectance, against the
Kubelka–Munk form Hubbe et al. write for a sheet backed by black; the spot's
reflectance and transmittance, against Dahm's ART function, whose value for
thin layers is twice the absorption over the scattering (derived); the mean
of the places where the spot vanishes from either side, against the
*Britannica*'s turning the screen round; and the stretch of the page's bench
where an eye that needs 1 % of contrast sees no spot (derived).

The task's references were written from memory. Bunsen's own account and its
year were not found in a reachable source (English Wikipedia's "Photometer"
and the 1911 *Britannica* name no year); the page names none. Blackwell's
contrast thresholds (1946) were read through Crumey (2014), not in the
original; the page uses German Wikipedia's 1 to 2 % for the eye and names
Crumey's 0.272 % as the best laboratory eye only. A teacher's sheet on the
grease spot (Fischer, Wissenschaft in die Schulen) was refused to automated
fetching and not read. No source measured a grease spot's reflectance, so the
grease's share of the scattering is the page's assumption.

There is no time loop: the page draws the browser port
(``simulate/photometer.ts``), held to this engine by ``engine-cases.json``;
what is measured here is the engine's :func:`figures`, the numbers the page
shows. The expected values are the sources' formulas worked by hand, never the
engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import grease_photometer as engine

_URL_EB = "https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Photometry"
_CITE_EB = "Encyclopædia Britannica (11th ed., 1911), vol. 21, “Photometry”, Wikisource"
_URL_HUBBE = "https://doi.org/10.15376/biores.3.2.627-665"
_CITE_HUBBE = (
    "M. A. Hubbe, J. J. Pawlak, A. A. Koukoulas, “Paper’s appearance: a review”, BioResources 3(2), 627 (2008)"
)

_SQUARES = Source(
    cite=f"{_CITE_EB}, §Inverse Square Distance Law",
    url=_URL_EB,
    quote="Since we find that within the errors of observation four candles, placed together at a distance of 2 ft. "
    "from a diffusing screen, produce the same illumination as one candle at a distance of 1 ft., we may regard the "
    "inverse square distance law as satisfied. Thus if two lights of intensities A and B produce equal "
    "illuminations on a screen when their distances from the screen are respectively a and b, we at once write down "
    "the relation between the two intensities in the form A : B = a² : b².",
)
_SPOT = Source(
    cite="Wikipedia, “Photometer”, §Photometers",
    url="https://en.wikipedia.org/wiki/Photometer",
    quote="A standard example of such a photometer consists of a piece of paper with an oil spot on it that makes the "
    "paper slightly more transparent. When the spot is not visible from either side, the illuminance from the two "
    "sides is equal.",
)
_CANDLE = Source(
    cite="Wikipedia, “Candela”, lead and §Relationship between luminous intensity, luminous flux, and illuminance",
    url="https://en.wikipedia.org/wiki/Candela",
    quote="A common wax candle has a luminous intensity of roughly 1 cd. … If the source emits light uniformly in all "
    "directions, the flux can be found by multiplying the intensity by 4π: a uniform 1 candela source emits 4π "
    "lumens (approximately 12.566 lumens).",
)
_BULB = Source(
    cite="Wikipedia, “Lumen (unit)”, table “Electrical power equivalents for different lamps”",
    url="https://en.wikipedia.org/wiki/Lumen_(unit)",
    quote="Minimum light output (lumens) | Electrical power consumption (watts), Incandescent, Non-halogen … 200 | 25",
)
_TALBOT = Source(
    cite=f"{_CITE_EB}, §Talbot’s Law",
    url=_URL_EB,
    quote="Talbot’s law is thus enunciated by H. von Helmholtz: “When any part of the retina is excited by regularly "
    "periodic intermittent light, and when the period is sufficiently short, the resulting impression will be "
    "continuous, and will be the same as that which would be produced if the whole light were distributed uniformly "
    "throughout the whole period.” … any mechanism by which a ray of light is obstructed in a regularly rhythmic "
    "manner during definite intervals t′, separated by intervals t, during which the light is allowed to pass, will "
    "have the effect of reducing the apparent brightness of the ray in the ratio t/(t + t′) This is frequently "
    "accomplished by placing in the ray a rotating disk perforated by radial sectors, the so-called Talbot disk.",
)
_PLATEAU = Source(
    cite="Wikipedia, “Talbot-Plateau law”",
    url="https://en.wikipedia.org/wiki/Talbot-Plateau_law",
    quote="If a light flickers so rapidly that it appears as continuous, then its perceived brightness will be "
    "determined by the relative periods of light and darkness: the longer the darkness, the weaker the light.",
)
_KM = Source(
    cite=f"{_CITE_HUBBE}, eqs. (5), (6), (8)",
    url=_URL_HUBBE,
    quote="R∞ = 1 + K / S − [(K/S)² + (2 K/S)]^0.5 (5) Ro = [−1 + exp(q)] / [−R∞ + (1/R∞) exp(q)] (6) … q = s W "
    "[(1/R∞) − R∞] (8) … Ro is the proportion of light that is diffusely reflected from a single sheet of the "
    "material that is backed by a perfect black (see earlier discussion), and W is the basis weight of the single "
    "sheet or ply of the material.",
)
_PULP = Source(
    cite=f"{_CITE_HUBBE}, Table 2",
    url=_URL_HUBBE,
    quote="Table 2. Typical Ranges of Specific Light Scattering and Absorption Coefficients in Paper Products (blue or "
    "green light) … Specific Light Scattering Coefficient S (cm2/g) | Specific Light Absorption Coefficient K "
    "(cm2/g) … Bleached hardwood kraft pulp 250 – 400 | 1 – 10",
)
_GRAMMAGE = Source(
    cite="Wikipedia, “Grammage”",
    url="https://en.wikipedia.org/wiki/Grammage",
    quote="Typical office paper has 80 g/m2",
)
_ART = Source(
    cite="Wikipedia, “Diffuse reflectance spectroscopy”, §Donald J. Dahm, Kevin D. Dahm",
    url="https://en.wikipedia.org/wiki/Diffuse_reflectance_spectroscopy",
    quote="They were able to show the fraction of incident light remitted, R, and transmitted, T, by a sample composed "
    "of layers, each absorbing a fraction a and remitting a fraction r of the light incident upon it, could be "
    "quantified by an Absorption/Remission function (symbolized A(R,T) and called the ART function), which is "
    "constant for a sample composed of any number of identical layers. … A(R,T) ≡ ((1 − Rn)² − Tn²)/Rn = "
    "(2 − a − 2r)a/r … For the case of infinitesimal layers, A(R∞,0) = (2 − a − 2r)a/r ≈ 2a/r = 2F(R∞)",
)
_KM_ART = Source(
    cite="Wikipedia, “Kubelka–Munk theory”, §Failure of continuous models of diffuse reflectance",
    url="https://en.wikipedia.org/wiki/Kubelka%E2%80%93Munk_theory",
    quote="Through work with the Dahm equation, we know that the ART function is constant for all sample thicknesses "
    "of the same material. This would include the infinitesimal layer used in the Kubelka–Munk differentiation. "
    "Consequently we may equate numerous functions: 2F(R) = A(R,T) = (2 − a − 2r)a/r ≈ 2a0/r0 = 2(a0/dx)/(r0/dx) = "
    "2K/S.",
)
_TURN = Source(
    cite=f"{_CITE_EB}, §Bunsen’s Photometer",
    url=_URL_EB,
    quote="R. Bunsen suggested the very simple expedient of making a grease-spot on white paper for photometric "
    "purposes. When the paper is equally illuminated from both sides the grease-spot cannot be seen except by very "
    "close inspection. … To make the most accurate determinations with this arrangement the adjustment should first "
    "be made from the side on which one source lies, then the screen turned round and the adjustment made from the "
    "side of the other source—in both cases, therefore, from the same side of the paper screen. Take the mean of "
    "these positions (which are usually very close together), and the amounts of light are as the squares of the "
    "distances of the sources from this point.",
)
_WEBER_DE = Source(
    cite="Wikipedia (de), “Weber-Fechner-Gesetz”, §Webersches Gesetz",
    url="https://de.wikipedia.org/wiki/Weber-Fechner-Gesetz",
    quote="Beim Helligkeitssehen ist der Quotient ΔR/R mit etwa 0,01–0,02 bei mittleren Umgebungshelligkeiten am "
    "niedrigsten, die Unterschiedsschwelle beträgt dann 1 bis 2 % der Lichtstärke",
)
_WEBER_EN = Source(
    cite="Wikipedia, “Weber–Fechner law”, §Limitation of Weber's law at low light levels",
    url="https://en.wikipedia.org/wiki/Weber%E2%80%93Fechner_law",
    quote="For vision, Weber's law implies constancy of luminance contrast. Suppose a target object is set against a "
    "background luminance B. In order to be just visible, the target must be brighter or fainter than the "
    "background by some small amount ΔB. The Weber contrast is defined as C = ΔB/B, and Weber's law says that C "
    "should be constant for all B.",
)
_GREASE_DE = Source(
    cite="Wikipedia (de), “Fettfleck-Photometer”, §Versuchsaufbau",
    url="https://de.wikipedia.org/wiki/Fettfleck-Photometer",
    quote="Anfangs erscheint der Fettfleck entweder heller oder dunkler als das umgebende Papier, da fettiges Papier "
    "das Licht schlecht reflektiert, aber relativ viel Licht durchlässt. Man verschiebt nun das Blatt solange, bis "
    "der Fettfleck zu verschwinden scheint.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_CANDLE_CD = 1.0
_BULB_CD = 200.0 / (4 * math.pi)
_BENCH_M = 1.2
_W_KG_M2 = 0.080
_S_M2_KG = 300e-4 / 1e-3
_K_M2_KG = 3e-4 / 1e-3
_GREASE = 0.2
_WEBER = 0.01


def _equal_light_m(left_cd: float, right_cd: float, open_share: float = 1.0) -> float:
    """``A : B = a² : b²`` turned round: the distance ``a`` from the left lamp,
    ``a + b`` the bench, the left lamp dimmed by ``t/(t + t′)``."""
    return _BENCH_M / (1 + math.sqrt(right_cd / (open_share * left_cd)))


def _r_and_t(scatter_m2_kg: float) -> tuple[float, float]:
    """A sheet's reflectance by Hubbe et al.'s eqs. (5), (6), (8), and its
    transmittance from the ART function at ``2K/S``: ``T² = (1 − R)² − 2(K/S)·R``."""
    ks = _K_M2_KG / scatter_m2_kg
    r_inf = 1 + ks - math.sqrt(ks**2 + 2 * ks)
    q = scatter_m2_kg * _W_KG_M2 * (1 / r_inf - r_inf)
    r0 = (-1 + math.exp(q)) / (-r_inf + math.exp(q) / r_inf)
    return r0, math.sqrt((1 - r0) ** 2 - 2 * ks * r0)


def _stretch_m() -> float:
    """Where an eye needing 1 % of contrast sees the spot from neither side, on
    the page's bench of two equal bulbs: the contrast from the left,
    ``(R_s·ρ + T_s)/(R_p·ρ + T_p) − 1``, set to ``±c`` and solved for ``ρ``; the
    right sees ``1/ρ``; each ``ρ`` placed on the bench by the inverse square."""
    rp, tp = _r_and_t(_S_M2_KG)
    rs, ts = _r_and_t(_GREASE * _S_M2_KG)
    bright = (ts - (1 + _WEBER) * tp) / ((1 + _WEBER) * rp - rs)
    dark = (ts - (1 - _WEBER) * tp) / ((1 - _WEBER) * rp - rs)
    low, high = max(bright, 1 / dark), min(dark, 1 / bright)
    # Equal bulbs: ρ = ((L − x)/x)², so x = L/(1 + √ρ).
    return _BENCH_M / (1 + math.sqrt(low)) - _BENCH_M / (1 + math.sqrt(high))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's bench of two 25 W bulbs, its
    paper with a spot of a fifth of the scattering, an eye needing 1 %, and what
    the case changes."""
    out: dict[str, float | str] = {
        "left": "bulb25",
        "right": "bulb25",
        "length_m": _BENCH_M,
        "position_m": 0.4,
        "open_share": 1.0,
        "grease": _GREASE,
        "threshold": _WEBER,
    }
    out.update(values)
    return out


_CANDLE_BULB = engine.Bench(left="candle", position_m=_equal_light_m(_CANDLE_CD, _BULB_CD))
_HALF_OPEN = engine.Bench(open_share=0.5, position_m=_equal_light_m(1.0, 1.0, 0.5))
_PAGE = engine.Bench()


def _turned_round() -> float:
    """The mean of where the spot vanishes seen from the candle's side and, the
    screen turned round, from the bulb's."""
    f = engine.figures(_CANDLE_BULB)
    if f.null_left_m is None or f.null_right_m is None:
        raise ValueError("the page's spot shows")
    return (f.null_left_m + f.null_right_m) / 2


def _vanishes_from_left() -> float:
    found = engine.figures(_CANDLE_BULB).null_left_m
    if found is None:
        raise ValueError("the page's spot shows")
    return found


def _spot_art() -> float:
    f = engine.figures(_PAGE)
    return ((1 - f.spot_r) ** 2 - f.spot_t**2) / f.spot_r


CASES: tuple[Case, ...] = (
    Case(
        key="equal_light",
        unit="m",
        # 1.2 m/(1 + √15.915) = 0.24051 m: the candle and a 25 W bulb light the paper equally there.
        expected=lambda: _equal_light_m(_CANDLE_CD, _BULB_CD),
        measured=_vanishes_from_left,
        # The spot absorbs 0.018 % more than the paper: it vanishes from the left 0.05 mm off the equal light.
        tolerance=1e-3,
        sources=(_SQUARES, _SPOT, _CANDLE, _BULB),
        setting=_setting(left="candle", position_m=_equal_light_m(_CANDLE_CD, _BULB_CD)),
    ),
    Case(
        key="talbot",
        unit="m",
        # Half open, the left bulb lights as half a bulb: 1.2 m/(1 + √2) = 0.49706 m.
        expected=lambda: _BENCH_M / (1 + math.sqrt(2)),
        measured=lambda: engine.figures(_HALF_OPEN).balance_m,
        # The same inverse square by another hand: rounding only.
        tolerance=1e-12,
        sources=(_TALBOT, _PLATEAU, _SQUARES),
        setting=_setting(open_share=0.5, position_m=_equal_light_m(1.0, 1.0, 0.5)),
    ),
    Case(
        key="sheet",
        unit="",
        # K/S = 0.01, R∞ = 0.8682, q = 0.6805, R0 = 0.6932: the paper backed by black throws back 69.3 %.
        expected=lambda: _r_and_t(_S_M2_KG)[0],
        measured=lambda: engine.figures(_PAGE).paper_r,
        # Hubbe et al.'s exponential form against the engine's hyperbolic one: rounding only.
        tolerance=1e-12,
        sources=(_KM, _PULP, _GRAMMAGE),
        setting=_setting(),
    ),
    Case(
        key="art",
        unit="",
        # The spot's K/S is 3/60 = 0.05: ((1 − 0.3175)² − 0.6588²)/0.3175 = 0.1000.
        expected=lambda: 2 * _K_M2_KG / (_GREASE * _S_M2_KG),
        measured=_spot_art,
        # The continuous model holds the ART function at 2K/S exactly: rounding only.
        tolerance=1e-9,
        sources=(_ART, _KM_ART, _PULP),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="turn_round",
        unit="m",
        # The two places lie 0.09 mm apart either side of 0.24051 m; their mean is the equal light.
        expected=lambda: _equal_light_m(_CANDLE_CD, _BULB_CD),
        measured=_turned_round,
        # The two places lie symmetric in the logarithm of the light, not of the distance: 10⁻⁸ off.
        tolerance=1e-6,
        sources=(_TURN, _SQUARES),
        setting=_setting(left="candle", position_m=_equal_light_m(_CANDLE_CD, _BULB_CD)),
    ),
    Case(
        key="weber",
        unit="m",
        # ρ from 0.9747 to 1.0260: from 596.15 to 603.85 mm, 7.70 mm of the 1.2 m bench.
        expected=_stretch_m,
        measured=lambda: engine.figures(_PAGE).band_to_m - engine.figures(_PAGE).band_from_m,
        # Two straight lines solved by another hand, from Hubbe's form of the sheet: rounding only.
        tolerance=1e-9,
        sources=(_WEBER_DE, _WEBER_EN, _GREASE_DE, _KM),
        derived=True,
        setting=_setting(position_m=0.6),
    ),
)
