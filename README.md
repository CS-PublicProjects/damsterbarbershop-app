# Damster Barbershop-app

De app van Damster Barbershop in Appingedam voor iPhone en Android: afspraken maken en annuleren, de stempelkaart met de QR-code voor de balie, aanbiedingen en berichten van de zaak.

Gebouwd met Expo SDK 58 (React Native, TypeScript).

## Installeren

Node 24 (zie `.nvmrc`):

```bash
npm ci
```

## Starten

```bash
npm start
```

Open de app daarna in een simulator of in een development build. Native mappen komen uit `npx expo prebuild`.

## Demomodus

Zonder verbinding met de echte API, met voorbeeldgegevens:

```bash
EXPO_PUBLIC_DEMO=1 npm start
```

De API-basis is `EXPO_PUBLIC_API_URL` (standaard `https://api.damsterbarbershop.nl`).

## Controles en tests

```bash
npm run lint
npm run typecheck
npm test
```

Dezelfde controles draaien in CI op elke pull request.
