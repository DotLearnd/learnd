---
title: Design a chat application like WhatsApp
summary: A walkthrough of one-to-one and group messaging at scale, covering persistent connections, message routing, delivery receipts, offline delivery, message storage, ordering, presence and media.
level: advanced
minutes: 16
---
Chat feels simple: type, send, see two ticks. Behind it sit hundreds of millions of open connections, messages that must arrive exactly once and in order, phones that go offline in a tunnel, and groups where one message becomes hundreds of deliveries. This article designs a WhatsApp-style messenger step by step. Afterwards you will be able to explain why chat needs persistent connections, how a message finds the right server, how receipts and offline delivery work, and how to store billions of messages a day.

## Step 1: Requirements

**Functional**

1. One-to-one chat with text messages.
2. Group chat (cap group size, say at about a thousand members; real apps' limits change over time).
3. Delivery receipts: sent, delivered, read.
4. Offline users receive messages when they reconnect, with a push notification meanwhile.
5. Online / last seen status (presence).
6. Send images and videos.
7. A user can be logged in on a phone and a laptop at once.

**Non-functional**

- Low latency: a message to an online user should arrive in well under a second.
- Messages must never be lost once the sender sees "sent", and should not appear twice.
- Order within a conversation must be preserved.
- Highly available; chat is used for urgent things.
- End-to-end encryption is expected in modern messengers. We will design the delivery system so that the server only relays encrypted payloads.

## Step 2: Estimation

- 500 million daily active users, each sending 40 messages a day: **20 billion messages a day**.
- 20 billion / 10^5 seconds = **200,000 messages per second** on average, maybe 500,000 at peak (New Year's Eve is famous for spikes).
- Average message about 100 bytes of text plus about 100 bytes of metadata: 200 bytes x 20 billion = **4 TB per day** of message data.
- Concurrent connections: if a fifth of daily users are online at a time, that is 100 million open connections. A well-tuned server can hold hundreds of thousands of mostly idle connections, so we need on the order of **hundreds to a thousand chat servers** just for connections.

Two big takeaways: connection handling is a first-class problem, and message storage is write-heavy at a scale that calls for a horizontally scalable store.

## Step 3: Why a persistent connection

With normal HTTP, the client asks and the server answers. But in chat the **server** must push messages to the client the moment they arrive. Options:

- **Short polling**: ask "anything new?" every few seconds. Wasteful, and messages arrive late.
- **Long polling**: the server holds the request open until there is news or a timeout. Better, but each message still costs a new request.
- **WebSocket**: one long-lived, two-way TCP connection, upgraded from HTTP. Either side can send at any time with tiny framing overhead. This is the standard choice for chat on the web; mobile apps often use WebSocket or a custom protocol over a persistent TCP or TLS connection (WhatsApp historically used a customised XMPP-style protocol).

So each online device keeps one persistent connection to a **chat server** (also called a gateway or connection server). That makes chat servers **stateful**: server 17 holds Asha's connection. A message for Asha must reach server 17.

## Step 4: High-level design

```flow
title: Chat system overview
Phone -> Load balancer: open WebSocket
Load balancer -> Chat server: long-lived connection
Chat server -> Session registry: user to server mapping
Chat server -> Message service: store and route
Message service -> Message store: persist
Message service -> Chat server 2: deliver to recipient's server
Message service -> Push service: recipient offline
Phone -> Media service: upload photo
Media service -> Object storage: encrypted blob
note: Chat servers hold connections; the message service owns storage and routing; media never goes through chat servers.
```

Components:

- **Chat servers**: hold the persistent connections, authenticate devices, pass messages in and out.
- **Session registry**: a fast key-value store (for example Redis) mapping `user_id -> [(device_id, chat_server_id)]`. Updated on connect and disconnect, with a TTL refreshed by heartbeats so dead entries expire.
- **Message service**: assigns IDs, persists messages, looks up where recipients are, and routes.
- **Message store**: a horizontally scalable store for messages.
- **Push notification service**: sends notifications through Apple's and Google's push services (APNs and FCM) when the recipient has no live connection.
- **Media service and object storage**: images and videos are uploaded separately and only a reference is sent in the message.
- **Presence service**: tracks online status and last seen.

## Step 5: Sending a message to an online user

```seq
title: Asha sends a message to Ravi, who is online
actors: Asha, Chat server A, Message service, Registry, Chat server R, Ravi
Asha -> Chat server A: send (client_msg_id, to Ravi, encrypted text)
Chat server A -> Message service: forward
Message service -> Message service: assign message ID, persist
Message service --> Chat server A: stored
Chat server A --> Asha: ack, show one tick (sent)
Message service -> Registry: where is Ravi?
Registry --> Message service: chat server R
Message service -> Chat server R: deliver
Chat server R -> Ravi: push message over WebSocket
Ravi --> Chat server R: delivered ack
Chat server R -> Message service: delivered
Message service -> Chat server A: receipt for Asha
Chat server A -> Asha: two ticks (delivered)
note: Read receipts follow the same route when Ravi opens the chat.
```

Points to call out:

- The sender sees "sent" only after the message is **persisted**. Until then, the client keeps it in a local outbox and retries.
- The client attaches its own **client_msg_id** (a random UUID). If a retry reaches the server twice, the server sees the same client ID and does not store a duplicate. This is the idempotency key for chat.
- Chat servers talk to each other through the message service or a message bus, not by keeping a full mesh of connections. Many designs put a queue per chat server (or per user) between the message service and the chat servers so delivery survives brief hiccups.

## Step 6: Offline delivery

If the registry has no live device for Ravi, the message is already persisted; it just waits.

```flow
title: Recipient offline, then reconnects
Message service -> Registry: where is Ravi?
Registry -> Message service: no live connection
Message service -> Push service: notify Ravi's devices
Push service -> APNs or FCM: "New message from Asha"
Ravi's phone -> Chat server: reconnect, last synced message ID
Chat server -> Message service: fetch messages after that ID
Message service -> Chat server: pending messages in order
Chat server -> Ravi's phone: deliver, then delivered receipts flow back
note: The phone remembers the last message it synced per conversation, so reconnecting is a simple "give me everything after X" query.
```

The push notification is a nudge, not the delivery channel. Payloads are small and, with end-to-end encryption, often say only "New message". The real message comes over the chat connection when the app reconnects.

For **multiple devices**, each device tracks its own sync position, and a message counts as delivered per device. With end-to-end encryption, the sender's app encrypts the message separately for each of the recipient's devices.

## Step 7: Storing messages

Two product models exist, and you should ask which one the interviewer wants:

1. **Store-and-forward**: the server keeps a message only until every recipient device has it, then deletes it; history lives on devices (and in user-controlled backups). WhatsApp has historically worked this way. Server storage stays small.
2. **Server-side history**: the server keeps all messages forever so any new device can load full history (Slack, Telegram cloud chats, Messenger). Storage grows by terabytes a day.

For server-side history, the dominant query is "latest N messages of conversation X, then older pages". A **wide-column store** such as Cassandra or HBase fits:

- Partition key: `conversation_id` (for one-to-one chats, derive it from the two user IDs, for example the smaller ID then the larger).
- Clustering key: `message_id`, sorted descending, so the newest messages are read first from one partition.
- Very large or very old conversations can be bucketed by time (`conversation_id + month`) to keep partitions bounded.

Writes are spread across nodes by conversation, reads hit one partition, and the store scales by adding nodes.

### Message IDs and ordering

Each message needs an ID that is unique and sorts by time. A common choice is a **Snowflake-style ID**: 64 bits made of a millisecond timestamp, a machine ID and a per-machine sequence number. These are generated locally with no coordination and are roughly time-ordered.

Roughly is not exactly: two servers' clocks can differ slightly. Within a conversation you want a definitive order, so many designs have the message service assign a **per-conversation sequence number** (the conversation's partition owner increments it). Clients sort by that sequence and can spot gaps ("I have 41 and 43, fetch 42").

## Step 8: Group chat

A message to a group of 200 must be delivered to 199 other members. Two choices:

- **Fan-out on write**: store the message once in the group's conversation, then for each member look up their devices and deliver (or queue for offline members). This is the common approach for groups of limited size, and the cap on group size keeps the fan-out bounded.
- **Fan-out on read**: members pull new messages from the group's log when they open it. Better for huge broadcast channels with tens of thousands of members, where pushing every message to everyone would be costly.

```flow
title: Group message fan-out
Sender -> Chat server: message to group 77
Chat server -> Message service: store once in group 77 log
Message service -> Group service: member list
Message service -> Delivery queue: one delivery task per member device
Delivery queue -> Chat server B: online members on B
Delivery queue -> Chat server C: online members on C
Delivery queue -> Push service: offline members
note: The message is stored once; only small delivery tasks are multiplied by group size.
```

With end-to-end encryption in groups, apps use schemes where the sender encrypts the message once with a group key that members already share, so the server still fans out a single ciphertext.

## Step 9: Presence

Online status is a high-volume, low-importance signal. Each connected client sends a **heartbeat** every so often (say every 30 seconds). The presence service records `last_seen` and marks a user offline if heartbeats stop for a while; this tolerates flaky mobile networks without flickering.

Do not broadcast every status change to every contact; with hundreds of contacts each, that explodes. Instead, push presence only to users who currently have that chat open, or let clients fetch it when they open a conversation. Presence can be eventually consistent and slightly stale.

## Step 10: Media

Sending a 20 MB video through the chat servers would clog them. Instead:

1. The client encrypts the file and uploads it directly to object storage, typically using a short-lived upload URL from the media service.
2. The message carries only a reference (and, for end-to-end encryption, the key to decrypt it).
3. Recipients download from object storage, through a CDN for speed.
4. Thumbnails are small and can travel with the message.

## Trade-offs and failure handling

- **Chat server crash**: its clients' connections drop; they reconnect through the load balancer to another server and resync from their last message ID. The registry entries expire by TTL. No message is lost, because messages are persisted before acknowledgement.
- **Duplicates**: retries are deduplicated by client message ID; clients also ignore message IDs they already have.
- **Hot groups**: a very active group creates heavy fan-out; rate limit senders and batch deliveries.
- **Multi-region**: users connect to the nearest region; messages between regions cross a replicated bus. Each conversation should have one home region for ordering.

## Interview questions

**Q:** Why use WebSockets instead of HTTP polling for chat?

The server must push messages the moment they arrive. Polling either wastes requests or delays messages, and long polling still costs a request per message. A WebSocket is one persistent two-way connection where either side can send at any time with very little overhead, so latency and server load are both lower.

**Q:** How does a message reach the right chat server?

When a device connects, its chat server records the mapping from user and device to that server in a session registry such as Redis, refreshed by heartbeats. The message service looks up the recipient's entries and sends the message to those servers, usually through a queue. If there is no entry, the user is offline and gets a push notification.

**Q:** How do you guarantee a message is not lost or duplicated?

The client keeps the message in a local outbox until the server acknowledges it, and the server acknowledges only after persisting. Retries carry the same client message ID, so the server can drop duplicates. On reconnect, the recipient asks for everything after its last synced ID, so nothing is missed.

**Q:** How do you keep messages in order within a conversation?

Assign each message a per-conversation sequence number at the service that owns that conversation, or use time-ordered IDs with a single writer per conversation. Clients display by that order and can detect gaps. Global order across conversations is unnecessary.

**Q:** Which database would you use for messages, and what would the key be?

A wide-column store like Cassandra, partitioned by conversation ID and clustered by message ID descending. The common query, latest messages in a conversation, then reads one partition in order, and writes spread across the cluster. Very long conversations can be split into time buckets.

**Q:** How do group messages differ from one-to-one?

A group message is stored once but delivered to many devices, so the system fans out delivery tasks per member device. Capping group size keeps fan-out bounded. For huge broadcast channels, members can pull from the channel log instead of having every message pushed.

**Q:** How would you implement "last seen"?

Clients send periodic heartbeats over their connection, and the presence service stores the last heartbeat time. A user is shown offline after heartbeats stop for a short grace period. Status is pushed only to users looking at that chat, or fetched on demand, to avoid broadcasting to every contact.

## Further reading

- [The WebSocket API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
- [Signal protocol documentation](https://signal.org/docs/)
- [Apache Cassandra documentation](https://cassandra.apache.org/doc/latest/)
- [The System Design Primer (GitHub)](https://github.com/donnemartin/system-design-primer)
