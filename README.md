# BrainrotAlarm (NoChill)

An alarm app built with Expo and React Native. To turn the alarm off, you solve an AI-generated challenge. Built for a hackathon.

## Features

- Six challenge categories: brainrot, hard math, tongue twisters, riddles, geography and pop culture
- Three difficulties: easy, mid and unhinged. Three wrong answers bring an unhinged challenge.
- Wrong answers get a roast, and a hint appears after the second one
- Type or photograph a class timetable to create alarms 15, 30 or 45 minutes before each class
- XP and levels, stored in Firebase

## Run it

```bash
npm install
cp .env.example .env     # then fill in the values
npx expo start
```

You need a Firebase project with email sign-in and Firestore turned on, and a Claude API key for the challenges and timetable reading. Set `EXPO_PUBLIC_DEMO=true` to skip sign-in and open the challenge screen directly.

## Security

Every `EXPO_PUBLIC_` value is bundled into the app, including the Claude API key. Before you share a build, move the Claude calls to a small server that holds the key.

## Known limits

- No alarm sound file is included. The notification plays the phone's default sound, and the challenge screen only vibrates.
- Tapping the alarm notification opens the app, but not the challenge screen.
- The streak on the stats screen stays at 0, because nothing updates it yet.
