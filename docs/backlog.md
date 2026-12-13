# EGE Golf – Backlog

## P0 – Technische Basis (zuerst)
- [x] Automatisierte Backend-Bereitstellung aus GitHub, ohne dauerhaft laufenden Rechner; autorisierte Bereitstellung auf bestehende Web-App, Geheimnisse niemals im Repository.
- [ ] Automatisierte Tests und kontrollierte Releases, Rollback dokumentieren.
- [ ] Versionsanzeige, konsistente Cache-Versionen, Diagnose und sichere Behandlung unklarer Speichervorgänge.
- [ ] Ladezustand ohne falsche Offline-Warnung, optional zuletzt bestätigte Daten anzeigen (als veraltet markieren, keine Offline-Schreibvorgänge).
- [ ] Geräteübergreifende Tests auf iPhone und Desktop.
- [ ] Admin-Oberfläche für Spieler, Regeln und Backups; Regelversionen und historische Wertung fachlich klären.

## Beschlossene Architektur – saisonabhängige Wertung (Variante B)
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
