---
title: Cross-platform choices, shipping apps and mobile system design
summary: How React Native, Flutter, Kotlin Multiplatform and native development compare, how a mobile CI/CD pipeline and store release work, how crash reporting and feature flags keep releases safe, and how to approach a mobile system design round.
level: advanced
minutes: 17
---
Writing the code is only half of mobile engineering. The other half is choosing the stack, getting builds through review, rolling out safely to phones you cannot patch instantly, and designing for bad networks and old app versions. After this article you will be able to compare cross-platform frameworks honestly, describe a release pipeline end to end, explain crash reporting and feature flags, and structure a mobile system design answer, with a chat app as the worked example.

## Native vs cross-platform

An app lives on devices for months, so the stack choice is expensive to undo. The main options as of 2026:

**Native** (Kotlin with Jetpack Compose on Android, Swift with SwiftUI or UIKit on iOS). Two codebases, two teams or two skill sets. You get the best performance, the platform's look and feel by default and day-one access to new OS features and APIs.

**React Native** (JavaScript or TypeScript, React). Your components map to real native views. Since version 0.76, the **New Architecture** is the default: JavaScript talks to native code through JSI (direct calls instead of the old asynchronous JSON bridge), with the Fabric renderer and TurboModules. The Hermes engine is the default JavaScript engine. The official docs recommend starting with a framework such as Expo. Strong choice when your team already knows React and you want to share code with a web app.

**Flutter** (Dart). Flutter does not use the platform's UI components; it draws every pixel itself with its own rendering engine (Impeller on current versions), and compiles Dart ahead of time to native machine code. UI looks identical on both platforms and performance is very good, but matching each platform's native feel takes deliberate work, and the team must learn Dart.

**Kotlin Multiplatform (KMP)**. Shares business logic, networking and storage in Kotlin while keeping native UI, or shares UI too with **Compose Multiplatform**, whose iOS support became stable in 2025. Attractive for Android-heavy teams who want to share the non-UI layers with iOS without changing the UI approach.

| Factor | Native | React Native | Flutter | KMP |
|---|---|---|---|---|
| Language | Kotlin, Swift | JS/TS | Dart | Kotlin (plus Swift for native UI) |
| UI | Platform components | Platform components via React | Own rendering engine | Native UI or Compose Multiplatform |
| Code sharing | None between platforms | UI and logic, plus some with web | UI and logic | Logic, optionally UI |
| New OS features | Immediately | After a library or your own native module | After a plugin or your own platform code | Immediately for native UI |
| Hiring pool | Two separate pools | Very large (web developers) | Growing | Android developers |

To answer "which would you choose?", tie it to constraints. A React web team building a content app: React Native. A brand-led app that must look identical everywhere: Flutter. An app built on platform features (camera, widgets, wearables, heavy graphics): native. A strong Android team wanting shared logic: KMP. Every cross-platform app still needs some native code, so you never fully escape knowing the platforms.

## The release pipeline

A mature team automates everything from a merged pull request to a build in testers' hands.

```flow
title: Mobile CI/CD pipeline
Pull request -> CI build: lint, unit tests
CI build -> UI tests: emulators and simulators
UI tests -> Signed build: release config, version bump
Signed build -> Internal testers: Play internal track, TestFlight
Internal testers -> Store review: submit
Store review -> Staged rollout: a small percentage first
Staged rollout -> Full release: if crash and ANR rates stay healthy
note: Every step before review runs automatically on each merge; promotion to users is a deliberate decision.
```

**CI services** such as GitHub Actions, Bitrise, Codemagic or Xcode Cloud run the builds; iOS builds need macOS machines. **fastlane** is a widely used open-source tool that scripts the repetitive parts: incrementing build numbers, signing, taking screenshots and uploading to TestFlight or Google Play.

**Versioning.** Each platform has a user-facing version (`versionName` on Android, `CFBundleShortVersionString` on iOS, for example 4.2.0) and an internal build number (`versionCode`, `CFBundleVersion`) that must increase with every upload.

**Code signing** proves who built the app and that it was not tampered with.

- **Android**: you sign uploads with an upload key, and Google Play re-signs the app for users with the app signing key it manages (Play App Signing). If you lose the upload key, Google can reset it; that was not possible with old self-managed signing.
- **iOS**: you need a signing certificate (identity) and a **provisioning profile** that ties the app id, the certificate, the allowed devices (for development) and entitlements such as push notifications together. Mismatched profiles are the most common iOS CI failure; tools like fastlane match manage them.

**Testing tracks.** Google Play offers internal, closed and open testing tracks; Apple offers **TestFlight** for internal and external testers (external builds go through a light beta review). Play has also introduced testing requirements for some new personal developer accounts before they can publish to production; check the current Play Console help pages, as these rules change.

**Store review.** Apple reviews every build against its App Store Review Guidelines, so plan for occasional rejections over privacy disclosures or in-app purchase rules. Google Play also reviews apps and requires a recent **target API level**, raised every year. Both stores require privacy disclosures (Apple's privacy labels, Google's Data safety section).

**Staged rollout.** Never release to everyone at once.
- Google Play lets you pick a percentage of users (for example 1%, then 5%, 20%, 50%, 100%) and halt the rollout if something goes wrong.
- The App Store's **phased release** spreads an automatic update over seven days (1%, 2%, 5%, 10%, 20%, 50%, 100%), and you can pause it. Users can still download the new version manually from the store.

You cannot roll back a mobile release the way you roll back a server. Halting stops new installs, but users who already updated keep the broken version until you ship a fix. That is why monitoring and feature flags matter so much.

## Crash reporting and monitoring

**Crash reporters** such as Firebase Crashlytics or Sentry capture crashes (and on Android, ANRs) with stack traces, device model, OS version and breadcrumbs of recent events, and group them by cause.

Release builds are obfuscated (R8 on Android) and stripped of symbols (iOS), so raw stack traces are unreadable. Upload the **R8 mapping file** and the **dSYM files** for every release so the crash tool can **symbolicate** traces back to class, method and line numbers. Forgetting this on a release is a classic mistake.

Metrics to watch during a rollout:
- **Crash-free users** (and sessions), with a team target such as 99.9%.
- ANR rate on Android; Play Console's Android vitals flags apps that exceed its bad-behaviour thresholds, which can affect store visibility.
- Startup time, hangs and slow frames, from Android vitals, Xcode Organizer and MetricKit.
- Business metrics for the changed feature, such as checkout completion.

Alert on spikes so a bad build is halted early.

## Feature flags and remote configuration

A **feature flag** is a switch your app reads from a server (Firebase Remote Config, LaunchDarkly, or your own config endpoint) that turns code paths on or off without a new release.

- **Decouple deploy from release**: ship the code dark, then enable it for employees, then 5% of users, then everyone.
- **Kill switch**: if the new payment flow misbehaves, turn it off in minutes instead of waiting days for a store review.
- **Experiments**: show variant A or B and compare metrics.
- **Forced or soft update**: store a minimum supported version; older apps show an update prompt or block, which you need when an old version is broken or insecure.

Cache the last known configuration with safe defaults, so the app works when the config server is unreachable, and delete old flags.

**Backward compatibility** is the other side of this. At any moment, dozens of app versions are in use. Your APIs must keep serving old clients, so add fields rather than changing meanings, version endpoints when you must break them, and only retire old behaviour once analytics show those versions are gone.

Some cross-platform stacks support **over-the-air (OTA) updates** of the JavaScript bundle, such as Expo's EAS Update. They can ship fixes without store review, but cannot change native code and must stay within store policies on what may change without review.

## Mobile system design: a framework

Mobile system design rounds look like frontend ones with extra constraints: unreliable networks, limited battery and memory, background limits, push notifications and many old app versions in the wild. A workable order:

1. **Requirements**: core features, scale, offline needs, real-time needs, platforms, and non-functional goals such as battery and data usage.
2. **Client architecture**: layers (UI, ViewModel, repository, local database, network), modules and dependency injection.
3. **API and data**: endpoints or real-time protocol, payloads, pagination, the local schema.
4. **Key flows**: walk through the two or three most important ones end to end.
5. **Deep dives**: offline behaviour and sync, push, performance, security, monitoring and rollout.

### Worked example: a chat app

**Requirements.** One-to-one and group chats, text and images, message status (sending, sent, delivered, read), works offline, new messages arrive in real time while open and as notifications when not, and history scrolls back years.

**Client architecture.** Each screen has a ViewModel observing a local database (Room or Core Data). A `MessageRepository` is the single source of truth. A `SyncEngine` manages the real-time connection and an outbox of unsent messages.

**Real-time and push.** While the app is in the foreground, keep a **WebSocket** connection for instant delivery and typing indicators. When the app is in the background, the OS will suspend it and kill sockets, so the server sends a **push notification** through Apple Push Notification service (APNs) or Firebase Cloud Messaging (FCM).

```seq
title: Getting a push notification to a backgrounded chat app
actors: App, Phone OS, Push service, Chat server
App -> Phone OS: register for notifications
Phone OS -> Push service: request a device token
Push service --> App: device token
App -> Chat server: save token for this user and device
note: Tokens can change, so the app re-sends its token on every launch.
Chat server -> Push service: new message for this token
Push service -> Phone OS: deliver notification
Phone OS -> App: user taps it, app opens the chat
App -> Chat server: sync messages since last cursor
note: The notification is only a signal; the database sync makes the chat complete and correct.
```

**Sending a message.** The message is written to the local database with status *sending* and a client-generated id, shown immediately, and put in the outbox. The sync engine sends it over the socket or HTTP with that id as an idempotency key; the server acknowledges with its own id and timestamp, and the status becomes *sent*. Delivery and read receipts arrive as events that update the row. If the network is down, the outbox retries with backoff when connectivity returns.

**Ordering and history.** Order messages by server timestamp or a per-conversation sequence number, not device clocks. Load history with cursor pagination from the local database first, then fetch older pages from the server as the user scrolls up.

**Media.** Compress and resize images on the device, upload them separately (with a background-capable upload so it survives the app being suspended), then send a message that references the uploaded file. Show a local thumbnail while uploading. Downloaded media go into a size-bounded disk cache.

## Interview questions

**Q:** How would you choose between native, React Native and Flutter?

Start from constraints: team skills, need for platform-specific features, performance demands, design requirements and code sharing with web. React Native suits React teams and web code sharing; Flutter gives a consistent custom UI from one codebase; native gives the best performance and immediate access to platform APIs. Any cross-platform app still needs some native code.

**Q:** What changed in React Native's New Architecture?

The asynchronous JSON bridge was replaced by JSI, which lets JavaScript call native code directly, along with the Fabric renderer and TurboModules for lazily loaded native modules. It became the default in version 0.76 and improves performance and startup.

**Q:** How do you release an app safely?

Automate builds and tests in CI, distribute to internal testers through TestFlight or a Play testing track, then use a staged rollout or phased release starting with a small percentage. Watch crash-free users, ANRs and key metrics, halt if they degrade, and keep risky features behind remotely controlled flags.

**Q:** Why upload mapping files and dSYMs?

Release builds are obfuscated and stripped, so crash stack traces show meaningless names and addresses. The R8 mapping file and dSYMs let the crash reporter translate them back into readable class, method and line information.

**Q:** Why are feature flags especially important on mobile?

You cannot roll back an installed app, and fixes must pass store review and wait for users to update. Flags let you disable a broken feature instantly, roll features out gradually and run experiments without a new build.

**Q:** How does push notification delivery work?

The app registers with the OS, receives a device token from APNs or FCM and sends it to your server. The server sends notifications to the push service addressed to that token, and the OS displays them or wakes the app. Treat a push as a signal and sync real data from your server.

**Q:** In a chat app, how do you show a sent message instantly and still guarantee delivery?

Write it to the local database with a *sending* status and a client-generated id, render it immediately, and queue it in an outbox. A sync component sends it with the id as an idempotency key, retries with backoff while offline, and updates the status when the server acknowledges.

## Further reading

- [React Native: About the New Architecture](https://reactnative.dev/architecture/landing-page)
- [Flutter documentation](https://docs.flutter.dev/)
- [Kotlin Multiplatform overview](https://kotlinlang.org/multiplatform/)
- [Apple Developer: Release a version update in phases](https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/)
- [fastlane documentation](https://docs.fastlane.tools/)
