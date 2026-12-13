# EGE Golf – Version 1.0

Eigenständiger Neubau; Originaldateien dienen als fachliche Referenz, nicht als Deployment. Keine Verbindung zum System des Kollegen.

## Bedienung
- Öffentliche Web-App ohne Anmeldung oder Benutzerkonten; jeder mit Link kann lesen, Spieltage anlegen, bearbeiten und löschen.
- Einstellungen, Spieler- und Regeländerungen sowie Wiederherstellung nur mit serverseitig geprüftem Admin-Passwort. Kein Passwort im Frontend oder Repository.
- Mobile Oberfläche: Gesamtwertung, Spieltage, Eingabe, Statistik, Regeln.

## Wertung (Referenz)
- Beste acht Spieltage je Spieler; Brutto bzw. Netto = Brutto minus Vorgabe, weniger Schläge gewinnen.
- Platzpunkte für 2/3/4/5 Teilnehmer: 6/2; 6/2/0; 6/4/2/0; 6/5/3/2/0. Gleichstände mitteln belegte Plätze.
- Zwei Sonderwertungen, je 2 Punkte ab drei Teilnehmern, standardmäßig Teil der streichbaren Spieltagspunkte.
- Birdie +2, Eagle +6, Hole-in-One +20, Lady/Vierputt/sonstige Strafe je -2; diese zählen immer.
- Saisonwertung und Statistiken; bestehende Ergebnisse nur nach gesonderter Migration.

## Technik
GitHub Pages für statisches Frontend; Google Apps Script für API; eine private Google-Tabelle; private Drive-Backups. Kein eigener Server, kein Cloudflare, keine zusätzliche Datenbank. Keine Geheimnisse, personenbezogenen Ergebnisdaten oder Produktions-IDs im öffentlichen Repository.

## Sicherung und Betrieb
Vor jeder Mutation vollständige Sicherung; bei fehlgeschlagenem Backup keine Mutation. Nach jeder erfolgreichen Mutation neuer Snapshot; Fehler dabei sichtbar machen und vorherigen Stand erhalten. Admin-geschützte Wiederherstellung mit vorherigem Backup. Schreibzugriffe sperren/serialisieren, Versionskonflikte prüfen, Eingaben validieren und Missbrauch begrenzen. Öffentliche API bedeutet bewusst öffentliche Lese- und normale Schreibrechte; Link ist kein Zugriffsschutz. Externe Offline-Sicherung empfohlen.

## Abnahme
Wertungsparität anhand Referenzfällen, parallele Änderungen, Backup/Restore, Admin-Schutz, Mobilansicht, zwei Geräte. Erst dann Veröffentlichung. Keine echten Daten als öffentliche Testfixtures.
