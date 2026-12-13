# Installation v0.1

1. Code.gs aus diesem Ordner vollständig in den Apps-Script-Editor übernehmen.
2. Unter Dienste (+) Google Sheets API, v4, Bezeichner Sheets hinzufügen. Standard-GCP-Projekt beibehalten.
3. Script Properties: SPREADSHEET_ID, BACKUP_FOLDER_ID, ADMIN_PASSWORD (mindestens 12 Zeichen). Keine Werte in Git speichern.
4. Speichern und testSetup ausführen; anschließend testBackup ausführen. Google kann zusätzliche Drive-Schreibrechte verlangen. TestBackup legt eine private JSON-Datei an, verändert keine Tabellen.
5. Vor öffentlicher Bereitstellung weitere Schreib-, Restore-, Passwort- und Parallelitätstests durchführen. Web-App später als Eigentümer ausführen und Zugriff Jeder wählen; keine öffentliche Freigabe der Tabelle oder Backup-Dateien.

## API
GET liefert {ok,revision,activeRuleVersion,rules,players,days}. POST als text/plain mit JSON-Body. Mutationen brauchen expectedRevision aus letzter List-Antwort. saveDay: day={id,date,course,mode,players:[{playerId,brutto,vorgabe,birdie,eagle,ass,lady,vierputt,strafe}],specials:[{name,winner}]}; winner ist Spieler-ID oder leer. deleteDay: id. updateRules: rules (vollständiges Regelobjekt), updatePlayers: players (vollständige Liste aus id,name,active), listBackups, restoreBackup: backupId. Admin-Aktionen benötigen adminPassword im Body, niemals in URL oder localStorage. Fehlerantworten enthalten ok:false. Nach unklarem Fehler neu laden, nicht blind erneut schreiben.

## Grenzen
Noch nicht in Google ausgeführt oder öffentlich bereitgestellt. Candidate-Snapshots können bei fehlgeschlagenem Tabellencommit bestehen bleiben; nicht als bestätigten Stand behandeln. Nachher-Snapshot enthält Nutzdaten, aber nicht seinen eigenen Audit-Eintrag. Wiederherstellung erhält aktuelles Audit-Protokoll und erhöht Revision. Rate-Limit ist global und kein Schutz vor gezieltem Ausfall; Cache-basierte Admin-Sperre ist nur ergänzend. Öffentliche normale Schreiboperationen bleiben bewusst ohne Authentifizierung. Browser-CORS, Quoten und Fehlerfälle im Gesamtsystem testen. Historische Regelversionen werden je Spieltag beibehalten; saisonweite BEST_N-Änderungen sind noch fachlich zu spezifizieren.
