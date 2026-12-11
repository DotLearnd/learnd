---
title: Graphs: BFS, DFS and topological sort
summary: How to store a graph, when to walk it breadth first or depth first, and how to order tasks that depend on each other.
level: intermediate
minutes: 16
problems: number-of-islands, number-of-provinces, rotting-oranges, flood-fill, is-graph-bipartite, course-schedule, course-schedule-ii, topological-sort-kahn-s-algorithm, shortest-path-in-binary-matrix, word-ladder
---
A graph is a set of nodes joined by edges. Trees, grids, maps, course prerequisites and social networks are all graphs. Most graph interview problems come down to two walks, breadth first and depth first, plus a little bookkeeping.

## Storing a graph

Problems usually give you an **edge list**. Turn it into an **adjacency list**: for each node, the list of its neighbours.

```python
from collections import deque

def adjacency(n, edges, directed=False):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)
    return adj

adj = adjacency(5, [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)])
assert adj[3] == [1, 2, 4]
```

```cpp
vector<vector<int>> adjacency(int n, const vector<pair<int, int>>& edges, bool directed = false) {
    vector<vector<int>> adj(n);
    for (auto [u, v] : edges) {
        adj[u].push_back(v);
        if (!directed)
            adj[v].push_back(u);
    }
    return adj;
}
```

```java
class Solution {
    List<List<Integer>> adjacency(int n, int[][] edges, boolean directed) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++)
            adj.add(new ArrayList<>());
        for (int[] e : edges) {
            int u = e[0], v = e[1];
            adj.get(u).add(v);
            if (!directed)
                adj.get(v).add(u);
        }
        return adj;
    }
}
```

```javascript
function adjacency(n, edges, directed = false) {
    const adj = Array.from({ length: n }, () => []);
    for (const [u, v] of edges) {
        adj[u].push(v);
        if (!directed)
            adj[v].push(u);
    }
    return adj;
}

const adj = adjacency(5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]]);
console.assert(JSON.stringify(adj[3]) === "[1,2,4]");
```

A **grid** is a graph too, even though nobody builds the list: each cell's neighbours are the cells up, down, left and right that are inside the grid.

## Breadth-first search (BFS)

BFS explores in rings: first the start, then everything one step away, then everything two steps away, and so on. Use a queue (Python `deque`, C++ `queue`, Java `ArrayDeque`, and in JavaScript an array with a moving `head` index). Because it reaches nodes in order of distance, **BFS gives shortest paths when every edge costs the same**.

```python
def bfs_distances(adj, start):
    dist = [-1] * len(adj)
    dist[start] = 0
    q = deque([start])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == -1:              # mark when you push, not when you pop
                dist[v] = dist[u] + 1
                q.append(v)
    return dist

assert bfs_distances(adj, 0) == [0, 1, 1, 2, 3]
```

```cpp
vector<int> bfs_distances(const vector<vector<int>>& adj, int start) {
    vector<int> dist(adj.size(), -1);
    dist[start] = 0;
    queue<int> q;
    q.push(start);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (dist[v] == -1) {           // mark when you push, not when you pop
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }
    return dist;
}
```

```java
class Solution {
    int[] bfsDistances(List<List<Integer>> adj, int start) {
        int[] dist = new int[adj.size()];
        Arrays.fill(dist, -1);
        dist[start] = 0;
        Deque<Integer> q = new ArrayDeque<>();
        q.add(start);
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int v : adj.get(u)) {
                if (dist[v] == -1) {           // mark when you push, not when you pop
                    dist[v] = dist[u] + 1;
                    q.add(v);
                }
            }
        }
        return dist;
    }
}
```

```javascript
function bfsDistances(adj, start) {
    const dist = new Array(adj.length).fill(-1);
    dist[start] = 0;
    const q = [start];
    let head = 0;                          // q[head] is the front of the queue
    while (head < q.length) {
        const u = q[head++];
        for (const v of adj[u]) {
            if (dist[v] === -1) {          // mark when you push, not when you pop
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }
    return dist;
}

console.assert(JSON.stringify(bfsDistances(adj, 0)) === "[0,1,1,2,3]");
```

The visualizer below runs the same BFS on a grid, where each cell's neighbours are the four cells around it, to find a shortest path.

:::viz bfs-grid

> **Common mistake**: Marking a node as visited when you pop it instead of when you push it. The same node then gets pushed many times, and on a big grid the queue explodes.

### Multi-source BFS

"Rotting oranges" starts from **every** rotten orange at once. Put all the sources in the queue at distance 0 and run one BFS, one ring (one minute) at a time. The answer is the number of rings needed, or -1 if a fresh orange is never reached.

```python
def oranges_rotting(grid):
    rows, cols = len(grid), len(grid[0])
    q = deque((r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2)
    fresh = sum(row.count(1) for row in grid)
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):
            r, c = q.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1

assert oranges_rotting([[2, 1, 1], [1, 1, 0], [0, 1, 1]]) == 4
assert oranges_rotting([[2, 1, 1], [0, 1, 1], [1, 0, 1]]) == -1
```

```cpp
int oranges_rotting(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    queue<pair<int, int>> q;
    int fresh = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 2) q.push({r, c});
            if (grid[r][c] == 1) fresh++;
        }
    int minutes = 0;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.empty() && fresh) {
        for (int k = q.size(); k > 0; k--) {
            auto [r, c] = q.front();
            q.pop();
            for (auto& d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (0 <= nr && nr < rows && 0 <= nc && nc < cols && grid[nr][nc] == 1) {
                    grid[nr][nc] = 2;
                    fresh--;
                    q.push({nr, nc});
                }
            }
        }
        minutes++;
    }
    return fresh == 0 ? minutes : -1;
}
```

```java
class Solution {
    int orangesRotting(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        Deque<int[]> q = new ArrayDeque<>();
        int fresh = 0;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 2) q.add(new int[]{r, c});
                if (grid[r][c] == 1) fresh++;
            }
        int minutes = 0;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!q.isEmpty() && fresh > 0) {
            for (int k = q.size(); k > 0; k--) {
                int[] cell = q.poll();
                int r = cell[0], c = cell[1];
                for (int[] d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    if (0 <= nr && nr < rows && 0 <= nc && nc < cols && grid[nr][nc] == 1) {
                        grid[nr][nc] = 2;
                        fresh--;
                        q.add(new int[]{nr, nc});
                    }
                }
            }
            minutes++;
        }
        return fresh == 0 ? minutes : -1;
    }
}
```

```javascript
function orangesRotting(grid) {
    const rows = grid.length, cols = grid[0].length;
    let q = [];
    let fresh = 0;
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
            if (grid[r][c] === 2) q.push([r, c]);
            if (grid[r][c] === 1) fresh++;
        }
    let minutes = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length && fresh) {
        const next = [];                   // the next ring
        for (const [r, c] of q) {
            for (const [dr, dc] of dirs) {
                const nr = r + dr, nc = c + dc;
                if (0 <= nr && nr < rows && 0 <= nc && nc < cols && grid[nr][nc] === 1) {
                    grid[nr][nc] = 2;
                    fresh--;
                    next.push([nr, nc]);
                }
            }
        }
        q = next;
        minutes++;
    }
    return fresh === 0 ? minutes : -1;
}

console.assert(orangesRotting([[2, 1, 1], [1, 1, 0], [0, 1, 1]]) === 4);
console.assert(orangesRotting([[2, 1, 1], [0, 1, 1], [1, 0, 1]]) === -1);
```

The JavaScript version keeps each ring in its own array and swaps in the next ring when one is finished. It is the same level-by-level BFS, written without a head index.

## Depth-first search (DFS)

DFS follows one path as far as it can, then backs up. It is natural to write with recursion. Use it when you need to **visit everything connected** (counting islands or components) or to explore paths.

```python
def num_islands(grid):
    rows, cols = len(grid), len(grid[0])

    def sink(r, c):
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "1":
            return
        grid[r][c] = "0"                     # mark visited by changing the cell
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count

grid = [list("11000"), list("11000"), list("00100"), list("00011")]
assert num_islands(grid) == 3
```

```cpp
int num_islands(vector<vector<char>>& grid) {
    int rows = grid.size(), cols = grid[0].size();

    function<void(int, int)> sink = [&](int r, int c) {
        if (!(0 <= r && r < rows && 0 <= c && c < cols) || grid[r][c] != '1')
            return;
        grid[r][c] = '0';                    // mark visited by changing the cell
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
    };

    int count = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == '1') {
                count++;
                sink(r, c);
            }
    return count;
}
```

```java
class Solution {
    int numIslands(char[][] grid) {
        int count = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++)
                if (grid[r][c] == '1') {
                    count++;
                    sink(grid, r, c);
                }
        return count;
    }
    private void sink(char[][] grid, int r, int c) {
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length || grid[r][c] != '1')
            return;
        grid[r][c] = '0';                        // mark visited by changing the cell
        sink(grid, r + 1, c); sink(grid, r - 1, c); sink(grid, r, c + 1); sink(grid, r, c - 1);
    }
}
```

```javascript
function numIslands(grid) {
    const rows = grid.length, cols = grid[0].length;

    function sink(r, c) {
        if (!(0 <= r && r < rows && 0 <= c && c < cols) || grid[r][c] !== "1")
            return;
        grid[r][c] = "0";                    // mark visited by changing the cell
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
    }

    let count = 0;
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
            if (grid[r][c] === "1") {
                count++;
                sink(r, c);
            }
    return count;
}

const grid = ["11000", "11000", "00100", "00011"].map(row => row.split(""));
console.assert(numIslands(grid) === 3);
```

> **Warning**: Deep recursion can crash. Python stops at about 1000 nested calls by default, and C++, Java and JavaScript run out of stack somewhere in the thousands to tens of thousands of frames, depending on settings. A 300 by 300 grid of land can recurse 90,000 deep. For big inputs, write the same DFS with your own stack (an array or list you push to and pop from), or use BFS.

## Two-colouring: is the graph bipartite?

Colour the start node 0, its neighbours 1, their neighbours 0, and so on. If an edge ever joins two nodes of the same colour, the graph is not bipartite. Run it from every uncoloured node, because the graph may have several separate pieces.

```python
def is_bipartite(adj):
    color = [-1] * len(adj)
    for s in range(len(adj)):
        if color[s] != -1:
            continue
        color[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if color[v] == -1:
                    color[v] = 1 - color[u]
                    q.append(v)
                elif color[v] == color[u]:
                    return False
    return True

assert is_bipartite([[1, 3], [0, 2], [1, 3], [0, 2]])
assert not is_bipartite([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]])
```

```cpp
bool is_bipartite(const vector<vector<int>>& adj) {
    vector<int> color(adj.size(), -1);
    for (int s = 0; s < (int)adj.size(); s++) {
        if (color[s] != -1)
            continue;
        color[s] = 0;
        queue<int> q;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int v : adj[u]) {
                if (color[v] == -1) {
                    color[v] = 1 - color[u];
                    q.push(v);
                } else if (color[v] == color[u]) {
                    return false;
                }
            }
        }
    }
    return true;
}
```

```java
class Solution {
    boolean isBipartite(int[][] adj) {
        int[] color = new int[adj.length];
        Arrays.fill(color, -1);
        for (int s = 0; s < adj.length; s++) {
            if (color[s] != -1)
                continue;
            color[s] = 0;
            Deque<Integer> q = new ArrayDeque<>();
            q.add(s);
            while (!q.isEmpty()) {
                int u = q.poll();
                for (int v : adj[u]) {
                    if (color[v] == -1) {
                        color[v] = 1 - color[u];
                        q.add(v);
                    } else if (color[v] == color[u]) {
                        return false;
                    }
                }
            }
        }
        return true;
    }
}
```

```javascript
function isBipartite(adj) {
    const color = new Array(adj.length).fill(-1);
    for (let s = 0; s < adj.length; s++) {
        if (color[s] !== -1)
            continue;
        color[s] = 0;
        const q = [s];
        let head = 0;
        while (head < q.length) {
            const u = q[head++];
            for (const v of adj[u]) {
                if (color[v] === -1) {
                    color[v] = 1 - color[u];
                    q.push(v);
                } else if (color[v] === color[u]) {
                    return false;
                }
            }
        }
    }
    return true;
}

console.assert(isBipartite([[1, 3], [0, 2], [1, 3], [0, 2]]));
console.assert(!isBipartite([[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]));
```

## Topological sort: ordering tasks with prerequisites

In a directed graph where an edge `u → v` means "u must come before v", a topological order lists every node after all of its prerequisites. It exists only if there is **no cycle**.

**Kahn's algorithm** repeatedly takes a node with no remaining prerequisites (in-degree 0), adds it to the order, and removes its outgoing edges. If some nodes never reach in-degree 0, they are stuck in a cycle.

```python
def topo_order(n, edges):
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []      # [] means there is a cycle

assert topo_order(4, [(0, 1), (0, 2), (1, 3), (2, 3)]) == [0, 1, 2, 3]
assert topo_order(2, [(0, 1), (1, 0)]) == []
```

```cpp
vector<int> topo_order(int n, const vector<pair<int, int>>& edges) {
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (auto [u, v] : edges) {
        adj[u].push_back(v);
        indeg[v]++;
    }
    queue<int> q;
    for (int i = 0; i < n; i++)
        if (indeg[i] == 0)
            q.push(i);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        order.push_back(u);
        for (int v : adj[u]) {
            indeg[v]--;
            if (indeg[v] == 0)
                q.push(v);
        }
    }
    if ((int)order.size() != n)
        return {};                                // {} means there is a cycle
    return order;
}
```

```java
class Solution {
    List<Integer> topoOrder(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++)
            adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            indeg[e[1]]++;
        }
        Deque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++)
            if (indeg[i] == 0)
                q.add(i);
        List<Integer> order = new ArrayList<>();
        while (!q.isEmpty()) {
            int u = q.poll();
            order.add(u);
            for (int v : adj.get(u)) {
                indeg[v]--;
                if (indeg[v] == 0)
                    q.add(v);
            }
        }
        return order.size() == n ? order : new ArrayList<>();   // empty means there is a cycle
    }
}
```

```javascript
function topoOrder(n, edges) {
    const adj = Array.from({ length: n }, () => []);
    const indeg = new Array(n).fill(0);
    for (const [u, v] of edges) {
        adj[u].push(v);
        indeg[v]++;
    }
    const q = [];
    for (let i = 0; i < n; i++)
        if (indeg[i] === 0)
            q.push(i);
    let head = 0;
    const order = [];
    while (head < q.length) {
        const u = q[head++];
        order.push(u);
        for (const v of adj[u]) {
            indeg[v]--;
            if (indeg[v] === 0)
                q.push(v);
        }
    }
    return order.length === n ? order : [];          // [] means there is a cycle
}

console.assert(JSON.stringify(topoOrder(4, [[0, 1], [0, 2], [1, 3], [2, 3]])) === "[0,1,2,3]");
console.assert(JSON.stringify(topoOrder(2, [[0, 1], [1, 0]])) === "[]");
```

:::viz topo-sort

"Course schedule" asks whether an order exists (is the result non-empty?). "Course schedule II" asks for the order itself. Watch the direction: a pair `[a, b]` meaning "to take a you must first take b" is the edge `b → a`.

## Which walk when

| Question | Use |
|---|---|
| Fewest steps, all steps cost the same | BFS |
| Fewest steps, steps have different costs | Dijkstra (a BFS with a heap) |
| Visit everything connected, count pieces | DFS or BFS |
| Explore all paths, with choices | DFS with backtracking |
| Order with dependencies, detect cycles in a directed graph | topological sort |
| Are two nodes connected, as edges keep arriving | union-find (disjoint set) |

All of the walks here visit each node and edge once: O(V + E) time and O(V) extra space.

## Keep learning

- [Breadth-first search on cp-algorithms](https://cp-algorithms.com/graph/breadth-first-search.html): a compact reference with proofs and applications.
- [Topological sorting on cp-algorithms](https://cp-algorithms.com/graph/topological-sort.html): the DFS-based method, a good companion to Kahn's algorithm.
- [Course schedule on LeetCode](https://leetcode.com/problems/course-schedule/): practise turning prerequisites into edges and detecting a cycle.
- [VisuAlgo](https://visualgo.net/en): step through BFS and DFS on graphs you draw yourself.
