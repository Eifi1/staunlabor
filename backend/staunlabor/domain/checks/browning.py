"""Lemon on the apple, checked: the colour of bare grated Fuji after ten minutes, by the fit of Uno et al. (2000);
of Kogyoku after an hour, against the point they measured; lemon juice's pH, against Wikipedia's 2.2; the pH of
Jonagold with 20 ml of juice, the charges balanced by another hand (derived); how long 50 mg of vitamin C hold the
brown off Fuji (derived); and the colour after half an hour with lemon, with the vitamin catching nearly every quinone
instead of every one, stepped (derived).

No source read has a browning curve of these apples with lemon juice or vitamin C, so the pause has no measured value
to stand against; that there is one, and that it grows with the vitamin, Lozano et al. (apple pulp) and Jiang and
Penner (potato) state. Uno et al. and Murata et al. were read in full at J-STAGE, their figures by eye; Lozano et al.,
Penniston et al. as abstracts only.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import redox_browning as engine

_URL_UNO = "https://www.jstage.jst.go.jp/article/cookeryscience1995/33/1/33_7/_article/-char/en"
_CITE_UNO = (
    "K. Uno, R. Uno, I. Maeda, S. Kada, “Kinetic Study of Enzymatic Browning in Commercial Apple Pulps”, "
    "J. Cookery Sci. Japan 33 (2000) 7–12"
)
_FIT = Source(
    cite=_CITE_UNO + ", abstract and Table 2",
    url=_URL_UNO,
    quote="The time-course plot of the color difference (⊿E) was related to the extent of browning and could be "
    "expressed by the equation, ⊿E=B (1-exp (-kt)), where B and k are fitting parameters and t is the time in min. … "
    "Cultivars | Browning rate constant (k), 10⁻¹·min⁻¹ | Extent of browning (B) … Fuji | 2.58±0.24 | 33.4±0.2 … "
    "Jonagold | 0.27±0.07 | 21.5±3.5 … Kogyoku | 0.23±0.04 | 34.0±3.7",
)
_POINTS = Source(
    cite=_CITE_UNO + ", Fig. 2, the point of Kogyoku at 60 minutes read off by eye as 25.3",
    url=_URL_UNO,
    quote="Changes in ⊿E of grated apple pulp at 20℃. Curves represent the best fit obtained by the nonlinear least "
    "squares method according to the following equation: ⊿E=B (1-exp (-kt)). Data shown are mean±S.D. (n=4).",
)
_APPLE = Source(
    cite=_CITE_UNO + ", Table 1, and Fig. 5 (chlorogenic acid: Fuji 33.7, Jonagold 52.4 mg/100 g, read off by eye)",
    url=_URL_UNO,
    quote="Cultivars | Moisture (%) | Brix % | pH | Acidity (%) … Fuji | 86.5±0.3 | 14.4±0.5 | 4.13±0.13 | 0.19 … "
    "Jonagold | 87.0±0.5 | 12.2±0.9 | 3.63±0.09 | 0.28 … Fig. 5. Chlorogenic acid content in apple cultivars.",
)
_ENZYME = Source(
    cite="M. Murata, C. Kurokami, S. Homma, “Purification and Some Properties of Chlorogenic Acid Oxidase from Apple "
    "(Malus pumila)”, Biosci. Biotech. Biochem. 56 (1992) 1705–1710, p. 1708 and Fig. 7, its points read off by eye",
    url="https://doi.org/10.1271/bbb.56.1705",
    quote="The optimum activity of the enzyme was found to be at pH 4.0, which is close to the pH of apple vacuoles, and "
    "was fairly stable between pH 6—8 (Fig. 7).",
)
_LAG = Source(
    cite="S. Jiang, M. H. Penner, “Role of Ascorbic Acid in the Extraction and Quantification of Potato Polyphenol "
    "Oxidase Activity”, Foods 10 (2021) 2486",
    url="https://doi.org/10.3390/foods10102486",
    quote="In a typical spectrophotometric assay, AA interferes by reducing the generated quinones back to the "
    "corresponding o-diphenols. This cycle is observed as a lag period prior to quinone accumulation … The length of "
    "the lag phase corresponds to the amount of AA in the system. Once the AA in the reaction mixture is depleted, then "
    "quinone accumulation proceeds",
)
_PULP = Source(
    cite="J. E. Lozano, R. Drudis-Biscarri, A. Ibarz-Ribas, “Enzymatic Browning in Apple Pulps”, J. Food Sci. 59 (1994) "
    "564–567, abstract",
    url="https://agris.fao.org/search/en/records/65df997f0f3e94b9e5da54e7",
    quote="Inhibition with AA caused an initial slow rate of browning and a well defined break point associated with "
    "exhaustion of antioxidant properties of the AA. The greater the AA concentration the longer the initial period.",
)
_SOUR = Source(
    cite="Wikipedia, “PH”, caption",
    url="https://en.wikipedia.org/wiki/PH",
    quote="Lemon juice tastes sour because it contains 5% to 6% citric acid and has a pH of 2.2 (high acidity).",
)
_CITRIC = Source(
    cite="K. L. Penniston, S. Y. Nakada, R. P. Holmes, D. G. Assimos, “Quantitative assessment of citric acid in lemon "
    "juice, lime juice, and commercially-available fruit juice products”, J. Endourol. 22 (2008) 567–570, abstract",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2637791/",
    quote="Lemon juice and lime juice are rich sources of citric acid, containing 1.44 and 1.38 g/oz, respectively.",
)
_JUICE = Source(
    cite="USDA FoodData Central, “Lemon juice, raw” (SR Legacy, 167747), per 100 g",
    url="https://fdc.nal.usda.gov/food-details/167747/nutrients",
    quote="Potassium, K 103.0 mg … Vitamin C, total ascorbic acid 38.7 mg … cup 244.0 g",
)
_STEPS = Source(
    cite="Wikipedia, “Citric acid”, “Malic acid” and “Chemistry of ascorbic acid”, the acids' pKa",
    url="https://en.wikipedia.org/wiki/Citric_acid",
    quote="pKa1 = 3.13, pKa2 = 4.76, pKa3 = 6.39 … (Malic acid) pKa1 = 3.40, pKa2 = 5.20 … (Ascorbic acid) 4.10 (first)",
)

#: The apples and the juice, written out again by hand: k, 1/min; B; pH; acid, g; chlorogenic acid, mg, in 100 g.
_FUJI = (0.258, 33.4, 4.13, 0.19, 33.7)
_JONAGOLD = (0.027, 21.5, 3.63, 0.28, 52.4)
_KOGYOKU_60_MIN = 25.3
_LEMON_PH = 2.2
#: The three points of Murata's curve beside the two mixtures.
_AT_3, _AT_2 = 0.60, 0.0
#: Of the quinones the vitamin catches at first all but this share, falling as it is used up.
_MISSED = 0.005
_STEP_MIN = 0.001


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"apple": "jonagold", "juice_ml": 0.0, "powder_mg": 0.0, "minutes": 0.0}
    out.update(values)
    return out


def _two_steps(h: float, k1: float, k2: float) -> float:
    """The charge of an acid of two steps: ``(K₁h + 2K₁K₂)/(h² + K₁h + K₁K₂)``."""
    return (k1 * h + 2 * k1 * k2) / (h * h + k1 * h + k1 * k2)


def _hand_ph(apple: tuple[float, ...], juice_ml: float, powder_mg: float) -> float:
    """Every charge in the bowl in mmol, balanced by the secant rule on the pH."""
    _, _, own_ph, acid_g, _ = apple
    own = 10**-own_ph
    m1, m2 = 10**-3.40, 10**-5.20
    c1, c2, c3 = 10**-3.13, 10**-4.76, 10**-6.39
    bare = _two_steps(own, m1, m2)
    malic = 1000 * acid_g / (134.09 / 2) / (2 - bare)
    grams = juice_ml * 244 / 236.588
    potassium = malic * bare - 100 * own + grams * 1.03 / 39.098
    citric = 1000 * juice_ml * 1.44 / 29.5735 / 192.12
    vitamin = (grams * 0.387 + powder_mg) / 176.12

    def excess(ph: float) -> float:
        h = 10**-ph
        three = (c1 * h * h + 2 * c1 * c2 * h + 3 * c1 * c2 * c3) / (h**3 + c1 * h * h + c1 * c2 * h + c1 * c2 * c3)
        sour = vitamin / (1 + h / 10**-4.10)
        return potassium + (100 + juice_ml) * h - malic * _two_steps(h, m1, m2) - citric * three - sour

    left, right = own_ph - 0.5, own_ph
    for _ in range(60):
        a, b = excess(left), excess(right)
        if a == b:
            break
        left, right = right, right - b * (right - left) / (b - a)
    return right


def _hold_by_hand() -> float:
    """50 mg of vitamin C, one for each quinone, in Fuji: the enzyme between its points at pH 3.9 and 4.2."""
    rate, _, own_ph, _, phenol = _FUJI

    def curve(ph: float) -> float:
        return 1 - 0.11 * (ph - 3.9) / 0.3

    pace = curve(_hand_ph(_FUJI, 0.0, 50.0)) / curve(own_ph)
    return (50 / 176.12) / (pace * rate * phenol / 354.31)


def _stepped() -> float:
    """Jonagold with 20 ml of juice for half an hour: chlorogenic acid and vitamin C stepped (midpoint rule), the
    vitamin catching the share ``A/(A + a)`` of the quinones, the rest turning brown."""
    rate, extent, own_ph, _, phenol_mg = _JONAGOLD
    pace = _AT_2 + (_AT_3 - _AT_2) * (_hand_ph(_JONAGOLD, 20.0, 0.0) - 2)
    pace /= 0.86 + 0.10 * (own_ph - 3.4) / 0.3
    phenol = whole = phenol_mg / 354.31
    vitamin = 20 * 244 / 236.588 * 0.387 / 176.12
    missed = _MISSED * vitamin

    def slopes(p: float, a: float) -> tuple[float, float]:
        made = pace * rate * p
        caught = max(0.0, a) / (max(0.0, a) + missed)
        return -made * (1 - caught), -made * caught

    for _ in range(round(30 / _STEP_MIN)):
        dp, da = slopes(phenol, vitamin)
        dp, da = slopes(phenol + dp * _STEP_MIN / 2, vitamin + da * _STEP_MIN / 2)
        phenol += dp * _STEP_MIN
        vitamin += da * _STEP_MIN
    return extent * (1 - phenol / whole)


CASES: tuple[Case, ...] = (
    Case(
        key="fuji",
        unit="",
        # 33.4 · (1 − e^(−2.58)) = 30.87.
        expected=lambda: _FUJI[1] * (1 - math.exp(-_FUJI[0] * 10)),
        measured=lambda: engine.figures(engine.Setup("fuji", 0.0, 0.0, 10.0)).shade,
        tolerance=1e-12,
        sources=(_FIT,),
        setting=_setting(apple="fuji", minutes=10.0),
    ),
    Case(
        key="hour",
        unit="",
        # The measured mean, 25.3, against the fitted 34.0 · (1 − e^(−1.38)) = 25.4.
        expected=lambda: _KOGYOKU_60_MIN,
        measured=lambda: engine.figures(engine.Setup("kogyoku", 0.0, 0.0, 60.0)).shade,
        # The point is read off a printed chart to about 0.5 of 25.
        tolerance=0.02,
        sources=(_POINTS, _FIT),
        setting=_setting(apple="kogyoku", minutes=60.0),
    ),
    Case(
        key="juice",
        unit="",
        expected=lambda: _LEMON_PH,
        measured=lambda: engine.figures(engine.Setup(juice_ml=100.0)).ph_juice,
        # 2.29 from the juice's acid and potassium: 4 % off, calcium, magnesium and the salt's effect left out.
        tolerance=0.05,
        sources=(_SOUR, _CITRIC, _JUICE, _STEPS),
        setting=_setting(juice_ml=100.0),
    ),
    Case(
        key="mixture",
        unit="",
        # Jonagold, pH 3.63, with 20 ml of juice: 2.90.
        expected=lambda: _hand_ph(_JONAGOLD, 20.0, 0.0),
        measured=lambda: engine.figures(engine.Setup(juice_ml=20.0)).ph,
        # The same balance by another rule.
        tolerance=1e-9,
        sources=(_APPLE, _CITRIC, _JUICE, _STEPS),
        derived=True,
        setting=_setting(juice_ml=20.0),
    ),
    Case(
        key="pause",
        unit="min",
        # 0.284 mmol of vitamin, 0.0255 mmol of quinone a minute: 11.1 min.
        expected=_hold_by_hand,
        measured=lambda: engine.figures(engine.Setup("fuji", 0.0, 50.0)).hold_min,
        tolerance=1e-9,
        sources=(_LAG, _PULP, _FIT, _APPLE, _ENZYME),
        derived=True,
        setting=_setting(apple="fuji", powder_mg=50.0),
    ),
    Case(
        key="stepped",
        unit="",
        # With one quinone in 200 missed at first the brown starts a little earlier.
        expected=_stepped,
        measured=lambda: engine.figures(engine.Setup(juice_ml=20.0, minutes=30.0)).shade,
        # The page's vitamin misses none until the last is gone: 0.3 % apart.
        tolerance=0.01,
        sources=(_LAG, _FIT, _APPLE, _ENZYME),
        derived=True,
        setting=_setting(juice_ml=20.0, minutes=30.0),
    ),
)
