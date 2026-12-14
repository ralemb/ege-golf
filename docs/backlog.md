# EGE Golf – Backlog

## P0 – Technische Basis (zuerst)
- [x] Automatisierte Backend-Bereitstellung aus GitHub, ohne dauerhaft laufenden Rechner; autorisierte Bereitstellung auf bestehende Web-App, Geheimnisse niemals im Repository.
- [ ] Automatisierte Tests und kontrollierte Releases, Rollback dokumentieren.
- [ ] Versionsanzeige, konsistente Cache-Versionen, Diagnose und sichere Behandlung unklarer Speichervorgänge.
- [ ] Ladezustand ohne falsche Offline-Warnung, optional zuletzt bestätigte Daten anzeigen (als veraltet markieren, keine Offline-Schreibvorgänge).
- [ ] Geräteübergreifende Tests auf iPhone und Desktop.
- [ ] Admin-Oberfläche für Spieler und Backups testen; gemeinsame Wertungsregeln bis Ende 2027 festlegen.

## Aktuelle Priorität – Testsaison 2026, erste offizielle Saison 2027
- 2026 bleibt als Testbereich mit Beispieldaten erhalten; keine Übernahme dieser Ergebnisse in die Jahreswertung 2027.
- 2027 ist die erste offizielle Saison. Die jetzt gemeinsam definierten Wertungsregeln gelten mindestens bis Ende 2027.
- Saisonabhängige Regelverwaltung (Variante B) ist zurückgestellt; keine Freischaltung oder Migration jetzt erforderlich. Technische Vorbereitung bleibt erhalten.

## Spätere Erweiterung – saisonabhängige Wertung (Variante B)
- Jede Saison besitzt eine eigene Regelkonfiguration; neue Saisons übernehmen standardmäßig die Regeln der vorherigen Saison.
- Änderungen an den Regeln einer Saison gelten rückwirkend für alle Spieltage dieser Saison, nicht für andere Jahre. Vor dem Speichern ist dieser Effekt ausdrücklich anzuzeigen.
- Rohdaten bleiben unverändert; Jahreswertung, Spieltagswertung, Statistik und späterer Simulator verwenden dieselbe saisonabhängige Berechnungslogik.
- Regeländerungen nur mit Admin-Passwort, Revisionsprüfung und automatischer Sicherung. Bestehende Daten ohne Saisonzuordnung behalten ihre bisherige v1-Wertung bei der Migration.
- Technische Umsetzung und Migration erst mit Tests für getrennte Jahre, Streichergebnisse, Bearbeitung alter Spieltage und neue Saisons freigeben. Noch nicht implementiert.

## P1 – Golf-Funktionen (Ideen, noch nicht spezifiziert)
- Live-Tabelle / Was-wäre-wenn-Simulator: hypothetische Ergebnisse eines verbleibenden Spieltags eingeben; neue Gesamtwertung, mögliche Führungswechsel und notwendige Ergebnisse zum Überholen anzeigen. Beste-N-Regel, individuelle Streichergebnisse, Gleichstände, Sonderwertungen sowie stets zählende Bonus-/Maluspunkte berücksichtigen. Keine Speicherung hypothetischer Ergebnisse in echten Spielständen. Fachliche Details separat abstimmen.
- Golfplätze und Heimatplatz hinterlegen.
- 9- und 18-Loch-Runden unterscheiden, insbesondere am Heimatplatz.
- Spielvorgaben automatisch und platz-/rundenabhängig berechnen; genaue Regeln, Abschläge, Course Rating, Slope, Par und Handicap-Eingaben vor Umsetzung klären.
- Punktewertungen und Regeln erweitern; zusätzliche kleine Tabelle und Statistiken nach konkretem Wunsch.
- Mobile Bedienung und Design gezielt verbessern, bestehendes Look & Feel als Ausgangspunkt.

Keine fachliche Regeländerung ohne Abstimmung. Normale Bedienung ohne Login, administrative Änderungen serverseitig geschützt. Keine Verbindung zum ursprünglichen Projekt.

## Spieltag – Bedienung und EGE-Reise (14.12.2026)
- [x] Drei feste Heimatplatz-Favoriten VGR 18, VGR 1–9, VGR 10–18; übrige aktive Plätze per Dropdown und Freitext weiterhin möglich.
- Festlegung: Die drei VGR-Favoriten bleiben fest hinterlegt. Keine frei konfigurierbaren Spitznamen/Favoriten und keine zusätzliche Fremdplatzverwaltung geplant. Fremdplätze bei Bedarf über die vorhandene Golfplatzverwaltung manuell hinzufügen und anschließend bei Bedarf deaktivieren, damit historische Spieltage erhalten bleiben.
- [x] Eindeutige Brutto-/Netto-Auswahl mit Farbe und Haken.
- [x] Spielerauswahl im 2×2-Raster, aufsteigend nach HCPI; Ergebniseingabe in identischer Reihenfolge. Fehlende HCPI zuletzt.
- [ ] EGE-Reise: eigener Menüpunkt, vier Runden auf vier anderen Plätzen, separate Reisewertung, gemeinsame Datenbank. Erfassungsweg, Punktegewichtung, Jahreswertung und Sonderregeln noch abstimmen; keine Regeländerung vor Freigabe.
- [ ] Mobilen Praxistest der neuen Eingabemaske durchführen.

## Optionale Erweiterung – Spaßrunde / Bonus- und Malusrunde ohne Score
- [ ] Zusätzlicher Rundentyp (Arbeitstitel „Nur Bonus/Malus“) für Spaßrunden oder alternative Spielformen ohne gewerteten Score. Teilnahme, Datum, gegebenenfalls Golfplatz und Bonus-/Malus-Ereignisse dauerhaft in der gemeinsamen Datenbank speichern; keine Brutto-/Netto-Schläge oder Platzierung erforderlich.
- Keine Platzierungspunkte, keine Berücksichtigung in den besten acht Runden, keine Streichergebnisse und keine Anrechnung als regulärer Wertungsspieltag (auch nicht bei Rundenzahl, Siegen oder Score-Statistiken). Nur die freigegebenen Bonus-/Maluspunkte fließen in die Jahreswertung ein; Birdies und weitere relevante Ereignisse für Birdie-Bälle berücksichtigen, sofern beschlossen.
- Offene Entscheidungen vor Umsetzung: Einführung ab Saison 2027 oder später, genaue erlaubte Ereignisse (inklusive möglicher Nearest-/Longest-Wertung), Behandlung in Birdie-Bälle und sonstigen Statistiken, Darstellung/Erfassung und nachträgliche Bearbeitung. Keine Aktivierung oder Änderung der bestehenden Wertung ohne ausdrückliche Abstimmung.
- Technisch als eigenständigen Rundentyp konzipieren, nicht als fiktiven Score oder normalen Spieltag mit null Schlägen; bestehende historische Wertungen unverändert lassen. Tests für Jahreswertung, Beste-8-Auswahl, Rundenzählung und Speicherung vor Freigabe.

## Stechen und Testlabor (14.12.2026)
- Tagessieg bei Schlaggleichheit (Brutto bzw. Netto entsprechend Spielform): Stechen unter allen Erstplatzierten (2–4); Gewinner explizit auswählen, Schlagzahlen unverändert. Gewinner erhält volle Erstplatzpunkte, übrige Schlaggleiche teilen die verbleibenden Platzpunkte. Andere Gleichstände teilen Platzpunkte wie bisher.
- Stechgewinner dauerhaft per Spieler-ID speichern und serverseitig gegen die schlaggleichen Erstplatzierten validieren; bei Änderung der Ergebnisse erneut prüfen. Historische Testtage ohne Stechgewinner nicht stillschweigend einem Sieger zuordnen.
- Separates Testlabor ohne produktive Schreibvorgänge; 2027 bleibt erste offizielle Saison. Szenarien für 2–4 Teilnehmer, Gleichstand um Sieg und übrige Plätze, Punkteerhaltung und Siegerstatistik testen. Noch nicht implementiert.
