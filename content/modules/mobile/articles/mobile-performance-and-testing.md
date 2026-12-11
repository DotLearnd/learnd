---
title: Mobile performance, memory and testing
summary: Why apps jank and how to find the cause, how memory leaks happen on Android and iOS, what drains battery, how to shrink an app, which profiling tools to use, and how to structure unit and UI tests.
level: intermediate
minutes: 15
---
Mobile users notice performance problems instantly: a list that stutters, an app that takes four seconds to open, a phone that gets warm in the pocket. Interviewers ask about these because they separate people who have shipped apps from people who have only built tutorials. After this article you will be able to explain jank in terms of frame budgets, find and fix memory leaks on both platforms, reduce battery use and app size, name the right profiling tool for each problem, and design a sensible test suite.

## Frames, the main thread and jank

A screen refreshes at a fixed rate. At 60 Hz the app has about **16.7 ms** to produce each frame; at 90 Hz about 11 ms; at 120 Hz about **8.3 ms**. If a frame is not ready in time, the display shows the previous one again. The user sees a stutter, called **jank** (or a hitch on iOS).

Almost all UI work happens on one thread, the **main thread** (also called the UI thread). It handles input, runs your callbacks, measures and lays out views and records drawing commands. Anything slow on that thread eats into every frame.

```flow
title: One frame on Android (simplified)
Input -> Animation -> Measure and layout -> Record drawing: main thread
Record drawing -> RenderThread -> GPU -> Display: in time for vsync?
note: Every step before RenderThread runs on the main thread. If the total misses the frame deadline, the frame is dropped and the user sees a stutter.
```

iOS works similarly: the main thread prepares layer changes, and the render server and GPU turn them into pixels.

### Common causes and fixes

| Cause | Fix |
|---|---|
| Disk or network I/O on the main thread | Move it to `Dispatchers.IO` or a background task; on iOS use `async` work off the main actor |
| Decoding large images on the main thread | Use an image library that decodes off-thread and downsamples to the view size |
| Heavy work inside list item binding or `body`/composable functions | Precompute in the ViewModel; keep per-item work trivial |
| Deep or complex layouts | Flatten hierarchies (ConstraintLayout, Compose layouts), avoid repeated measure passes |
| Too many recompositions or re-renders | Stable keys in lists, stable parameters, derive state once, avoid recreating objects every frame |
| Garbage collection pauses from allocating in loops | Reuse objects in hot paths such as `onDraw` |

If the main thread is blocked long enough, the system steps in. On Android, an **ANR** (Application Not Responding) dialog appears when the app does not respond to input within about 5 seconds. On iOS, a long-blocked main thread is reported as a **hang**, and an app that takes too long to launch can be killed by the system watchdog.

> **Tip:** Android's `StrictMode` can flag disk and network access on the main thread during development. Turn it on in debug builds and fix everything it reports.

### Startup time

Users judge an app in the first second. Three kinds of start:

- **Cold start**: the process does not exist; the system creates it, initialises the app and draws the first screen. The slowest, and the one to optimise.
- **Warm start**: the process exists but the activity or scene must be recreated.
- **Hot start**: the app is brought back from the background with everything still in memory.

To speed up cold start: do less in `Application.onCreate` or `didFinishLaunching` (initialise SDKs lazily or in the background), show the first screen with cached data before the network replies, avoid heavy dependency graphs at launch and, on Android, ship **Baseline Profiles**, which let the system compile the code used at startup ahead of time.

## Memory and leaks

Phones have far less memory than servers, and the operating system kills background apps (and sometimes foreground ones) that use too much. A **memory leak** is memory that is no longer needed but cannot be freed because something still references it.

### Android leaks

Android uses a garbage collector. An object is collected only when nothing reachable references it. Leaks happen when a long-lived object holds a short-lived one, most often an **Activity** (with its entire view tree):

- A singleton or `companion object` holding an Activity `Context`. Use the application context for long-lived objects.
- A ViewModel holding a View, Activity or Fragment reference.
- Listeners, callbacks or broadcast receivers registered and never unregistered.
- Non-static inner classes or anonymous callbacks (such as a `Handler` with delayed messages) that implicitly capture the outer Activity and outlive it.
- Coroutines launched in `GlobalScope` that reference the UI. Use `viewModelScope` or `lifecycleScope`.

**LeakCanary** watches destroyed activities and fragments in debug builds and shows the exact reference chain that keeps them alive. The Android Studio Memory Profiler shows heap usage and lets you capture heap dumps.

### iOS leaks

iOS uses ARC rather than a garbage collector. Memory leaks are almost always **retain cycles**: objects strongly referencing each other, often a view controller and a closure that captures `self`. Fix them with `[weak self]` captures and `weak` delegate properties. A simple check: put a `print` in `deinit`; if it never prints after dismissing a screen, something is holding it.

Tools: Xcode's **Memory Graph Debugger** draws the reference graph and highlights leaked objects, and the **Leaks** and **Allocations** instruments track leaks and growth over time.

### Large images

The most common reason for running out of memory is not a leak but images. A 4000 x 3000 photo decoded at 4 bytes per pixel takes about 48 MB, even if it is shown as a 100-pixel thumbnail. Always decode images at the size they are displayed, and let an image library manage memory and disk caches.

## Battery

Battery drain is caused by keeping hardware awake:

- **Network radio**: every request wakes the cellular radio, which stays in a high-power state for a while afterwards. Batch requests together, avoid frequent polling, prefer push.
- **Location**: GPS is expensive. Ask for the lowest accuracy that works, stop updates when not needed, and use geofencing or significant-change APIs for background use.
- **Wake locks and background work**: never hold a wake lock longer than needed; let WorkManager or `BGTaskScheduler` batch background work. Android's Doze and App Standby will defer work for idle apps anyway.
- **Animations and sensors** running when the screen is not visible.

Android Studio's profilers and Perfetto traces show CPU, network and wake-lock activity; on iOS, Xcode's energy gauges, Instruments and **MetricKit** reports from real devices show where power goes.

## App size

A smaller app downloads faster on mobile data and is less likely to be uninstalled when storage runs out.

**Android:**
- Enable **R8** (`isMinifyEnabled = true` and `isShrinkResources = true`) to remove unused code and resources and to shorten names.
- Publish an **Android App Bundle** (required for new apps on Google Play). Play generates optimised APKs per device, so each user downloads only their screen density, CPU architecture and language resources.
- Prefer vector drawables and WebP images; remove unused libraries, and check what each dependency pulls in.

**iOS:**
- **App thinning** delivers only the assets and architecture each device needs; asset catalogs make this work for images.
- On-demand resources can download content such as later game levels only when needed.
- Strip debug symbols from release builds (keep dSYMs for crash reports), and audit large frameworks.
- Measure with the App Thinning Size Report in Xcode or the sizes shown in App Store Connect.

## Profiling tools at a glance

| Question | Android | iOS |
|---|---|---|
| Where is CPU time going? | Android Studio CPU Profiler, Perfetto system traces | Instruments: Time Profiler |
| Why did frames drop? | Perfetto, JankStats, Macrobenchmark | Instruments: Animation Hitches, Hangs |
| Is memory leaking? | LeakCanary, Memory Profiler and heap dumps | Memory Graph Debugger, Leaks, Allocations |
| How fast is startup? | Macrobenchmark, Play Console Android vitals | Instruments: App Launch, Xcode Organizer |
| What do real users experience? | Android vitals in Play Console, Firebase Performance Monitoring | Xcode Organizer metrics, MetricKit |

Measure on a **release build on a real, mid-range device**. Debug builds are much slower, and your flagship phone hides problems most of your users will hit.

## Testing mobile apps

### The test pyramid

- **Many unit tests**: fast, run on the JVM or the host machine, test ViewModels, use cases, repositories, mappers and formatters.
- **Some integration tests**: a repository with a real in-memory database, a networking layer against a mock web server.
- **A few UI (end-to-end) tests**: launch the app on a device or emulator and click through the critical flows such as login and checkout. Slow and more fragile, so keep them focused.

Good architecture is what makes this possible: if logic lives in ViewModels with injected dependencies, most of it can be unit tested without a device.

### Unit tests on Android

```kotlin
class ProfileViewModelTest {
    @get:Rule val mainDispatcherRule = MainDispatcherRule()   // swaps Dispatchers.Main for a test dispatcher

    @Test
    fun `shows name after successful load`() = runTest {
        val repo = FakeUserRepository(user = User(1, "Kavya"))
        val vm = ProfileViewModel(repo)

        vm.load(1)
        advanceUntilIdle()

        assertEquals("Kavya", vm.state.value.name)
        assertFalse(vm.state.value.loading)
    }
}
```

Key tools: JUnit, `kotlinx-coroutines-test` (`runTest` and test dispatchers make coroutine code deterministic), MockK or hand-written **fakes**, Turbine for testing `Flow` emissions, and Robolectric for running Android framework code on the JVM.

> **Tip:** Prefer fakes (simple working implementations, such as an in-memory repository) over mocks for your own interfaces. Tests that verify "method X was called with Y" break whenever the implementation changes, even when behaviour is still correct.

### Unit tests on iOS

```swift
import Testing

@Test func showsNameAfterLoad() async {
    let viewModel = ProfileViewModel(repository: FakeUserRepository())
    await viewModel.load(id: 1)
    #expect(viewModel.name == "Test")
}
```

**XCTest** has been the standard for years (`XCTestCase`, `XCTAssertEqual`). **Swift Testing**, introduced with Xcode 16, uses `@Test` and `#expect` and is now common in new code; both can live in the same project.

### UI tests

- **Android**: Espresso for View-based screens, the Compose testing APIs (`createComposeRule`, `onNodeWithText`, `performClick`) for Compose, and UI Automator for interactions outside your app such as system dialogs.
- **iOS**: XCUITest drives the app through the accessibility tree. Give elements stable `accessibilityIdentifier`s so tests do not break when text changes.

Make UI tests reliable: use fake backends or a local mock server instead of real APIs, wait on conditions rather than fixed sleeps, and reset app state between tests. **Snapshot tests**, which compare a rendered screen with a stored reference image, catch visual regressions cheaply. Run everything in CI on every pull request, with UI tests on emulators, simulators or a device farm.

## Interview questions

**Q:** What is jank and how would you investigate it?

Jank is a dropped frame: the app missed the frame deadline (about 16.7 ms at 60 Hz, 8.3 ms at 120 Hz) because the main thread or rendering was too slow. Reproduce it on a release build on a mid-range device, capture a trace with Perfetto or Instruments, find the long work on the main thread, and move I/O and heavy computation off it or simplify layouts and re-renders.

**Q:** What causes an ANR?

The main thread being blocked so the app cannot respond to input for about 5 seconds, typically due to disk or network I/O, heavy computation, lock contention or a deadlock on the main thread. Fix it by moving that work to background threads or coroutines.

**Q:** Give examples of memory leaks on Android.

A singleton holding an Activity context, a ViewModel holding a View, listeners never unregistered, inner classes or delayed handler messages capturing an Activity, and coroutines in `GlobalScope` referencing UI. LeakCanary finds them by watching destroyed activities.

**Q:** How do you find a retain cycle on iOS?

Check whether `deinit` runs when the screen is dismissed, then open the Memory Graph Debugger to see what still references the object. Common culprits are closures capturing `self` strongly, strong delegates and timers retaining their target.

**Q:** How would you reduce app size?

On Android, enable R8 code and resource shrinking, publish an App Bundle, use vectors and WebP, and remove heavy dependencies. On iOS, rely on app thinning with asset catalogs, use on-demand resources, strip symbols and audit frameworks. Measure before and after.

**Q:** How do you improve cold start time?

Do less at launch: defer or background SDK initialisation, avoid synchronous disk and network work, show cached content first, and, on Android, ship Baseline Profiles. Measure with Macrobenchmark or the Instruments App Launch template.

**Q:** What is the test pyramid and how does architecture affect it?

Many fast unit tests, fewer integration tests and a handful of UI tests for critical flows. Moving logic out of activities and view controllers into injectable ViewModels and repositories is what allows most of it to be unit tested quickly without a device.

**Q:** Mocks or fakes?

Fakes are lightweight working implementations; mocks record and verify calls. Fakes make tests check behaviour and survive refactoring, so prefer them for your own interfaces, and use mocks sparingly for third-party boundaries.

## Further reading

- [Android Developers: Improve app performance](https://developer.android.com/topic/performance/improving-overview)
- [Android Developers: Baseline Profiles overview](https://developer.android.com/topic/performance/baselineprofiles/overview)
- [Android Developers: Test apps on Android](https://developer.android.com/training/testing)
- [LeakCanary documentation](https://square.github.io/leakcanary/)
- [Apple Developer: Swift Testing](https://developer.apple.com/xcode/swift-testing/)
