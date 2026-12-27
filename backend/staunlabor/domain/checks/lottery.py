"""Six numbers and a lucky one, checked: the jackpot's odds, those of five right numbers with the lucky one and of any prize
at all, against German Wikipedia's table; what ranks 3 to 8 bring back of the stake, against the share Swisslos's rules set
aside for them; the average wait in years and the chance within sixty years (derived).

The task's title, "six out of forty-five", is the game of 1986 to 2012: since 12 January 2013 it is six out of 42 and one
lucky number out of six. The rules (version 3.6) and Swisslos's page with the average prizes were read on 2026-12-25; German
Wikipedia's table still has CHF 5000 for the third rank where Swisslos now says 10 000, so only its odds are taken.

Nothing here draws: what is measured are the engine's odds, chances and mean win, which the page shows. The expected values
are worked out from the sources by hand, never by the engine's binomials.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lottery_odds as engine

_URL_DE = "https://de.wikipedia.org/wiki/Lotto"
_CITE_DE = "Wikipedia (de), “Lotto”, §6 aus 42 plus 1 aus 6 in der Schweiz"
_URL_RULES = "https://static.swisslos.ch/media/de/swisslos/teilnahmebedingungen/swiss-lotto-spielregeln-und-teilnahmebedingungen.pdf"

_FORMULA = Source(
    cite="Swisslos, “Swiss Lotto” (Spielregeln und Teilnahmebedingungen), Version 3.6, Art. 2",
    url=_URL_RULES,
    quote="Die Gewinnkombination (nachfolgend „Gewinnzahlen“) wird einerseits durch Ziehung von sechs Zahlen, deren "
    "Ziehungsreihenfolge ohne Belang ist, aus den 42 Zahlen des Feldes A und andererseits von einer Zahl aus den sechs "
    "Zahlen des Feldes B bestimmt.",
)
_TWICE = Source(
    cite="Swisslos, “Swiss Lotto”, Version 3.6, Art. 9.2",
    url=_URL_RULES,
    quote="Die Ziehungen finden in der Regel zweimal wöchentlich und zwar am Mittwoch - und am Samstagabend unter "
    "notarieller oder behördlicher Kontrolle statt.",
)
_SHARES = Source(
    cite="Swisslos, “Swiss Lotto”, Version 3.6, Art. 6.1, 10.1 and 11.1 (the table's column “Alimentierung (in % des "
    "Einsatzes)”)",
    url=_URL_RULES,
    quote="Der Spieleinsatz für die Teilnahme am Swiss Lotto wird auf der Basis von CHF 2.50 pro Tipp und Ziehung "
    "berechnet. … Grundsätzlich gelangen 54,5 Prozent der … Spieleinsätze … als Gewinne an die Teilnehmer … zur "
    "Verteilung … [Gewinnrang 1 und 2:] 30.50% … [Gewinnrang 3 bis 8:] 24.00% … Summe 54.50%",
)
_PRIZES = Source(
    cite="Swisslos, “Swiss Lotto kurz erklärt”",
    url="https://www.swisslos.ch/de/swisslotto/information/spielanleitung/swisslotto_game_system/swiss-lotto-kurz-erkl%C3%A4rt.html",
    quote="GEWINNRANG ANZAHL RICHTIGE ZAHLEN RICHTIGE GLÜCKSZAHL DURCHSCHNITTLICH ERWARTETER GEWINN … 3. 5 1 CHF "
    "10'000.- 4. 5 0 CHF 1'000.- 5. 4 1 CHF 150.- 6. 4 0 CHF 75.- 7. 3 1 CHF 25.- 8. 3 0 CHF 10.-",
)
_JACKPOT = Source(cite=_CITE_DE, url=_URL_DE, quote="Gewinnchance 1 zu … | I | 6 Richtige und Glückszahl | 31.474.716")
_FIVE = Source(cite=_CITE_DE, url=_URL_DE, quote="Gewinnchance 1 zu … | III | 5 Richtige und Glückszahl | 145.716,28")
_ANY = Source(cite=_CITE_DE, url=_URL_DE, quote="Gewinnchance 1 zu … | Klassen I-VIII | 34,41")
_MATCHES = Source(
    cite="Wikipedia, “Lottery mathematics”, §Single pool of balls",
    url="https://en.wikipedia.org/wiki/Lottery_mathematics",
    quote="there are (T choose M) ways to have M of them come from the T on the lottery ticket and (P−T choose W−M) ways "
    "to have W − M of them come from the set of P − T not mentioned on the lottery ticket.",
)

#: The sources' numbers, written out again by hand.
_N = 42 * 41 * 40 * 39 * 38 * 37 / 720 * 6
_DRAWS_60 = 60 * 2 * 52


def _setting(numbers: str = "3 12 17 26 34 41", lucky: int = 5, years: int = 1) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the marks, played for some years at once from one seed."""
    return {"numbers": numbers, "lucky": lucky, "years": years, "seed": 2349}


def _back() -> float:
    """The engine's mean win of ranks 3 to 8, as a share of the stake, over a year."""
    tip = engine.Tip()
    shown = engine.figures(engine.advance(tip, engine.fresh(tip), engine.DRAWS_A_YEAR))
    return shown.expected_chf / shown.staked_chf


def _jackpot_by(draws: int) -> float:
    """The engine's chance after ``draws`` draws of its own page."""
    tip = engine.Tip()
    return engine.figures(engine.advance(tip, engine.fresh(tip), draws)).jackpot_chance


CASES: tuple[Case, ...] = (
    Case(
        key="jackpot",
        unit="",
        expected=lambda: 31_474_716.0,
        measured=lambda: engine.odds()[0],
        # A whole number on both sides.
        tolerance=1e-12,
        sources=(_JACKPOT, _FORMULA),
        setting=_setting(years=1000),
    ),
    Case(
        key="five",
        unit="",
        expected=lambda: 145_716.28,
        measured=lambda: engine.odds()[2],
        # The table's two decimals.
        tolerance=5e-8,
        sources=(_FIVE, _MATCHES),
        setting=_setting(years=100),
    ),
    Case(
        key="any",
        unit="",
        expected=lambda: 34.41,
        measured=lambda: engine.at_least(3),
        # The table's two decimals: half a hundredth of 34.41.
        tolerance=1.5e-4,
        sources=(_ANY,),
        setting=_setting("1 2 3 4 5 6", 1),
    ),
    Case(
        key="back",
        unit="",
        expected=lambda: 0.24,
        measured=_back,
        # Swisslos rounds its average prizes to 10, 25, 75 …; they come to 24.03 %.
        tolerance=0.002,
        sources=(_SHARES, _PRIZES),
        setting=_setting(years=10),
    ),
    Case(
        key="wait",
        unit="a",
        # 31 474 716 draws at 2 · 52 a year: 302 641.5 years.
        expected=lambda: _N / (2 * 52),
        measured=lambda: engine.odds()[0] / engine.DRAWS_A_YEAR,
        tolerance=1e-12,
        sources=(_FORMULA, _TWICE),
        derived=True,
        setting=_setting(years=10_000),
    ),
    Case(
        key="sixty",
        unit="",
        # The first jackpot at the 1st, 2nd, … 6240th draw, added up: 0.000198.
        expected=lambda: math.fsum((1 - 1 / _N) ** j / _N for j in range(_DRAWS_60)),
        measured=lambda: _jackpot_by(_DRAWS_60),
        # Two ways to the same number: rounding only.
        tolerance=1e-9,
        sources=(_FORMULA, _TWICE),
        derived=True,
        setting=_setting(years=60),
    ),
)
