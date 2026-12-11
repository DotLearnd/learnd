---
title: iOS fundamentals: Swift, lifecycles, SwiftUI and ARC
summary: The Swift features interviewers probe (optionals, value and reference types, protocols, closures), the app and view controller lifecycles, SwiftUI state, and how ARC works and leaks through retain cycles.
level: beginner
minutes: 16
---
iOS interviews lean heavily on the language. Expect to be asked why a struct changed when you thought it would not, how to unwrap an optional safely, what happens when the user presses the home button, and why a view controller never gets deallocated. After this article you will be able to answer each of those, describe the app and view controller lifecycles, explain SwiftUI's property wrappers, and spot and fix retain cycles.

## Swift essentials

**`let` and `var`.** `let` declares a constant, `var` a variable. For a struct, `let` makes the whole value immutable, including its properties. For a class, `let` only fixes the reference; the object's properties can still change.

**Type inference and strong typing.** `let count = 3` is an `Int`. Swift never converts types silently: adding an `Int` to a `Double` needs an explicit conversion.

**Enums with associated values** model states precisely:

```swift
enum LoadState {
    case idle
    case loading
    case loaded([String])
    case failed(Error)
}

switch state {
case .loaded(let items): show(items)
case .failed(let error): showError(error)
case .idle, .loading: showSpinner()
}   // switch must be exhaustive
```

**Protocols** describe capabilities, and **protocol extensions** give default implementations. Swift style favours small protocols and composition over deep class hierarchies (often called protocol-oriented programming).

```swift
protocol Greeter { var name: String { get } }
extension Greeter {
    func greet() -> String { "Hello, \(name)" }   // default implementation
}
struct Student: Greeter { let name: String }
Student(name: "Arjun").greet()   // "Hello, Arjun"
```

**Closures** are blocks of code that capture variables from their surroundings, like lambdas. A closure parameter is **non-escaping** by default, meaning it is called before the function returns. If the function stores it or calls it later (a completion handler), it must be marked `@escaping`. That distinction matters for memory, as you will see in the ARC section.

## Optionals

An optional (`String?`) either holds a value or is `nil`. Swift forces you to unwrap it before use. Know all the ways:

```swift
let input: String? = textField.text

if let input {                      // optional binding (Swift 5.7+ shorthand)
    print(input.count)
}

guard let input, !input.isEmpty else {
    return                          // early exit keeps the happy path unindented
}
// input is non-optional from here on

let count = input?.count ?? 0       // optional chaining plus nil-coalescing default
let forced = input!                 // force unwrap: crashes if nil, avoid
```

Use `if let` when the work only makes sense with a value, `guard let` to exit early at the top of a function, `??` for a default, and `!` only when a `nil` would be a programmer error you want to crash on during development (for example an outlet that must be connected). Implicitly unwrapped optionals (`String!`) are mostly seen on `@IBOutlet` properties.

## Value types and reference types

This is the most asked Swift concept.

- **Structs and enums are value types.** Assigning or passing one makes a copy. Changing the copy does not affect the original.
- **Classes are reference types.** Assigning or passing one copies the reference. Both names point to the same object.

```swift
struct PointS { var x = 0 }
class PointC { var x = 0 }

var a = PointS()
var b = a          // copy
b.x = 10
print(a.x)         // 0

let c = PointC()
let d = c          // same object
d.x = 10
print(c.x)         // 10
```

Swift's `String`, `Array`, `Dictionary` and `Set` are structs, so they behave like values too. Copying a large array is still cheap because of **copy-on-write**: the copy shares storage until one side is modified, and only then is the data actually duplicated.

A method that changes a struct's properties must be marked `mutating`, and can only be called on a `var`.

When to choose which:

| Use a struct when | Use a class when |
|---|---|
| The thing is a value: a model, a coordinate, UI state | Identity matters: one shared object everyone sees |
| You want copies to be independent and thread-safe by default | You need inheritance, or Objective-C interop |
| Most of the time in modern Swift | Managing a shared resource (a cache, a connection) |

Classes support identity comparison with `===`, inheritance and `deinit`; structs get a free memberwise initialiser.

## The app lifecycle

An iOS app moves through a small set of states, and the system tells you about transitions.

```flow
title: iOS app states
Not running -> Inactive: user launches the app
Inactive -> Active: app is in the foreground and receiving events
Active -> Inactive: call, Control Center, app switcher
Inactive -> Background: user goes home or switches apps
Background -> Suspended: system freezes the app shortly after
Suspended -> Not running: system kills it to reclaim memory
Background -> Inactive: user returns
note: A suspended app runs no code and gets no callback before it is killed. Save state when entering the background.
```

Since iOS 13, apps that support multiple windows receive foreground and background events per **scene**, through a `UISceneDelegate`:

- `scene(_:willConnectTo:options:)`: a scene is created; set up its window and root view.
- `sceneWillEnterForeground` then `sceneDidBecomeActive`: coming to the front.
- `sceneWillResignActive`: about to lose focus (an incoming call, pulling down Notification Center).
- `sceneDidEnterBackground`: no longer visible. Save data and release shared resources here, because you may be suspended and killed without another chance.

The `UIApplicationDelegate` still handles process-level events such as `application(_:didFinishLaunchingWithOptions:)` and push notification registration. In a SwiftUI app you read the same information from the `scenePhase` environment value (`.active`, `.inactive`, `.background`).

Background execution is limited. An app gets a short time to finish work after entering the background; longer tasks use specific APIs such as background `URLSession` transfers or `BGTaskScheduler`.

## The view controller lifecycle

In UIKit, each screen is usually a `UIViewController`. Its key callbacks, in order:

| Callback | When | Typical work |
|---|---|---|
| `loadView` | The view is needed | Create the view hierarchy in code (rarely overridden) |
| `viewDidLoad` | Once, after the view loads into memory | One-time setup: subviews, constraints, bindings |
| `viewWillAppear` | Every time, before it shows | Refresh data that may have changed |
| `viewIsAppearing` | Every time, when the view is in the hierarchy with correct sizes (iOS 17 SDK, back-deployed) | Geometry-dependent updates |
| `viewWillLayoutSubviews` / `viewDidLayoutSubviews` | Whenever layout runs | Adjust frames manually |
| `viewDidAppear` | Every time, after it is on screen | Start animations, analytics |
| `viewWillDisappear` / `viewDidDisappear` | Every time it leaves | Stop timers, save edits |
| `deinit` | When the object is freed | Final cleanup; if this never runs, you have a leak |

Interview trap: `viewDidLoad` runs **once**, but `viewWillAppear` runs **every** time the screen shows, for example when you pop back to it in a navigation stack. Put refresh logic in the latter.

## SwiftUI basics

In SwiftUI, a view is a lightweight **struct** whose `body` describes the UI for the current state. When state changes, SwiftUI recomputes `body` and updates the screen.

```swift
struct CounterView: View {
    @State private var count = 0

    var body: some View {
        VStack {
            Text("Count: \(count)")
            Button("Add") { count += 1 }
            StepperRow(value: $count)        // pass a binding down
        }
    }
}

struct StepperRow: View {
    @Binding var value: Int                  // reads and writes the parent's state
    var body: some View {
        Stepper("Value", value: $value)
    }
}
```

The property wrappers decide who owns the data:

- `@State`: simple state owned by this view. SwiftUI stores it outside the struct, so it survives `body` being recomputed.
- `@Binding`: a two-way reference to state owned by someone else.
- `@Observable` classes (iOS 17 and later): a model class whose property reads are tracked, so only views that read a changed property update. Own one with `@State`, pass it down as a plain property, and use `@Bindable` when you need bindings into it.
- `ObservableObject` with `@Published`, owned by `@StateObject` and passed with `@ObservedObject` or `@EnvironmentObject`: the older pattern, still common in codebases supporting earlier iOS versions.
- `@Environment`: values provided by the system or an ancestor (colour scheme, dismiss action, shared models).

Use the `.task` modifier to start async work when a view appears; it is cancelled automatically when the view disappears.

## ARC and retain cycles

Swift manages class instances with **Automatic Reference Counting (ARC)**. Every strong reference to an object adds one to its count; when the count drops to zero, the object is freed immediately and `deinit` runs. There is no garbage collector running in the background. Structs and enums are not reference counted the same way, since they are values.

ARC fails in one situation: a **retain cycle**, where two objects hold strong references to each other (directly or through a chain). Neither count can reach zero, so both leak.

```swift
class ProfileViewController: UIViewController {
    let service = ProfileService()

    override func viewDidLoad() {
        super.viewDidLoad()
        // The service stores this closure; the closure strongly captures self;
        // self strongly owns the service. Cycle.
        service.onUpdate = { profile in
            self.render(profile)
        }
    }
}
```

The fix is to capture `self` weakly in the closure's **capture list**:

```swift
service.onUpdate = { [weak self] profile in
    guard let self else { return }   // the screen may already be gone
    self.render(profile)
}
```

The two non-owning reference types:

| | `weak` | `unowned` |
|---|---|---|
| Type | Always optional, a `var` | Non-optional |
| When the object is freed | Becomes `nil` automatically | Accessing it crashes |
| Use when | The other object may be freed first (most cases) | The other object is guaranteed to outlive this reference |

Common sources of cycles:

- **Delegates**: declare delegate properties as `weak var delegate: SomeDelegate?` (the protocol must be class-bound, `AnyObject`).
- **Stored closures** that capture `self`, as above, including Combine `sink` subscriptions stored on `self`.
- **Timers**: a repeating `Timer` with a target strongly retains its target; invalidate it, or use the block API with `[weak self]`.
- **Parent and child objects** pointing at each other: the child's reference to its parent should be `weak`.

Not every closure needs `[weak self]`. Non-escaping closures (like `map`) and one-shot closures that are not stored by anything `self` owns (like `UIView.animate`) do not create cycles. Saying this shows you understand the rule rather than applying it blindly.

To find leaks, check that `deinit` runs when a screen is dismissed, use Xcode's **Memory Graph Debugger**, and use the Leaks and Allocations instruments.

## Interview questions

**Q:** What is the difference between a struct and a class in Swift?

Structs are value types: assignment copies them, they get a memberwise initialiser and cannot inherit. Classes are reference types: assignment shares one instance, they support inheritance, `deinit` and identity checks with `===`, and are managed by ARC. Prefer structs unless you need shared identity or inheritance.

**Q:** How do you safely unwrap an optional?

With `if let` or `guard let` binding, optional chaining with `?.`, or a default with `??`. Force unwrapping with `!` crashes on `nil`, so it is reserved for cases where `nil` would be a programmer error.

**Q:** What is copy-on-write?

Swift collections share their underlying storage when copied and only duplicate it when one copy is modified. This gives value semantics without paying for a full copy on every assignment.

**Q:** Describe the iOS app states.

Not running, inactive (in the foreground but not receiving events), active, background (still running code briefly) and suspended (in memory but frozen). The system can terminate suspended apps without notice, so save state in `sceneDidEnterBackground`.

**Q:** `viewDidLoad` vs `viewWillAppear`?

`viewDidLoad` runs once when the view is loaded into memory, for one-time setup. `viewWillAppear` runs every time the view is about to show, including when returning to it, so it is the place to refresh data.

**Q:** What is a retain cycle and how do you break it?

Two objects holding strong references to each other, so ARC never frees them. Break it by making one reference `weak` or `unowned`, typically delegates and closures that capture `self` with `[weak self]`.

**Q:** `weak` vs `unowned`?

Both avoid increasing the reference count. `weak` is optional and becomes `nil` when the object is freed; `unowned` is non-optional and crashes if accessed after the object is freed, so use it only when the referenced object always outlives the reference.

**Q:** `@State` vs `@Binding` in SwiftUI?

`@State` declares state owned by the view, stored by SwiftUI so it survives re-rendering. `@Binding` gives a child read-write access to state owned by an ancestor, passed with the `$` prefix.

## Further reading

- [The Swift Programming Language: Automatic Reference Counting](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/automaticreferencecounting/)
- [The Swift Programming Language: Structures and Classes](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/classesandstructures/)
- [Apple Developer: Managing your app's life cycle](https://developer.apple.com/documentation/uikit/managing-your-app-s-life-cycle)
- [Apple Developer: SwiftUI tutorials](https://developer.apple.com/tutorials/swiftui)
