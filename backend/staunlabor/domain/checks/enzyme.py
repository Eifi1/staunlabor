"""A helper with only two hands, checked: half as fast as it can be at the
Michaelis constant, 16.7 mM; a third with 58.8 mM of fructose beside it, by the
competitive form of 1913; the time a piece takes with 4 mM of sugar, against the
law turned over; the helpers of the picture counted for 2000 s, against the law;
the equations without the steady state, one place to a thousand pieces of sugar
(derived); and the middle reading of the middle jar of 1913, against the minutes
Michaelis and Menten measured.

The task's references were written from memory. The paper of 2011 holds, and so
does its 16.7 mM; the 1913 paper itself is read here only as it is presented
there, with its table. It gives no turnover number, since the enzyme could not be
counted then, so the picture's clock is in units of it and the page says so.

The page draws the browser port (``simulate/enzyme.ts``), held to this engine by
``engine-cases.json``; the equations without the steady state are the engine's
alone. The expected values are the sources' formulas and readings by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import enzyme_kinetics as engine

_URL_MM = "https://en.wikipedia.org/wiki/Michaelis%E2%80%93Menten_kinetics"
_URL_1913 = "https://pmc.ncbi.nlm.nih.gov/articles/PMC3381512/"
_CITE_1913 = (
    "K. A. Johnson, R. S. Goody, “The Original Michaelis Constant: Translation of the 1913 Michaelis–Menten Paper”, "
    "Biochemistry 50 (2011) 8264–8269 (the authors' manuscript)"
)

_HALF = Source(
    cite="Wikipedia, “Michaelis–Menten kinetics”, introduction",
    url=_URL_MM,
    quote="The Michaelis constant Km has units of concentration, and for a given reaction is equal to the concentration "
    "of substrate at which the reaction rate is half of V.",
)
_CONSTANTS = Source(
    cite=f"{_CITE_1913}, §Product Inhibition and the Integrated Rate Equation",
    url=_URL_1913,
    quote="The dissociation constants for sucrose, fructose and glucose were estimated from initial velocity "
    "measurements treating fructose and glucose as competitive inhibitors to give: KS = 16.7 mM, KF = 58.8 mM, "
    "KG = 91 mM",
)
_RIVALS = Source(
    cite=f"{_CITE_1913}, §Product Inhibition and the Integrated Rate Equation",
    url=_URL_1913,
    quote="v = C·S/(S + KS(1 + F/KF + G/KG)), where C = c · E0. This is the now familiar form of the equation for "
    "competitive enzyme inhibition, where the terms F/KF and G/KG in the denominator account for product inhibition.",
)
_ONLY_KM = Source(
    cite="Wikipedia, “Competitive inhibition”, §Enzyme inhibition type",
    url="https://en.wikipedia.org/wiki/Competitive_inhibition",
    quote="Competitive inhibition can be overcome by adding more substrate to the reaction, which increases the chances "
    "of the enzyme and substrate binding. As a result, competitive inhibition alters only the Km, leaving the Vmax "
    "the same.",
)
_TURNED = Source(
    cite=f"{_CITE_1913}, §Historical Perspective",
    url=_URL_1913,
    quote="Having seen Michaelis's mathematical prowess, which is evident in this paper and a subsequent book (4), we "
    "were surprised that he did not think of linearizing the equation to give: 1/ν = 1/(C·Φ) + k/(C·Φ·[S])",
)
_LAW = Source(
    cite="Wikipedia, “Michaelis–Menten kinetics”, §Model",
    url=_URL_MM,
    quote="v = dp/dt = Vmax a/(Km + a) = kcat e0 a/(Km + a) … kcat, known as the turnover number or catalytic constant, "
    "normally expressed in s⁻¹, is the limiting number of substrate molecules converted to product per enzyme molecule "
    "per unit of time.",
)
_STEADY = Source(
    cite="Wikipedia, “Michaelis–Menten kinetics”, §Steady-state approximation",
    url=_URL_MM,
    quote="They assumed that the concentration of the intermediate complex does not change on the time scale over which "
    "product formation is measured. This assumption means that k+1 e a = k−1 x + kcat x = (k−1 + kcat)x. … "
    "Km = (k−1 + kcat)/k+1",
)
_FEW = Source(
    cite=f"{_CITE_1913}, §Historical Perspective",
    url=_URL_1913,
    quote="They reasoned that because the concentration of enzyme was negligible relative to the concentration of "
    "substrate, the rate of change in the concentration of the enzyme-substrate complex, “except for the first instant "
    "of the reaction,” must also be negligible compare with the rates of change in the concentrations of substrate and "
    "product.",
)
_TABLE = Source(
    cite=f"{_CITE_1913}, Table 1",
    url=_URL_1913,
    quote="Sucrose = 83 mM: Time (m) 49.5, 90.0, 125.0, 151.0, 208.0; [P]/[S0] 0.352, 0.575, 0.690, 0.766, 0.900; Const "
    "0.0482, 0.0447, 0.0460, 0.0456, 0.0486. … Const mean value = 0.0454/m",
)
_SCATTER = Source(
    cite=f"{_CITE_1913}, §Product Inhibition and the Integrated Rate Equation",
    url=_URL_1913,
    quote="Their data fitting provided an average value of C/KS = 0.0454 ± 0.0032 m−1",
)

#: The sources' numbers, written out again by hand.
_KS = 16.7
_KF = 58.8
_COUNT_S = 2000.0


def _setting(sugar_mm: float, helpers: float = 12.0, fructose_mm: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the sugar, the helpers and the fructose."""
    return {"sugar_mm": sugar_mm, "helpers": helpers, "fructose_mm": fructose_mm}


def _counted() -> float:
    """Pieces a helper and second, 24 helpers counted for 2000 s of the picture."""
    bench = engine.Bench(sugar_mm=_KS, helpers=24)
    end = engine.advance(bench, engine.begin(bench, engine.EXHIBIT_SEED), _COUNT_S)
    return end.split / (24 * _COUNT_S)


def _piece_s() -> float:
    f = engine.figures(engine.Bench(sugar_mm=4.0))
    return f.work_s + f.wait_s


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="",
        # At S = K_m the law is S/(2S): a half.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Bench(sugar_mm=_KS)).busy,
        # Rounding only.
        tolerance=1e-12,
        sources=(_HALF, _CONSTANTS),
        setting=_setting(_KS),
    ),
    Case(
        key="rival",
        unit="",
        # 16.7/(16.7 + 16.7·(1 + 58.8/58.8)) = 1/3; without the fructose it was 1/2.
        expected=lambda: _KS / (_KS + _KS * (1 + _KF / _KF)),
        measured=lambda: engine.figures(engine.Bench(sugar_mm=_KS, fructose_mm=_KF)).busy,
        tolerance=1e-12,
        sources=(_RIVALS, _CONSTANTS, _ONLY_KM),
        setting=_setting(_KS, fructose_mm=_KF),
    ),
    Case(
        key="turned",
        unit="s",
        # 1 + 16.7/4 = 5.175 seconds a piece: one with it in hand, 4.175 without.
        expected=lambda: 1 + _KS / 4.0,
        measured=_piece_s,
        tolerance=1e-12,
        sources=(_TURNED, _CONSTANTS),
        setting=_setting(4.0),
    ),
    Case(
        key="counted",
        unit="1/s",
        expected=lambda: _KS / (_KS + _KS),
        measured=_counted,
        # Some 24,000 pieces by chance: ±1/√24000 = 0.65 %, three times that.
        tolerance=0.02,
        sources=(_LAW, _CONSTANTS),
        setting=_setting(_KS, helpers=24.0),
    ),
    Case(
        key="scarce",
        unit="",
        expected=lambda: _KS / (_KS + _KS),
        measured=lambda: engine.full_equations(_KS, _KS / 1000),
        # Until its places are filled the enzyme has taken just under two thousandths of the sugar: three are allowed.
        tolerance=0.003,
        sources=(_STEADY, _FEW),
        derived=True,
        setting=_setting(_KS),
    ),
    Case(
        key="middle",
        unit="min",
        # The third of the five readings of the third of the five jars: 69.0 % split after 125 minutes.
        expected=lambda: 125.0,
        measured=lambda: engine.jar_minutes(83.0, 0.690),
        # The scatter of their constant from reading to reading: 0.0032/0.0454 = 7.0 %.
        tolerance=0.07,
        sources=(_TABLE, _SCATTER, _RIVALS),
        setting=_setting(83.0),
    ),
)
