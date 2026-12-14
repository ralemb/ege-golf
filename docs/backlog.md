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

## EGE-Reise – konkretisierte Anforderungen (14.12.2026)
- Eigener prominenter Menüpunkt, saisonbezogen; in der Regel vier 18-Loch-Runden auf vier verschiedenen Golfplätzen.
- Reisevorbereitung direkt im Reisebereich: vier geplante Plätze auswählen bzw. über bestehende geschützte Golfplatzverwaltung anlegen, Par/CR/Slope (Herren Gelb), Datum je Runde. Gemeinsame Speicherung, keine doppelte Platzpflege.
- Zwei unabhängige Pokalwertungen: Summe der tatsächlichen Brutto-Schläge und Summe der Netto-Schläge (Brutto minus gespeicherte Spielvorgabe je Runde), aufsteigend, Tageswerte und Gesamtstand. Keine Platzierungs-, Sonder-, Bonus- oder Maluspunkte für die Pokale. Zwischenstände nach abgeschlossenen Runden; fehlende Ergebnisse nicht als null werten. Gleichstand und Teilnahme bei unvollständiger Reise noch abstimmen.
- Einmalige Erfassung je Reiserunde mit bestehender Spieltagsmaske, Brutto, HCPI/Spielvorgabe, Nearest/Longest, Bonus/Malus und Stechen entsprechend Jahres-Matchmodus. Stabile Reise-/Rundenzuordnung, keine Doppelzählung, historische Platz- und Handicap-Snapshots erhalten. Bearbeitung und Löschung synchron in Reise und Jahreswertung.
- Alle vier Reiserunden gehen als einzelne Spieltage in die Jahreswertung ein. Major-Faktor 1,5 ausschließlich für Platzierungspunkte (9/6/3/0 bei vier Spielern) ist ein Vorschlag, noch nicht beschlossen. Keine Aktivierung vor Freigabe. Behandlung Best 8, Jahres-Matchmodus (Brutto/Netto) und Pokalstechen abschließend abstimmen.
- 2026 Testreise, 2027 erste offizielle Reise. Backend-Schema, Backups, Revisionen, Prüfung von Rundenzuordnungen und Regressionstests vor Veröffentlichung. Keine Produktivdaten ändern, bevor die Umsetzung geprüft ist.
- Saisonvergleich nach erster echter Saison: Best 8 / 10 / alle, Anteil gezählter 2er-/3er-/4er-Matches und Zusatzpunkte; Rohdaten unverändert.

## EGE-Reise – verbindlich bestätigte Regeln
- Jahres-Matches immer Netto; Major-Faktor 1,5 nur auf Platzierungspunkte (bei vier Spielern 9/6/3/0); Sonderpunkte, Bonus/Malus unverändert. Best 8 bleibt wirksam.
- Standard vier 18-Loch-Runden, Anzahl flexibel; alle vier Teilnehmer vorausgewählt, veränderbar. Reise-HCPI je Teilnehmer vor Beginn festschreiben, je Platz eigene Spielvorgabe.
- Pokale aus Schlag-Summen, keine Punkte; nur Teilnehmer mit allen geplanten Runden sind pokalberechtigt. Absolvierte Runden zählen auch bei unvollständiger Reise zur Jahreswertung.
- Brutto-Pokal zuerst vergeben; dessen Gewinner bleibt in der Netto-Tabelle sichtbar, ist jedoch vom Netto-Pokal ausgeschlossen. Bei Gleichstand der jeweils pokalberechtigten Führenden manuelles Stechen. Keine künstliche Änderung der Schlagzahlen.
- Historische Pokalsieger später separat nachlieferbar; keine fiktiven Runden erzeugen.
- Offene technische Randfälle: abgesagte Runden aus Planung entfernen nur ohne gespeichertes Ergebnis; bei Ergebnisänderungen gespeicherte Pokalentscheidung erneut validieren. Major-Faktor auch bei kleineren Reisematches als vorläufige Implementierungsannahme auf jeweilige Platzierungspunkte anwenden.

## EGE-Ruhmeshalle – historisches Archiv (Konzept, 14.12.2026)
- Eigenständiger, dezenter Menüpunkt neben EGE-Reise; jahresübergreifendes Archiv sowohl der Reisen als auch regulärer EGE-Jahre, nicht nur der Reisen. Vorgeschlagene Bereiche: Reisechronik, Jahreschronik, ewige Statistiken, besondere Meilensteine.
- Historische Reisen: originale Brutto-Wertung und Netto-Stableford-Punkte samt tatsächlichen Pokalsiegern und verfügbaren Runden-/Ereignisdaten übernehmen. Ab 2027 Netto-Zählspiel; unterschiedliche Wertungsarten ausdrücklich kennzeichnen, keine Umrechnung von Stableford in Netto-Schläge und keine direkte Vermischung inkompatibler Score-Rekorde.
- Historische reguläre Jahre: dokumentierte Jahresaggregate (Runden, Birdies, Eagles, Ladies usw.), tatsächliche Birdie-Bälle-Sieger einschließlich geteilter Siege, keine rückwirkend konstruierten Jahressieger. Offizielle Jahreswertung ab 2027. Nearest/Longest erst seit Einführung; fehlende Werte als unbekannt, nicht null, ausweisen. Historische Regeln und Quellen je Jahr kennzeichnen, soweit bekannt.
- Meilensteine: Ramon berichtet ein Hole-in-One; Datum, Platz, Loch, Reisebezug noch offen. Später anhand Nutzerangaben ergänzen, nicht erfinden.
- Historische Daten separat speichern, nicht in produktive Spieltage oder Best 8 importieren. Ewige Statistiken mit dokumentierter Abdeckung und ohne Doppelzählung von Reiseereignissen, die bereits in Jahresaggregaten enthalten sein könnten. Testjahr 2026 nicht als offizielle App-Ergebnisse importieren; echte historische 2026-Daten separat zulässig.
- Importformat erst nach Sichtung der Originaldaten festlegen. Historische Sieger, Daten und Detailgrad nicht voraussetzen. Keine historischen Daten bisher importiert.
- Golfplätze: unabhängig auswählbare Kennzeichnungen reguläre Spieltage/EGE-Reise vorgeschlagen; in beiden Menüs ausgeblendete Plätze bleiben für historische Referenzen erhalten. Umsetzung noch offen.

## Historische Reisechronik – bestätigte Ergänzungen
- Reisenamen: 2022 Bremen, 2023 Dänemark, 2024 OWL, 2025 Dänemark, 2026 OWL, 2027 Dänemark (geplant).
- Vorläufig vom Nutzer bestätigte historische Brutto-/Netto-Pokalsieger: 2022 Ramon/Claus, 2023 Ramon/Claus, 2024 Ralf/Claus, 2025 Ramon/Ralf, 2026 Ramon/Claus; später korrigierbar.
- Hole-in-One Ramon: 14.08.2023, Bahn 12, Vestischer Golfclub Recklinghausen (Schreibweise aus Kontext normalisiert), Zeuge Claus Ackfeld. Nicht als neue Wertungsrunde importieren.
- 2025 Dänemark: geplante Finalrunde Benniksgaard ausgefallen, vierte Runde ausnahmsweise im GC Mülheim nachgeholt. Raw Data Mülheim ist korrekt. Historische Stableford-Wertung beibehalten.
- Künftige Ausfälle: bei Ausfall einer der ersten drei Runden wird die Reise voraussichtlich verkürzt; Nachholung einer Finalrunde bleibt möglich. Keine automatische Löschung, Reiseplanung bewusst anpassen, Pokalberechtigung auf tatsächlich gewertete geplante Runden beziehen.
- Historische Rohdaten aus Dreiball.pdf noch nicht importiert; Originalwerte und Summen vor Import prüfen. Reisechronik im Vordergrund. Menüicons: goldene Linien-Symbole Pokal und Säulentempel, gleich groß.

## EGE-Reise 2027 – Dänemark, vorläufige Planung
- 27.05.2027 Sønderborg Golfklub, Gundstrup 18 Loch, Herren 58, Par 72, CR 71.1, Slope 127 (DGU HR-58.pdf).
- 28.05.2027 Ærø Golfklub, Herren Gelb, 18 Loch, Par 72, CR 71.2, Slope 129, 5737 m (Golfshot-Screenshot, Par Nutzerangabe).
- 29.05.2027 Aabenraa Golfklub, Herren Gelb, 18 Loch, Par 71, CR 70.9, Slope 125, 5685 m (Golfshot-Screenshot, Par Nutzerangabe).
- 30.05.2027 Benniksgaard Golf Club, Herren 55 (Gelb, bestätigt), 18 Loch, Par 72, CR 70.7, Slope 126, 5554 m (Golfshot-Screenshot, Par Nutzerangabe).
- Termine 29./30. Mai vorläufig angenommen statt ursprünglich 29./30. Juni; vor finaler Planung prüfen.
- Alle Ratings vorläufig, aktuelle Scorekarten/Ratingtabellen vor Reisebeginn anfragen und bestätigen. HCPI erst vor Reisebeginn endgültig festlegen; gespeicherte Runden unverändert lassen. Reiseplätze separat kennzeichnen. Planung muss Reihenfolge, Daten, Plätze und Rundenzahl flexibel ändern können. Ratingprüfung kenntlich machen. Major-Spieltag in normaler Spieltagsübersicht dezent goldfarben mit Pokalsymbol markieren.
- Keine Änderung an produktiver Datenbank durch diese Dokumentation.
