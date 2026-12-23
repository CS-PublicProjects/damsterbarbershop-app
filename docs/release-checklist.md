# Release-checklist Damster Barbershop-app

Checklist voor de eigenaar en de ontwikkelaar (Yassine) om de app in de App Store en Google Play te krijgen. Vink af wat klaar is.

De repo is publiek: er gaat nooit een geheim in git. Geheimen staan in de GitHub-environment `release` (beveiligd zoals in hoofdstuk 1 staat), lokaal in `secrets/` (staat in `.gitignore`) en in de wachtwoordkluis.

## 1. Accounts (eigenaar)

- [ ] Apple Developer Program als persoon ($99 per jaar). Yassine wordt Admin in App Store Connect.
- [ ] Google Play Console ($25). Maak bij voorkeur een organisatieaccount met een D-U-N-S-nummer (gratis via het KvK-nummer).
- [ ] Wordt het een persoonlijk Play-account? Dan is eerst een gesloten test verplicht: 12 testers gedurende 14 dagen (de eigenaar, Yassine en 10 vaste klanten). Zet die zo vroeg mogelijk klaar.
- [ ] Yassine wordt Admin in de Play Console.
- [ ] Environment `release`: required reviewers = eigenaar of Yassine, deployment branches = alleen `main`. Stel dit in (GitHub → Settings → Environments) vóórdat er secrets in gaan; zonder deze instellingen kan elke branch de release-workflow met de store-secrets starten.

## 2. Apple

- [ ] App ID `nl.damsterbarbershop.app` met de capability Push Notifications.
- [ ] APNs-authenticatiesleutel (.p8): noteer de Key ID en het Team ID. Het bestand gaat naar Firebase (zie 3), niet naar git.
- [ ] Apple Distribution-certificaat (.p12) en een App Store-provisioningprofiel (.mobileprovision), als base64 in de secrets van de environment `release`: `IOS_DIST_CERT_P12_B64`, `IOS_DIST_CERT_PASSWORD`, `IOS_PROFILE_B64`, `IOS_PROFILE_NAME`, `APPLE_TEAM_ID`.
- [ ] App Store Connect API-sleutel (rol App Manager): `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_B64`.
- [ ] App-record "Damster Barbershop" aanmaken: taal Nederlands, SKU `damster-app`.
- [ ] Het numerieke App Store-ID als `IOS_APP_STORE_ID` in de secrets zetten.
- [ ] Lokaal draaien (`fastlane ios beta` buiten CI)? Dan zijn ook `MATCH_KEYCHAIN_NAME` en `MATCH_KEYCHAIN_PASSWORD` nodig (zie `fastlane/.env.example`). In CI zet `setup_ci` de keychain zelf.

## 3. Firebase

- [ ] Een project op naam van de zaak, met de iOS-app en de Android-app `nl.damsterbarbershop.app`.
- [ ] De APNs-sleutel uploaden bij Cloud Messaging.
- [ ] `google-services.json` en `GoogleService-Info.plist` downloaden naar `secrets/` en als base64 in de secrets zetten: `GOOGLE_SERVICES_JSON_B64` en `GOOGLE_SERVICE_INFO_PLIST_B64`.
- [ ] Een releasebuild heeft beide bestanden nodig. De Firebase-plugins (`@react-native-firebase/app` en `/messaging`) komen er alleen bij als beide bestanden bestaan, en de lanes `android internal` en `ios beta` stoppen direct met een foutmelding als er een ontbreekt.
- [ ] Een service-account met de rol "Firebase Cloud Messaging API Admin". Het JSON gaat als `FIREBASE_SERVICE_ACCOUNT_JSON` (base64) naar `app-secrets` in k8s-gitops (gesealed met `platform/sealed-secrets-pub.pem`, PR zonder AI-vermelding).
- [ ] Analytics staat uit.

## 4. Google Play

- [ ] De app aanmaken: standaardtaal nl-NL, gratis.
- [ ] Play App Signing aan.
- [ ] Upload-keystore maken en een back-up buiten git bewaren, bijvoorbeeld in de wachtwoordkluis:
  `keytool -genkeypair -v -keystore secrets/upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
- [ ] Secrets zetten: `ANDROID_UPLOAD_KEYSTORE_B64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`.
- [ ] Een service-account met toegang tot de app (Release manager): het JSON als base64 in `PLAY_SERVICE_ACCOUNT_JSON_B64`.
- [ ] **De eerste AAB handmatig uploaden** naar Interne test, want de Play-API kan dat pas daarna. Daarna leidt de lane de versionCode zelf af uit de tracks (hoogste code + 1).
- [ ] De variabele `PLAY_RELEASE_STATUS` (een variabele van de repo of de environment `release`, geen secret) blijft leeg of `draft` tot de app gepubliceerd is; leeg betekent `draft`. `release.yml` geeft hem door aan de lane; daarna kan hij op `completed`.
- [ ] Let op: `DAMSTER_UPLOAD_STORE_FILE` moet een absoluut pad zijn. De lane zet het zelf vanuit de gedecodeerde keystore; stel je het handmatig in, gebruik dan een absoluut pad.
- [ ] Targetniveau API 36 controleren in het buildrapport.

## 5. API-afhankelijkheden in productie

- [ ] De API-PR met `/api/v1/app/**` is uitgerold.
- [ ] `APP_REVIEW_EMAIL`, `APP_REVIEW_CODE` en `APP_REVIEW_EMPLOYEE_ID` (de verborgen demokapper) staan in `app-secrets`.
- [ ] De app-functies en de stempelkaart staan aan in Instellingen → App.
- [ ] `min_version_*` staat op `1.0.0`.
- [ ] Rooktest tegen de live API: inloggen, boeken met en zonder voorkeur, annuleren, stempelkaart laden.

## 6. Apppictogram en winkelteksten

- [ ] Appicoon: de iconen zijn gemaakt uit het rasterlogo van 594×420 en opgeschaald (`scripts/make-icons.mjs`). Een origineel vectorlogo van de eigenaar heeft de voorkeur. Daarna `scripts/trace-logo.mjs` en `scripts/make-icons.mjs` opnieuw draaien en met het oog controleren.
- [ ] Korte beschrijving Google Play (maximaal 80 tekens): "Boek bij Damster Barbershop in Appingedam en spaar stempels voor gratis knippen." Dit is korter dan de eerste tekst (86 tekens, te lang). Eigenaar keurt goed.
- [ ] Lange beschrijving (`fastlane/metadata/android/nl-NL/full_description.txt` en `fastlane/metadata/nl-NL/description.txt`) is een voorstel: de eigenaar leest en keurt goed.
- [ ] Overige teksten nalopen: naam, subtitel, zoekwoorden, promotietekst, releasenotes, support-, marketing- en privacy-URL (`fastlane/metadata/`).
- [ ] Play-afbeeldingen: appicoon 512×512 (`assets/store/play-icon.png`) en feature graphic 1024×500 (`assets/store/feature-graphic.png`).

## 7. Schermafbeeldingen

- [ ] iOS: `npm run screenshots:ios` (iPhone 17 Pro Max-simulator, Maestro, demomodus). Uitvoer in `fastlane/screenshots/nl-NL/` (6,9 inch, 1320×2868). De klantflow annuleert de demo-afspraak, dus draai dit vóór 12:30 Amsterdamse tijd.
- [ ] Android: de workflow "Schermafbeeldingen" (`.github/workflows/screenshots.yml`). Start hem door te pushen naar een `screenshots/**`-branch, of via workflow_dispatch zodra de workflow op `main` staat. Uitvoer in `fastlane/metadata/android/nl-NL/images/phoneScreenshots/` (1080×1920).
- [ ] Bekijk alle schermafbeeldingen met het oog.
- [ ] Een presentatieset voor de klant staat in `store/screenshots/ios/`.

## 8. Privacylabel Apple (App Privacy)

- [ ] Controleer eerst de gebouwde app: de Swift Package-resolutie van firebase-ios-sdk haalt `google-ads-on-device-conversion` binnen (uit de pakketgraaf van Firebase). Controleer in de gelinkte frameworks van de gebouwde app dat dit pakket NIET gelinkt is (de app gebruikt alleen Messaging). Beantwoord pas daarna de App Privacy-vragen.
- [ ] Tracking: nee.
- [ ] Verzameld en gekoppeld aan de gebruiker, alleen voor app-functionaliteit:
  - [ ] Contactgegevens: naam, e-mailadres, telefoonnummer.
  - [ ] Identificatiegegevens: apparaat-ID (FCM-token en Firebase-installatie-id).
  - [ ] Overige gegevens: afspraken en stempels.
- [ ] Geen gebruiksgegevens, diagnose, locatie of financiële gegevens.
- [ ] Past bij het privacymanifest in `app.config.ts`.

## 9. Data safety Google

- [ ] Persoonsgegevens: naam, e-mailadres en telefoonnummer. Verzameld, niet gedeeld, verplicht, voor app-functionaliteit en accountbeheer.
- [ ] Apparaat-ID's of andere ID's: het FCM-token. Verzameld, niet gedeeld, voor app-functionaliteit (meldingen).
- [ ] App-activiteit, overige acties: afspraken en stempels.
- [ ] Versleuteld onderweg: ja. Verwijderen op verzoek: ja, in de app en via de zaak.
- [ ] Geen advertentie-ID: `com.google.android.gms.permission.AD_ID` is geblokkeerd in `app.config.ts`.
- [ ] **URL voor het verwijderen van een account** (verplicht bij Google): een kop op `/privacy` die uitlegt hoe dat in de app gaat, of anders via de zaak (telefoon of mail). Zie contractvraag 8.
- [ ] In de app staat het onder "Kaart & meer → Account verwijderen". De tekst op `/privacy` moet dat precies zo noemen. Contractpunt 17 zegt "via Profiel": pas de sitetekst aan zodat hij met de app klopt.
- [ ] De content rating-vragenlijst invullen. Doelgroep 18+ of 13+, niet gericht op kinderen.

## 10. Notities voor de keurders (App Review en Google)

- [ ] Het review-account `APP_REVIEW_EMAIL` met de vaste code invullen bij App Review en bij Google onder "App-toegang".
- [ ] Zet deze uitleg bij de notities (vervang `{code}`):
  > Inloggen gaat met een code per e-mail; voor dit adres geldt de vaste code {code}, er wordt geen mail verstuurd. Boekingen met dit account komen bij een demokapper en blokkeren geen echte klanten. De QR-code op Vandaag en Kaart & meer scant de kapper in de zaak voor inchecken en stempels. Account verwijderen: Kaart & meer → Account verwijderen.

## 11. Richtlijnen die we al afdekken

- [ ] 5.1.1(v): account verwijderen kan in de app.
- [ ] 4.5.4: aanbiedingen alleen na opt-in (meldingen voor aanbiedingen staan standaard uit).
- [ ] 4.8: geen Sign in with Apple nodig, want er is alleen een eigen e-maillogin.
- [ ] `ITSAppUsesNonExemptEncryption=false` staat in de config.
- [ ] Een privacymanifest zit in de app.

## 12. Releasestappen

- [ ] Het versienummer (`version`) verhogen in `app.config.ts`. Buildnummers volgen vanzelf: TestFlight laatste + 1, Play hoogste versionCode + 1.
- [ ] De workflow `release.yml` starten (platform: both). De goedkeurder van de environment `release` keurt het goed. Resultaat: TestFlight en Interne test.
- [ ] Testers: de eigenaar en Yassine.
- [ ] Rooktest op beide toestellen:
  - [ ] inloggen met een echt adres;
  - [ ] boeken;
  - [ ] een push laten komen (bevestiging);
  - [ ] de QR laten scannen in de admin (stempel en push);
  - [ ] annuleren;
  - [ ] account verwijderen.
- [ ] `fastlane ios metadata` en `fastlane android metadata` draaien, dan ter keuring indienen.
- [ ] Na goedkeuring van beide stores pas: het blok "Download de app" en `/app` op de site, en de Smart App Banner met het `IOS_APP_STORE_ID`.

## 13. Geheimen en roteren

| Geheim | Waar | Wie heeft het |
| --- | --- | --- |
| Alle `*_B64`-secrets, wachtwoorden en ID's uit `fastlane/.env.example` | GitHub-environment `release`; lokaal in `secrets/` | Eigenaar en Yassine (goedkeurders) |
| Upload-keystore en wachtwoorden | `secrets/upload.jks` lokaal; back-up in de wachtwoordkluis | Eigenaar en Yassine |
| APNs-sleutel (.p8), Distribution-certificaat (.p12), ASC-sleutel | Wachtwoordkluis; (base64) in `release` | Eigenaar en Yassine |
| `google-services.json`, `GoogleService-Info.plist` | `secrets/` lokaal; base64 in `release` | Eigenaar en Yassine |
| `FIREBASE_SERVICE_ACCOUNT_JSON`, `APP_REVIEW_*` | `app-secrets` in k8s-gitops (gesealed) | Yassine |

- [ ] Alle plekken kloppen met de tabel, en niets staat in git.
- [ ] Roteren: maak een nieuwe sleutel of een nieuw wachtwoord, werk de kluis, `secrets/` en de environment `release` bij, en trek de oude in. Doe dit ook als iemand met toegang vertrekt.
