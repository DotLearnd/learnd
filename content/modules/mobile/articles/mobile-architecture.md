---
title: Mobile architecture: MVC, MVP, MVVM, MVI and clean architecture
summary: How the common presentation patterns divide responsibilities, how clean architecture layers an app, why dependency injection matters, and how unidirectional data flow keeps screens predictable, with Kotlin and Swift examples.
level: intermediate
minutes: 15
---
"Which architecture do you use, and why?" is asked in almost every mobile interview after the first round. A weak answer names a pattern. A strong answer explains what problem each pattern solves, where it breaks down, and how the pieces of a real app fit together: presentation, domain and data layers, dependency injection and a one-way flow of state. After this article you will be able to compare MVC, MVP, MVVM and MVI, sketch a clean architecture for a feature, and explain why testability is the real goal behind all of them.

## The problem every pattern solves

Start with a screen that shows a user's profile. Without any structure, one class does everything: it builds views, handles taps, calls the network, parses JSON, caches results and decides what to show on error. It works, but:

- You cannot unit test the logic without launching the screen.
- The class grows to thousands of lines and every change risks breaking something unrelated.
- Rotation or a returning user means re-fetching, because the data lives in a class the system destroys.

Every pattern below answers one question: **how do we move logic out of the view so it can be tested and reused?** The view should be as dumb as possible: show what it is told, report what the user did.

## MVC: Model, View, Controller

In classic MVC, the **model** holds data and business rules, the **view** displays it, and the **controller** sits between them, updating the model in response to input and the view in response to model changes.

Apple's UIKit was built around MVC, but in practice `UIViewController` is tightly bound to its view: it handles the view lifecycle, layout, delegates and data sources. All the logic tends to land there, earning the pattern the nickname **Massive View Controller**. The controller cannot be tested without UIKit, and reuse is hard. MVC is fine for small screens; it scales poorly.

## MVP: Model, View, Presenter

MVP moves the logic into a **presenter** that knows nothing about the platform. The view becomes a passive interface; the presenter calls methods on it.

```kotlin
interface ProfileView {
    fun showLoading()
    fun showProfile(name: String)
    fun showError(message: String)
}

class ProfilePresenter(private val repo: UserRepository) {
    private var view: ProfileView? = null

    fun attach(v: ProfileView) { view = v }
    fun detach() { view = null }                 // avoid leaking the activity

    suspend fun load(id: Long) {
        view?.showLoading()
        try {
            view?.showProfile(repo.getUser(id).name)
        } catch (e: Exception) {
            view?.showError("Could not load profile")
        }
    }
}
```

To test, you pass a fake `ProfileView` and check which methods were called. The downsides: a lot of interface boilerplate, the presenter must be attached and detached carefully around the lifecycle, and it does not naturally survive configuration changes.

## MVVM: Model, View, ViewModel

In MVVM, the **ViewModel** exposes **observable state**, and the view observes it. Unlike a presenter, the ViewModel has no reference to the view at all. It does not call `view.showX()`; it updates a value, and whoever is observing re-renders.

```kotlin
data class ProfileUiState(
    val loading: Boolean = false,
    val name: String? = null,
    val error: String? = null,
)

class ProfileViewModel(private val repo: UserRepository) : ViewModel() {
    private val _state = MutableStateFlow(ProfileUiState())
    val state: StateFlow<ProfileUiState> = _state.asStateFlow()

    fun load(id: Long) = viewModelScope.launch {
        _state.update { it.copy(loading = true, error = null) }
        try {
            val user = repo.getUser(id)                // suspend call, outside update {}
            _state.update { it.copy(loading = false, name = user.name) }
        } catch (e: IOException) {
            _state.update { it.copy(loading = false, error = "Could not load profile") }
        }
    }
}
```

The same idea in Swift with the Observation framework:

```swift
@Observable
final class ProfileViewModel {
    var name: String?
    var isLoading = false
    var errorMessage: String?

    private let repository: UserRepository
    init(repository: UserRepository) { self.repository = repository }

    @MainActor
    func load(id: Int) async {
        isLoading = true
        defer { isLoading = false }
        do { name = try await repository.user(id: id).name }
        catch { errorMessage = "Could not load profile" }
    }
}
```

Why MVVM became the default on both platforms:

- No view reference means no leaks and easy tests: call `load`, assert on `state`.
- On Android, Jetpack's `ViewModel` survives configuration changes for free.
- It fits declarative UI perfectly: Compose and SwiftUI both render from state.

Its weakness: as a screen grows, state can be spread across many separate observable fields that update independently, and it becomes hard to know which combination of values is possible. That leads to MVI.

## MVI: Model, View, Intent

MVI makes the flow strict. The view sends **intents** (user actions as values), a **reducer** combines the current state and the intent into a **new immutable state**, and the view renders that single state object.

```kotlin
sealed interface ProfileIntent {
    data class Load(val id: Long) : ProfileIntent
    data object Retry : ProfileIntent
}

data class ProfileState(val loading: Boolean, val name: String?, val error: String?)

fun reduce(state: ProfileState, result: LoadResult): ProfileState = when (result) {
    LoadResult.Started -> state.copy(loading = true, error = null)
    is LoadResult.Loaded -> state.copy(loading = false, name = result.name)
    is LoadResult.Failed -> state.copy(loading = false, error = result.message)
}
```

Because every change goes through one function, you can log every state transition, replay bugs and be sure impossible combinations never appear. The cost is more ceremony for simple screens. Many teams use "MVVM with a single state object and event functions", which captures most of MVI's benefits with less code.

## Unidirectional data flow

MVVM with a single state and MVI share one principle: **unidirectional data flow (UDF)**. State flows down to the UI; events flow up to the state holder. The UI never edits state directly.

```flow
title: Unidirectional data flow on a screen
User -> UI: taps Retry
UI -> ViewModel: onRetry() event
ViewModel -> Repository: fetch profile
Repository -> ViewModel: result
ViewModel -> State: new immutable state
State -> UI: render
note: There is one source of truth and one direction. To debug a wrong screen, you only check how the state was produced.
```

This is the same model as React with hooks or Redux, which is why concepts transfer easily between web and mobile.

## Comparing the patterns

| Pattern | Logic lives in | View reference? | Testability | Typical pain point |
|---|---|---|---|---|
| MVC (UIKit style) | View controller | Controller owns the view | Poor | Massive controllers |
| MVP | Presenter | Yes, through an interface | Good | Interface boilerplate, lifecycle attach/detach |
| MVVM | ViewModel | No, view observes state | Good | Scattered state fields on big screens |
| MVI | Reducer and state holder | No | Very good | Ceremony on simple screens |

In an interview, name your choice and justify it: "MVVM with a single immutable UI state per screen, because it survives configuration changes, has no view reference, and maps directly onto Compose."

## Clean architecture: layers for the whole app

Presentation patterns organise one screen. **Clean architecture** organises the whole app into layers with a strict **dependency rule**: source code dependencies point inward, toward the business logic, never outward.

- **Presentation layer**: UI and ViewModels. Depends on the domain layer.
- **Domain layer** (optional in smaller apps): **use cases** that each perform one business action, such as `GetFeedUseCase` or `PlaceOrderUseCase`, plus business models. Pure Kotlin or Swift, no Android or UIKit imports.
- **Data layer**: **repositories** that decide where data comes from (network, database, cache) and data sources that talk to Retrofit, Room, URLSession or Core Data.

The trick that makes the dependency rule work is **dependency inversion**: the domain layer defines an interface, and the data layer implements it.

```kotlin
// domain layer: knows nothing about Retrofit or Room
interface UserRepository {
    suspend fun getUser(id: Long): User
}

class GetUserUseCase(private val repo: UserRepository) {
    suspend operator fun invoke(id: Long): User = repo.getUser(id)
}

// data layer: implements the domain's interface
class UserRepositoryImpl(
    private val api: UserApi,
    private val dao: UserDao,
) : UserRepository {
    override suspend fun getUser(id: Long): User {
        dao.find(id)?.let { return it.toDomain() }
        return api.fetchUser(id).also { dao.insert(it.toEntity()) }.toDomain()
    }
}
```

The use case can be tested with a fake repository in milliseconds. Swapping Retrofit for Ktor, or Room for SQLDelight, touches only the data layer.

> **Common mistake:** Creating a use case that only forwards one call to a repository, for every single method, "because clean architecture says so". Google's own architecture guide marks the domain layer as optional. Add use cases when logic is reused across screens or is complex enough to deserve its own home.

## Dependency injection

**Dependency injection (DI)** means a class receives the objects it needs instead of creating them. Compare:

```kotlin
// Hard to test: creates its own dependency
class ProfileViewModel : ViewModel() {
    private val repo = UserRepositoryImpl(RetrofitClient.api, AppDatabase.get().userDao())
}

// Easy to test: the dependency is passed in
class ProfileViewModel(private val repo: UserRepository) : ViewModel()
```

With **constructor injection**, a test passes a `FakeUserRepository`; the app passes the real one. That is the whole idea. A DI framework only automates building the object graph and managing lifetimes (one instance per app, per screen and so on).

- **Android**: **Hilt** (built on Dagger) is Google's recommended solution. You annotate classes with `@Inject constructor`, modules with `@Module`/`@Provides`, ViewModels with `@HiltViewModel`, and it generates the wiring at compile time. **Koin** is a popular lighter alternative that resolves dependencies at runtime.
- **iOS**: many teams use plain initialiser injection with a small composition root (one place that builds the real objects), SwiftUI's `@Environment` for shared services, or libraries such as Factory or Swinject.

```swift
protocol UserRepository {
    func user(id: Int) async throws -> User
}

struct FakeUserRepository: UserRepository {
    func user(id: Int) async throws -> User { User(id: id, name: "Test") }
}

let viewModel = ProfileViewModel(repository: FakeUserRepository())   // in a test or preview
```

Know the difference between DI (the technique) and a **service locator** (classes ask a global registry for dependencies). A service locator hides dependencies inside the class, which makes them harder to see and to replace in tests.

## Putting it together for an interview answer

When asked to describe an app's architecture, walk outward from the screen:

1. Each screen is a stateless UI (Compose or SwiftUI) that renders one immutable state and sends events up.
2. A ViewModel per screen holds that state, survives configuration changes, and calls use cases or repositories.
3. Repositories are the single source of truth for each kind of data, combining network and local storage.
4. Everything is wired with constructor injection, so each layer can be tested with fakes.
5. Features are split into modules as the app grows, so teams can build and test independently.

## Interview questions

**Q:** What is the difference between MVP and MVVM?

In MVP, the presenter holds a reference to a view interface and calls methods on it. In MVVM, the ViewModel exposes observable state and has no reference to the view; the view observes and renders. MVVM avoids lifecycle attach/detach work and fits declarative UI better.

**Q:** Why is MVC on iOS called Massive View Controller?

UIKit view controllers own their views and handle lifecycle, layout, delegates and data sources, so business logic tends to pile up there too. The result is huge classes that cannot be tested without UIKit.

**Q:** What problem does MVI solve over MVVM?

On complex screens, MVVM state spread across many independent fields can reach inconsistent combinations. MVI represents the screen as one immutable state produced by a reducer from intents, so every transition is explicit, loggable and reproducible.

**Q:** Explain unidirectional data flow.

State flows down from a single state holder to the UI, and user events flow up to the state holder, which produces new state. The UI never mutates state directly, so there is one source of truth and the screen is easy to reason about and debug.

**Q:** What is the dependency rule in clean architecture?

Dependencies point inward: presentation depends on domain, data implements domain interfaces, and the domain depends on nothing platform-specific. Dependency inversion through interfaces lets the domain call the data layer without depending on it.

**Q:** Why use dependency injection?

Classes that receive their dependencies can be given fakes in tests and different implementations in different builds, and their dependencies are visible in the constructor. Frameworks like Hilt add lifetime management and generate the wiring.

**Q:** What is a repository?

A class that hides where data comes from and is the single source of truth for one kind of data. It decides between network, database and cache, maps data models to domain models, and exposes a clean API to the rest of the app.

## Further reading

- [Android Developers: Guide to app architecture](https://developer.android.com/topic/architecture)
- [Android Developers: Dependency injection with Hilt](https://developer.android.com/training/dependency-injection/hilt-android)
- [Android Developers: State and Jetpack Compose](https://developer.android.com/develop/ui/compose/state)
- [Apple Developer: Managing model data in your app](https://developer.apple.com/documentation/swiftui/managing-model-data-in-your-app)
