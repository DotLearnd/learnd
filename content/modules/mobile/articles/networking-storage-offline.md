---
title: Networking, storage and offline-first apps
summary: How mobile apps call APIs reliably, cache responses, store data with Room, Core Data or SQLite, keep secrets safe, sync changes made offline, and schedule background work on Android and iOS.
level: intermediate
minutes: 16
---
Phones lose signal in lifts, switch from Wi-Fi to mobile data on the stairs and get put in a pocket mid-request. An app that only works on a perfect network feels broken to real users, especially across India, where networks vary a lot from city to town. Interviewers know this, so they ask how you would make a feature work offline, how you would cache API responses, and where you would store a token. After this article you will be able to design a networking layer, pick the right storage, build an offline-first repository with sync, and choose the right tool for background work on each platform.

## A reliable networking layer

### Android: Retrofit and OkHttp

Retrofit turns an annotated Kotlin interface into an HTTP client. It runs on OkHttp, which handles connections, caching and interceptors.

```kotlin
interface NewsApi {
    @GET("articles")
    suspend fun articles(@Query("cursor") cursor: String?, @Query("limit") limit: Int = 20): ArticlesPage

    @POST("articles/{id}/bookmark")
    suspend fun bookmark(@Path("id") id: String, @Header("Idempotency-Key") key: String)
}

val client = OkHttpClient.Builder()
    .connectTimeout(10, TimeUnit.SECONDS)
    .readTimeout(20, TimeUnit.SECONDS)
    .addInterceptor(AuthInterceptor(tokenStore))      // adds the Authorization header
    .cache(Cache(File(context.cacheDir, "http"), 10L * 1024 * 1024))   // 10 MB HTTP cache
    .build()

val api = Retrofit.Builder()
    .baseUrl("https://api.example.com/")
    .client(client)
    .addConverterFactory(/* a JSON converter such as kotlinx.serialization or Moshi */)
    .build()
    .create(NewsApi::class.java)
```

**Interceptors** are where cross-cutting concerns live: adding auth headers, logging in debug builds, refreshing an expired token and retrying the request once. Ktor is a popular alternative, especially in Kotlin Multiplatform projects.

### iOS: URLSession with async/await

Apple's `URLSession` is enough for most apps; Alamofire is a common wrapper.

```swift
struct Article: Codable, Identifiable {
    let id: String
    let title: String
    let publishedAt: Date
}

func fetchArticles() async throws -> [Article] {
    var request = URLRequest(url: URL(string: "https://api.example.com/articles")!)
    request.timeoutInterval = 20
    let (data, response) = try await URLSession.shared.data(for: request)
    guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
        throw URLError(.badServerResponse)
    }
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .iso8601
    return try decoder.decode([Article].self, from: data)
}
```

`Codable` generates JSON encoding and decoding for types whose properties are themselves codable.

### Handling failure properly

Most networking bugs are about failure, not success:

- **Set timeouts.** Defaults can be long; a user staring at a spinner for a minute will leave.
- **Retry only what is safe.** Retry timeouts and 5xx errors for idempotent requests (GET, PUT, DELETE), not 4xx errors, which will fail again.
- **Back off exponentially with jitter.** Wait 1 s, 2 s, 4 s and so on, plus a random amount, so a million phones do not retry at the same instant after an outage.
- **Use idempotency keys for writes.** If a POST times out, you do not know whether the server processed it. Sending the same unique key with the retry lets the server recognise a duplicate and not, for example, place an order twice.
- **Map errors to user-facing states**: offline, server error, unauthorised (send to login), not found.
- **Check connectivity as a hint, not a guarantee.** Being "connected" to Wi-Fi does not mean the internet works; handle the actual request failure.

## Caching responses

There are two levels of caching, and interviewers like you to name both.

**HTTP caching** follows the server's headers. OkHttp's `Cache` and iOS's `URLCache` store responses and honour `Cache-Control`, `ETag` and `Last-Modified`. With an `ETag`, the client sends `If-None-Match` and the server can reply `304 Not Modified` with no body. This is nearly free to set up, but it is controlled by the server and is not a good basis for offline features.

**Application caching** stores parsed data in your own database. You control when it expires, you can query it, and the UI can read it with no network at all. This is what offline-first apps are built on.

Images are a special case: libraries such as Coil or Glide on Android and Kingfisher or SDWebImage on iOS keep a memory cache plus a disk cache and downsample images to the size of the view.

## Local storage options

| Need | Android | iOS |
|---|---|---|
| Small settings and flags | DataStore (replaces SharedPreferences) | UserDefaults |
| Structured, queryable data | Room (over SQLite) | SwiftData or Core Data (over SQLite), or SQLite via GRDB |
| Files: images, downloads | App-specific storage (`filesDir`, `cacheDir`) | App sandbox (Documents, Caches) |
| Secrets: tokens, keys | Android Keystore (keys never leave secure hardware where available) | Keychain |

> **Common mistake:** Storing an auth token in SharedPreferences or UserDefaults. Those are plain files that are easy to read from backups or on a rooted or jailbroken device. Use the Keychain on iOS, and on Android encrypt sensitive values with a key held in the Keystore.

### Room

Room is an abstraction over SQLite with compile-time checked queries.

```kotlin
@Entity(tableName = "articles")
data class ArticleEntity(
    @PrimaryKey val id: String,
    val title: String,
    val publishedAt: Long,
    val bookmarked: Boolean = false,
)

@Dao
interface ArticleDao {
    @Query("SELECT * FROM articles ORDER BY publishedAt DESC")
    fun observeAll(): Flow<List<ArticleEntity>>          // emits again whenever the table changes

    @Upsert
    suspend fun upsertAll(items: List<ArticleEntity>)
}
```

Returning a `Flow` is the key feature: the UI observes the database, and any write anywhere in the app updates the screen automatically. When you change the schema, you must bump the database version and provide a **migration**, or users' data will be lost or the app will crash on update.

### Core Data and SwiftData

Core Data is Apple's long-standing object graph and persistence framework. You work with managed objects inside an `NSManagedObjectContext`; use the main context for UI and background contexts for imports, and never pass managed objects between threads. SwiftData (iOS 17 and later) offers the same capabilities with a lighter Swift-native API: you mark a class with `@Model` and query it from SwiftUI with `@Query`.

Some teams prefer plain SQLite through a wrapper such as GRDB for predictable performance and full SQL control. Any of these is a reasonable answer if you can justify it.

## Offline-first: the database is the source of truth

The most important idea in this article: in an offline-first app, **the UI only ever reads from the local database**. The network's job is to keep the database up to date.

- **Reads**: the screen observes the database and shows whatever is there immediately. A refresh fetches from the network and writes into the database, which updates the screen automatically.
- **Writes**: the app writes the change to the database immediately (so the UI updates instantly, even offline) and records it in an **outbox** of pending operations. A background job sends the outbox to the server when the network is available.

```seq
title: Bookmarking an article while offline
actors: User, UI, Repository, Database, Sync worker, Server
User -> UI: taps Bookmark
UI -> Repository: bookmark(id)
Repository -> Database: set bookmarked = true, add to outbox
Database --> UI: flow emits, icon fills in instantly
note: No network needed so far. The user sees the change immediately.
Repository -> Sync worker: schedule with "network connected" constraint
Sync worker -> Server: POST bookmark with idempotency key
note: Runs later, when the phone is back online, even if the app was closed.
Server --> Sync worker: 200 OK
Sync worker -> Database: remove from outbox
```

### Pulling changes from the server

Downloading everything on each refresh wastes data. Better options:

- **Delta sync**: the client stores the server's last sync token or timestamp and asks "what changed since X?". The server returns created, updated and deleted items (deletions as "tombstones", so the client knows to remove them).
- **Paged sync** for large data sets, with cursors.
- **Push-triggered sync**: the server sends a silent push notification saying "something changed", and the app syncs. It is a hint, not a guarantee, because delivery of silent pushes is not guaranteed.

### Resolving conflicts

If the user edits a note offline on their phone while also editing it on their laptop, which version wins? Common strategies:

| Strategy | How it works | Good for |
|---|---|---|
| Last write wins | Highest timestamp or version overwrites | Simple settings; data loss is acceptable |
| Server wins | The server rejects stale updates; the client refetches | Shared data with strict rules (inventory, bookings) |
| Field-level merge | Merge changes to different fields; conflict only when the same field changed | Profiles, forms |
| Ask the user | Show both versions | Documents where every edit matters |
| CRDTs | Data types designed to merge automatically | Collaborative editors |

Use a **version number** on each record rather than device clocks, which can be wrong. The client sends the version it edited; if the server's version is newer, there is a conflict to resolve.

## Background work

Both platforms restrict background execution to save battery, so you must use the official schedulers.

**Android: WorkManager.** For deferrable work that must eventually run, such as syncing the outbox:

```kotlin
val request = OneTimeWorkRequestBuilder<SyncWorker>()
    .setConstraints(
        Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
    )
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
    .build()

WorkManager.getInstance(context)
    .enqueueUniqueWork("sync-outbox", ExistingWorkPolicy.KEEP, request)
```

`enqueueUniqueWork` avoids piling up duplicate sync jobs. Work survives app restarts and reboots. Periodic work has a minimum interval of 15 minutes.

**iOS:**

- **`BGTaskScheduler`** with a `BGAppRefreshTask` for short refreshes (the system gives roughly half a minute and decides when to run it based on how the user uses the app), or a `BGProcessingTask` for longer maintenance, optionally only while charging or with network.
- **Background `URLSession`** for uploads and downloads that continue even after the app is suspended; the system hands the results back later.
- **Silent push notifications** to tell the app new data is available, which the system may throttle.

On iOS the system decides when, or whether, background tasks run. Design so that the app is correct even if a background refresh never happens: sync again when the app comes to the foreground.

## Interview questions

**Q:** How would you make a news feed work offline?

Make the local database the source of truth: the UI observes it and shows cached articles instantly. Refresh from the network into the database when possible, using delta sync. Store images in a disk cache, and show a clear "offline, showing saved articles" state instead of an error.

**Q:** How do you handle a write the user makes while offline?

Apply it to the local database immediately so the UI updates, and add it to an outbox. A WorkManager job (or a sync on next launch or foreground on iOS) sends pending operations when connectivity returns, with idempotency keys so retries cannot duplicate them, and removes each operation when the server confirms.

**Q:** HTTP cache or database cache?

An HTTP cache is easy and follows server headers, good for reducing repeat downloads, but the server controls it and it is not queryable. A database cache is under your control, queryable and observable, and is what offline features need. Many apps use both.

**Q:** Where would you store an access token?

In the Keychain on iOS, and on Android encrypted with a key held in the Android Keystore. Never in plain SharedPreferences, UserDefaults or a file, which can be read from backups or compromised devices.

**Q:** How would you retry failed requests?

Retry only transient failures (timeouts, 5xx, connection resets) on idempotent requests, with exponential backoff and random jitter and a maximum number of attempts. For non-idempotent writes, add an idempotency key so the server can detect duplicates.

**Q:** How do you resolve sync conflicts?

Choose per data type: last write wins for low-stakes settings, server wins for strictly validated data, field-level merges for records like profiles, and user choice for documents. Use per-record version numbers rather than device clocks to detect conflicts.

**Q:** WorkManager vs a coroutine in a ViewModel?

A ViewModel coroutine is cancelled when the screen goes away, so it suits work the user is waiting for on that screen. WorkManager is for work that must complete even if the app is closed or the device restarts, with constraints like network or charging.

## Further reading

- [Android Developers: Build an offline-first app](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [Android Developers: Save data in a local database using Room](https://developer.android.com/training/data-storage/room)
- [Android Developers: WorkManager](https://developer.android.com/develop/background-work/background-tasks/persistent)
- [Apple Developer: URLSession](https://developer.apple.com/documentation/foundation/urlsession)
- [Apple Developer: Background Tasks](https://developer.apple.com/documentation/backgroundtasks)
