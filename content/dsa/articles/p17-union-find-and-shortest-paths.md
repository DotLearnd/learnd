---
title: Union-find, shortest paths and spanning trees
summary: Disjoint sets with path compression, Dijkstra with a heap, when you need Bellman-Ford or Floyd-Warshall, and Kruskal's minimum spanning tree.
level: advanced
minutes: 16
problems: disjoint-set-union-union-find, number-of-provinces, redundant-connection, accounts-merge, making-a-large-island, minimum-spanning-tree-prim-or-kruskal, dijkstra-s-algorithm, network-delay-time, path-with-minimum-effort, cheapest-flights-within-k-stops, bellman-ford-algorithm, floyd-warshall-algorithm, shortest-path-in-binary-matrix
---
The graphs article covered BFS, DFS and topological sort. This one adds the tools for two other questions: **"are these connected?"**, asked many times while edges keep arriving, and **"what is the cheapest way from here to there?"** when edges have weights.

## Union-find (disjoint set union)

Union-find keeps a collection of groups. It answers two things quickly: which group is `x` in (`find`), and merge the groups of `x` and `y` (`union`). Each group is a tree, and its root names the group.

Two small ideas make it nearly O(1) per operation (the exact bound is the inverse Ackermann function, which is at most 4 for any input you will ever see):

- **Path compression:** after `find(x)`, point the nodes on the way closer to the root. The version below does "path halving": each node on the path jumps to its grandparent, which is short to write and just as fast in practice.
- **Union by size:** hang the smaller tree under the larger one, so trees stay flat. (Union by rank, which tracks tree height instead of size, works the same way.)

```python
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.groups = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # halve the path as we go
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                 # already together
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.groups -= 1
        return True

d = DSU(5)
d.union(0, 1); d.union(3, 4)
assert d.find(1) == d.find(0) and d.find(2) != d.find(0)
assert d.groups == 3
```

```cpp
struct DSU {
    vector<int> parent, size;
    int groups;

    DSU(int n) : parent(n), size(n, 1), groups(n) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];  // halve the path as we go
            x = parent[x];
        }
        return x;
    }

    bool unite(int a, int b) {  // "union" is a keyword in C++
        int ra = find(a), rb = find(b);
        if (ra == rb) {
            return false;  // already together
        }
        if (size[ra] < size[rb]) {
            swap(ra, rb);
        }
        parent[rb] = ra;
        size[ra] += size[rb];
        groups--;
        return true;
    }
};
```

```java
class DSU {
    int[] parent, size;
    int groups;

    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
            size[i] = 1;
        }
        groups = n;
    }

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];  // halve the path as we go
            x = parent[x];
        }
        return x;
    }

    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) {
            return false;  // already together
        }
        if (size[ra] < size[rb]) {
            int tmp = ra; ra = rb; rb = tmp;
        }
        parent[rb] = ra;
        size[ra] += size[rb];
        groups--;
        return true;
    }
}
```

```javascript
class DSU {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = new Array(n).fill(1);
    this.groups = n;
  }

  find(x) {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]]; // halve the path as we go
      x = this.parent[x];
    }
    return x;
  }

  union(a, b) {
    let ra = this.find(a), rb = this.find(b);
    if (ra === rb) {
      return false; // already together
    }
    if (this.size[ra] < this.size[rb]) {
      [ra, rb] = [rb, ra];
    }
    this.parent[rb] = ra;
    this.size[ra] += this.size[rb];
    this.groups--;
    return true;
  }
}

const d = new DSU(5);
d.union(0, 1); d.union(3, 4);
console.assert(d.find(1) === d.find(0) && d.find(2) !== d.find(0));
console.assert(d.groups === 3);
```

:::viz union-find

> **Key idea**: `union` returning false means "these were already connected". That one fact solves several problems: an edge that joins two already-connected nodes is the **redundant connection**, and it is the cycle detector inside Kruskal's algorithm.

**Number of provinces** is `groups` after a union for every edge. **Redundant connection** is the first edge whose union fails:

```python
def redundant_connection(edges):
    d = DSU(len(edges) + 1)
    for a, b in edges:
        if not d.union(a, b):
            return [a, b]

assert redundant_connection([[1, 2], [1, 3], [2, 3]]) == [2, 3]
```

```cpp
vector<int> redundantConnection(const vector<vector<int>>& edges) {
    DSU d(edges.size() + 1);
    for (auto& e : edges) {
        if (!d.unite(e[0], e[1])) {
            return {e[0], e[1]};
        }
    }
    return {};
}
```

```java
class Solution {
    int[] redundantConnection(int[][] edges) {
        DSU d = new DSU(edges.length + 1);
        for (int[] e : edges) {
            if (!d.union(e[0], e[1])) {
                return new int[] {e[0], e[1]};
            }
        }
        return new int[0];
    }
}
```

```javascript
function redundantConnection(edges) {
  const d = new DSU(edges.length + 1);
  for (const [a, b] of edges) {
    if (!d.union(a, b)) {
      return [a, b];
    }
  }
  return null;
}

console.assert(redundantConnection([[1, 2], [1, 3], [2, 3]]).join() === [2, 3].join());
```

**Accounts merge** unions accounts that share an email; **making a large island** unions land cells and then tries each water cell, adding the sizes of the distinct neighbouring roots.

## Dijkstra: cheapest path with non-negative weights

BFS finds the fewest edges. When edges have costs, use Dijkstra: always expand the closest unfinished node, which a min-heap gives you. Once a node comes off the heap, its distance is final, because every other route would have to go through something at least as far.

Python has `heapq`, C++ has `priority_queue` (a max-heap by default, so pass `greater<>` to flip it), and Java has `PriorityQueue`. JavaScript has no heap, so the JavaScript version carries a small one.

```python
import heapq

def dijkstra(n, edges, src):
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((v, w))
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                      # an old, longer entry; skip it
        for v, w in graph[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist

edges = [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 5)]
assert dijkstra(4, edges, 0) == [0, 3, 1, 4]
```

```cpp
// unreachable nodes keep INT_MAX
vector<int> dijkstra(int n, const vector<array<int, 3>>& edges, int src) {
    vector<vector<pair<int, int>>> graph(n);
    for (auto& [u, v, w] : edges) {
        graph[u].push_back({v, w});
    }
    vector<int> dist(n, INT_MAX);
    dist[src] = 0;
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;  // (distance, node), smallest first
    heap.push({0, src});
    while (!heap.empty()) {
        auto [d, u] = heap.top();
        heap.pop();
        if (d > dist[u]) {
            continue;  // an old, longer entry; skip it
        }
        for (auto& [v, w] : graph[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                heap.push({dist[v], v});
            }
        }
    }
    return dist;
}
```

```java
class Solution {
    // unreachable nodes keep Integer.MAX_VALUE
    int[] dijkstra(int n, int[][] edges, int src) {
        List<List<int[]>> graph = new ArrayList<>();
        for (int i = 0; i < n; i++) graph.add(new ArrayList<>());
        for (int[] e : edges) {
            graph.get(e[0]).add(new int[] {e[1], e[2]});
        }
        int[] dist = new int[n];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[src] = 0;
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));  // {distance, node}
        heap.add(new int[] {0, src});
        while (!heap.isEmpty()) {
            int[] top = heap.poll();
            int d = top[0], u = top[1];
            if (d > dist[u]) {
                continue;  // an old, longer entry; skip it
            }
            for (int[] edge : graph.get(u)) {
                int v = edge[0], w = edge[1];
                if (d + w < dist[v]) {
                    dist[v] = d + w;
                    heap.add(new int[] {dist[v], v});
                }
            }
        }
        return dist;
    }
}
```

```javascript
// A small binary min-heap of [key, value] pairs, ordered by key.
class MinHeap {
  constructor() {
    this.items = [];
  }
  get size() {
    return this.items.length;
  }
  push(item) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      while (true) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

function dijkstra(n, edges, src) {
  const graph = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    graph[u].push([v, w]);
  }
  const dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  const heap = new MinHeap();
  heap.push([0, src]);
  while (heap.size > 0) {
    const [d, u] = heap.pop();
    if (d > dist[u]) {
      continue; // an old, longer entry; skip it
    }
    for (const [v, w] of graph[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        heap.push([dist[v], v]);
      }
    }
  }
  return dist;
}

const edges = [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 1], [2, 3, 5]];
console.assert(dijkstra(4, edges, 0).join() === [0, 3, 1, 4].join());
```

That runs in O((V + E) log V). **Network delay time** is the largest value in `dist` (or −1 if some node stays at infinity). **Path with minimum effort** is Dijkstra where a path's cost is the biggest step on it, so you push `max(d, step)` instead of `d + w`.

> **Warning**: Dijkstra is wrong with negative edge weights, because a node that came off the heap could later be reached more cheaply. Use Bellman-Ford there.

## Bellman-Ford and limited stops

Bellman-Ford relaxes every edge, V − 1 times. After round k, `dist` is correct for every path with at most k edges. That makes it slower, O(V·E), but it handles negative weights, and one more round that still improves something proves there is a negative cycle.

The "at most k edges" property is exactly what **cheapest flights within k stops** needs: run k + 1 rounds, and copy `dist` each round so one round uses only the previous round's values.

```python
def cheapest_within_k_stops(n, flights, src, dst, k):
    dist = [float("inf")] * n
    dist[src] = 0
    for _ in range(k + 1):
        nxt = dist[:]
        for u, v, w in flights:
            if dist[u] + w < nxt[v]:
                nxt[v] = dist[u] + w
        dist = nxt
    return -1 if dist[dst] == float("inf") else dist[dst]

flights = [(0, 1, 100), (1, 2, 100), (2, 0, 100), (1, 3, 600), (2, 3, 200)]
assert cheapest_within_k_stops(4, flights, 0, 3, 1) == 700
assert cheapest_within_k_stops(4, flights, 0, 3, 2) == 400
```

```cpp
int cheapestWithinKStops(int n, const vector<array<int, 3>>& flights, int src, int dst, int k) {
    const int INF = INT_MAX;
    vector<int> dist(n, INF);
    dist[src] = 0;
    for (int round = 0; round < k + 1; round++) {
        vector<int> nxt = dist;
        for (auto& [u, v, w] : flights) {
            if (dist[u] != INF && dist[u] + w < nxt[v]) {  // INF + w would overflow
                nxt[v] = dist[u] + w;
            }
        }
        dist = nxt;
    }
    return dist[dst] == INF ? -1 : dist[dst];
}
```

```java
class Solution {
    int cheapestWithinKStops(int n, int[][] flights, int src, int dst, int k) {
        final int INF = Integer.MAX_VALUE;
        int[] dist = new int[n];
        Arrays.fill(dist, INF);
        dist[src] = 0;
        for (int round = 0; round < k + 1; round++) {
            int[] nxt = dist.clone();
            for (int[] f : flights) {
                int u = f[0], v = f[1], w = f[2];
                if (dist[u] != INF && dist[u] + w < nxt[v]) {  // INF + w would overflow
                    nxt[v] = dist[u] + w;
                }
            }
            dist = nxt;
        }
        return dist[dst] == INF ? -1 : dist[dst];
    }
}
```

```javascript
function cheapestWithinKStops(n, flights, src, dst, k) {
  let dist = new Array(n).fill(Infinity);
  dist[src] = 0;
  for (let round = 0; round < k + 1; round++) {
    const nxt = [...dist];
    for (const [u, v, w] of flights) {
      if (dist[u] + w < nxt[v]) {
        nxt[v] = dist[u] + w;
      }
    }
    dist = nxt;
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}

const flights = [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]];
console.assert(cheapestWithinKStops(4, flights, 0, 3, 1) === 700);
console.assert(cheapestWithinKStops(4, flights, 0, 3, 2) === 400);
```

> **Note**: Python's `float("inf")` and JavaScript's `Infinity` stay infinite when you add to them. In C++ and Java, "infinity" is usually `INT_MAX`, and `INT_MAX + w` overflows into a negative number, so check for it before adding (or use a smaller sentinel such as 1e9).

**Floyd-Warshall** answers every pair at once in O(V³): for each middle node `m`, check whether going through `m` is shorter. Use it when V is small (a few hundred) and you need all pairs.

```python
def floyd_warshall(n, edges):
    INF = float("inf")
    d = [[0 if i == j else INF for j in range(n)] for i in range(n)]
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for m in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][m] + d[m][j] < d[i][j]:
                    d[i][j] = d[i][m] + d[m][j]
    return d

assert floyd_warshall(4, edges)[0][3] == 4
```

```cpp
vector<vector<int>> floydWarshall(int n, const vector<array<int, 3>>& edges) {
    const int INF = 1e9;  // INF + INF still fits in an int
    vector<vector<int>> d(n, vector<int>(n, INF));
    for (int i = 0; i < n; i++) d[i][i] = 0;
    for (auto& [u, v, w] : edges) {
        d[u][v] = min(d[u][v], w);
    }
    for (int m = 0; m < n; m++) {
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (d[i][m] + d[m][j] < d[i][j]) {
                    d[i][j] = d[i][m] + d[m][j];
                }
            }
        }
    }
    return d;
}
```

```java
class Solution {
    int[][] floydWarshall(int n, int[][] edges) {
        final int INF = 1_000_000_000;  // INF + INF still fits in an int
        int[][] d = new int[n][n];
        for (int i = 0; i < n; i++) {
            Arrays.fill(d[i], INF);
            d[i][i] = 0;
        }
        for (int[] e : edges) {
            d[e[0]][e[1]] = Math.min(d[e[0]][e[1]], e[2]);
        }
        for (int m = 0; m < n; m++) {
            for (int i = 0; i < n; i++) {
                for (int j = 0; j < n; j++) {
                    if (d[i][m] + d[m][j] < d[i][j]) {
                        d[i][j] = d[i][m] + d[m][j];
                    }
                }
            }
        }
        return d;
    }
}
```

```javascript
function floydWarshall(n, edges) {
  const d = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of edges) {
    d[u][v] = Math.min(d[u][v], w);
  }
  for (let m = 0; m < n; m++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (d[i][m] + d[m][j] < d[i][j]) {
          d[i][j] = d[i][m] + d[m][j];
        }
      }
    }
  }
  return d;
}

console.assert(floydWarshall(4, edges)[0][3] === 4);
```

## Minimum spanning tree with Kruskal

A spanning tree connects all V nodes with V − 1 edges; the minimum one has the smallest total weight. Kruskal sorts edges by weight and takes each edge that does not form a cycle. Union-find answers "would this form a cycle?" directly.

```python
def kruskal(n, edges):
    d, total, used = DSU(n), 0, 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        if d.union(u, v):
            total += w
            used += 1
    return total if used == n - 1 else None     # None: the graph is not connected

assert kruskal(4, [(0, 1, 1), (1, 2, 2), (0, 2, 3), (2, 3, 4), (1, 3, 5)]) == 7
```

```cpp
int kruskal(int n, vector<array<int, 3>> edges) {
    sort(edges.begin(), edges.end(), [](auto& a, auto& b) { return a[2] < b[2]; });
    DSU d(n);
    int total = 0, used = 0;
    for (auto& [u, v, w] : edges) {
        if (d.unite(u, v)) {
            total += w;
            used++;
        }
    }
    return used == n - 1 ? total : -1;  // -1: the graph is not connected
}
```

```java
class Solution {
    int kruskal(int n, int[][] edges) {
        int[][] sorted = edges.clone();
        Arrays.sort(sorted, (a, b) -> Integer.compare(a[2], b[2]));
        DSU d = new DSU(n);
        int total = 0, used = 0;
        for (int[] e : sorted) {
            if (d.union(e[0], e[1])) {
                total += e[2];
                used++;
            }
        }
        return used == n - 1 ? total : -1;  // -1: the graph is not connected
    }
}
```

```javascript
function kruskal(n, edges) {
  const d = new DSU(n);
  let total = 0, used = 0;
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    if (d.union(u, v)) {
      total += w;
      used++;
    }
  }
  return used === n - 1 ? total : null; // null: the graph is not connected
}

console.assert(kruskal(4, [[0, 1, 1], [1, 2, 2], [0, 2, 3], [2, 3, 4], [1, 3, 5]]) === 7);
```

Prim's algorithm grows one tree from a start node instead, always adding the cheapest edge leaving it, with a heap. Both give the same total; Kruskal is easier to write when you already have an edge list.

## Which one to use

| Situation | Tool |
| --- | --- |
| Unweighted, fewest steps | BFS |
| Edges are 0 or 1 | 0-1 BFS with a deque |
| Non-negative weights, one source | Dijkstra |
| Negative weights, or at most k edges | Bellman-Ford |
| All pairs, small V | Floyd-Warshall |
| "Are these connected?" as edges arrive | Union-find |
| Connect everything as cheaply as possible | Kruskal or Prim |

## Checklist

- Are there weights? If not, BFS is enough.
- Can a weight be negative, or is the number of edges limited?
- Do edges arrive over time, with connectivity questions in between? Use union-find.
- Did I skip stale heap entries in Dijkstra?
- In C++ or Java, can "infinity" plus a weight overflow?

## Keep learning

- [Disjoint set union on cp-algorithms](https://cp-algorithms.com/data_structures/disjoint_set_union.html): path compression, union by rank and why they are so fast.
- [Dijkstra on cp-algorithms](https://cp-algorithms.com/graph/dijkstra.html): the proof and the dense-graph version without a heap.
- [VisuAlgo: union-find](https://visualgo.net/en/ufds): watch the trees flatten as you call find.
- [Cheapest flights within k stops on LeetCode](https://leetcode.com/problems/cheapest-flights-within-k-stops/): Bellman-Ford with a round limit.
