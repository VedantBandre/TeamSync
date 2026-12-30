export const messages = {
  // Connection and session failures.
  "Something went wrong. Please try again.":
    "Etwas ist schiefgelaufen. Versuche es erneut.",
  "The server returned an unexpected response.":
    "Der Server hat eine unerwartete Antwort gesendet.",
  "The server is unavailable. Please try again.":
    "Der Server ist nicht erreichbar. Versuche es erneut.",
  "Request cancelled": "Anfrage abgebrochen",
  "The server took too long to respond. Try again. If you were saving, refresh first to check whether it was saved.":
    "Der Server hat nicht rechtzeitig geantwortet. Versuche es erneut. Wenn du gerade gespeichert hast, lade die Seite vorher neu und prüfe, ob deine Änderungen übernommen wurden.",
  "Could not connect. Check your connection and try again.":
    "Die Verbindung ist fehlgeschlagen. Prüfe deine Internetverbindung und versuche es erneut.",
  "Please sign in again.": "Bitte melde dich erneut an.",
  "Your session has changed. Please sign in again.":
    "Deine Sitzung hat sich geändert. Bitte melde dich erneut an.",
  "Your session has changed.": "Deine Sitzung hat sich geändert.",
  "This session has ended. Please sign in again.":
    "Deine Sitzung ist beendet. Bitte melde dich erneut an.",
  "Unable to sign in with these credentials.":
    "Die Anmeldung mit diesen Zugangsdaten ist fehlgeschlagen.",
  "The server returned an unexpected task response. Please try again.":
    "Der Server hat unerwartete Aufgabendaten gesendet. Versuche es erneut.",

  // Profile, demo access and account recovery.
  "Choose a valid JPEG, PNG, or WebP photo under 2 MB and 16 megapixels.":
    "Wähle ein gültiges JPEG-, PNG- oder WebP-Bild mit höchstens 2 MB und 16 Megapixeln.",
  "This feature requires a registered account.":
    "Für diese Funktion brauchst du ein registriertes Konto.",
  "Demo changes can be up to 8 KB per request.":
    "In der Demo kannst du pro Anfrage höchstens 8 KB an Änderungen senden.",
  "Email delivery is unavailable. Please try again later.":
    "Der E-Mail-Versand ist derzeit nicht verfügbar. Versuche es später erneut.",
  "Email recovery is not configured for this workspace.":
    "Die Wiederherstellung per E-Mail ist für diesen Arbeitsbereich nicht eingerichtet.",
  "Check your inbox to verify your recovery email.":
    "Prüfe dein Postfach und bestätige deine E-Mail-Adresse zur Wiederherstellung.",
  "This verification link is invalid or expired. Request a new one from My Account.":
    "Dieser Bestätigungslink ist ungültig oder abgelaufen. Fordere unter „Mein Konto“ einen neuen Link an.",
  "This address cannot be used for this account. Choose another recovery email.":
    "Diese Adresse ist für dein Konto nicht verfügbar. Wähle eine andere E-Mail-Adresse zur Wiederherstellung.",
  "If this is a verified recovery email, a reset link will arrive shortly.":
    "Wenn du diese E-Mail-Adresse für die Wiederherstellung bestätigt hast, erhältst du in Kürze einen Link zum Zurücksetzen.",
  "This reset link is invalid or expired. Request a new one.":
    "Dieser Link zum Zurücksetzen ist ungültig oder abgelaufen. Fordere einen neuen Link an.",
  "Passwords must match.": "Die Passwörter müssen übereinstimmen.",
  "Your current password is incorrect.": "Dein aktuelles Passwort ist falsch.",
  "This account has been deleted. Please sign in again.":
    "Dieses Konto wurde gelöscht. Bitte melde dich erneut an.",
  "Type your exact username to confirm.":
    "Gib zur Bestätigung deinen Benutzernamen genau so ein, wie er angezeigt wird.",
  "Promote another admin or delete these teams before deleting your account.":
    "Erteile einem weiteren Mitglied Adminrechte oder lösche diese Teams, bevor du dein Konto löschst.",

  // Django can return several validation errors in one response.
  "A user with that username already exists.":
    "Dieser Benutzername ist bereits vergeben.",
  "Enter a valid username. This value may contain only letters, numbers, and @/./+/-/_ characters.":
    "Gib einen gültigen Benutzernamen ein. Erlaubt sind nur Buchstaben, Zahlen und die Zeichen @ . + - _.",
  "Enter a valid username.": "Gib einen gültigen Benutzernamen ein.",
  "This value may contain only letters, numbers, and @/./+/-/_ characters.":
    "Erlaubt sind nur Buchstaben, Zahlen und die Zeichen @ . + - _.",
  "Enter a valid email address.": "Gib eine gültige E-Mail-Adresse ein.",
  "This password is too short. It must contain at least 8 characters.":
    "Das Passwort ist zu kurz. Es muss mindestens 8 Zeichen enthalten.",
  "This password is too short.": "Das Passwort ist zu kurz.",
  "It must contain at least 8 characters.":
    "Es muss mindestens 8 Zeichen enthalten.",
  "This password is too common.": "Dieses Passwort wird zu häufig verwendet.",
  "This password is entirely numeric.": "Das Passwort besteht nur aus Zahlen.",
  "The password is too similar to the username.":
    "Das Passwort ähnelt deinem Benutzernamen zu sehr.",
  "The password is too similar to the email address.":
    "Das Passwort ähnelt deiner E-Mail-Adresse zu sehr.",
  "The password is too similar to the first name.":
    "Das Passwort ähnelt deinem Vornamen zu sehr.",
  "The password is too similar to the last name.":
    "Das Passwort ähnelt deinem Nachnamen zu sehr.",
  "Null characters are not allowed.": "Nullzeichen sind nicht erlaubt.",
  "This field is required.": "Dieses Feld ist erforderlich.",
  "This field may not be null.": "Gib einen Wert für dieses Feld ein.",
  "This field may not be blank.": "Dieses Feld darf nicht leer sein.",
  "Not a valid string.": "Gib einen gültigen Text ein.",
  "This value does not match the required pattern.":
    "Dieser Wert entspricht nicht dem vorgegebenen Format.",
  "A valid integer is required.": "Gib eine ganze Zahl ein.",
  "A valid number is required.": "Gib eine gültige Zahl ein.",
  "String value too large.": "Der eingegebene Text ist zu lang.",
  "This selection may not be empty.": "Wähle mindestens einen Eintrag aus.",
  "Invalid input.": "Ungültige Eingabe.",
  "Malformed request.": "Die Anfrage hat ein ungültiges Format.",
  "Not found.": "Nicht gefunden.",
  "A server error occurred.": "Ein Serverfehler ist aufgetreten.",
  "Request was throttled.": "Zu viele Anfragen.",
  "You do not have permission to perform this action.":
    "Für diese Aktion fehlt dir die Berechtigung.",
  "Incorrect authentication credentials.": "Die Zugangsdaten sind falsch.",
  "Authentication credentials were not provided.":
    "Melde dich an, um fortzufahren.",

  // Simple JWT.
  "No active account found with the given credentials":
    "Zu diesen Zugangsdaten wurde kein aktives Konto gefunden.",
  "No active account found for the given token.":
    "Für diese Sitzung wurde kein aktives Konto gefunden.",
  "User not found": "Das Konto wurde nicht gefunden.",
  "User is inactive": "Dieses Konto ist nicht aktiv.",
  "The user's password has been changed.": "Das Passwort wurde geändert.",
  "Token is invalid or expired": "Deine Sitzung ist ungültig oder abgelaufen.",
  "Token is invalid": "Deine Sitzung ist ungültig.",
  "Token is expired": "Deine Sitzung ist abgelaufen.",
  "Token is blacklisted": "Deine Sitzung wurde gesperrt.",
  "Given token not valid for any token type": "Das Anmeldetoken ist ungültig.",
  "Token contained no recognizable user identification":
    "Das Anmeldetoken lässt sich keinem Konto zuordnen.",
  "Token has no id": "Dem Anmeldetoken fehlt die Kennung.",
  "Token has no type": "Dem Anmeldetoken fehlt die Typangabe.",
  "Token has wrong type": "Das Anmeldetoken hat den falschen Typ.",
  "Token has no 'exp' claim": "Dem Anmeldetoken fehlt das Ablaufdatum.",
  "Token 'exp' claim has expired": "Das Anmeldetoken ist abgelaufen.",
  "Authorization header must contain two space-delimited values":
    "Die Autorisierungszeile muss zwei durch ein Leerzeichen getrennte Werte enthalten.",
} as const;
