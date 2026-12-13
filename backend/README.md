# Google Apps Script

Hier entsteht das neu entwickelte Backend. Es ist noch nicht bereitgestellt.

Das Script wird unter dem Google-Konto des Projektinhabers eingerichtet. Produktive Spreadsheet-ID, Backup-Ordner-ID und Admin-Geheimnis werden ausschließlich in Script Properties konfiguriert. Keine alten URLs oder Secrets übernehmen. Die Web-App führt öffentliche Spieltagoperationen im Auftrag des Inhabers aus; Admin-Operationen benötigen eine serverseitige Prüfung. Keine öffentliche Freigabe der Tabelle oder Backup-Dateien.

Vor Deployment: Validierung, Sperren, Revisionen, Backup und Wiederherstellung, Missbrauchsschutz, Fehlerfälle und Quoten prüfen. Erst nach Tests den neuen Endpunkt ins Frontend eintragen.
