---
title: Binary tree traversals and recursive thinking
summary: Preorder, inorder, postorder and level order, plus the "ask the children, then combine" style that solves most tree problems in a few lines.
level: intermediate
minutes: 15
problems: binary-tree-inorder-traversal, binary-tree-level-order-traversal, maximum-depth-of-binary-tree, balanced-binary-tree, diameter-of-binary-tree, binary-tree-right-side-view, lowest-common-ancestor-of-a-binary-tree, binary-tree-maximum-path-sum, validate-binary-search-tree
---
A binary tree node has a value and up to two children. Trees in test cases are usually written level by level, with a null marker (`None`, `null`) for a missing child; this is the format LeetCode uses. Here is the node class in each language, plus a small `build` helper that turns such a list into a tree. The later examples on this page reuse both.

```python
from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def build(values):
    """Level-order list (with None for gaps) to a tree."""
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    q = deque([root])
    i = 1
    while q and i < len(values):
        node = q.popleft()
        for side in ("left", "right"):
            if i < len(values) and values[i] is not None:
                child = TreeNode(values[i])
                setattr(node, side, child)
                q.append(child)
            i += 1
    return root
```

```cpp
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int x = 0, TreeNode* l = nullptr, TreeNode* r = nullptr)
        : val(x), left(l), right(r) {}
};

// Level-order list (with nullopt for gaps) to a tree.
TreeNode* build(const vector<optional<int>>& values) {
    if (values.empty() || !values[0])
        return nullptr;
    TreeNode* root = new TreeNode(*values[0]);
    queue<TreeNode*> q;
    q.push(root);
    size_t i = 1;
    while (!q.empty() && i < values.size()) {
        TreeNode* node = q.front();
        q.pop();
        for (TreeNode** side : {&node->left, &node->right}) {
            if (i < values.size() && values[i]) {
                TreeNode* child = new TreeNode(*values[i]);
                *side = child;
                q.push(child);
            }
            i++;
        }
    }
    return root;
}
```

```java
class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}

class Trees {
    // Level-order list (with null for gaps) to a tree.
    static TreeNode build(Integer... values) {
        if (values.length == 0 || values[0] == null)
            return null;
        TreeNode root = new TreeNode(values[0]);
        Deque<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        int i = 1;
        while (!q.isEmpty() && i < values.length) {
            TreeNode node = q.poll();
            for (int side = 0; side < 2; side++) {
                if (i < values.length && values[i] != null) {
                    TreeNode child = new TreeNode(values[i]);
                    if (side == 0) node.left = child; else node.right = child;
                    q.add(child);
                }
                i++;
            }
        }
        return root;
    }
}
```

```javascript
class TreeNode {
    constructor(val = 0, left = null, right = null) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}

// Level-order list (with null for gaps) to a tree.
function build(values) {
    if (!values.length || values[0] === null)
        return null;
    const root = new TreeNode(values[0]);
    const q = [root];
    let head = 0;               // q[head] is the front of the queue
    let i = 1;
    while (head < q.length && i < values.length) {
        const node = q[head++];
        for (const side of ["left", "right"]) {
            if (i < values.length && values[i] !== null) {
                const child = new TreeNode(values[i]);
                node[side] = child;
                q.push(child);
            }
            i++;
        }
    }
    return root;
}
```

JavaScript has no built-in queue, so the examples use an array plus a `head` index. `shift()` would also work, but it moves every element, which costs O(n) per call on a big queue.

## The three depth-first orders

They differ only in **when you handle the node** compared with its children.

| Order | Visit | Typical use |
|---|---|---|
| Preorder | node, left, right | copying or serialising a tree |
| Inorder | left, node, right | a BST gives sorted order |
| Postorder | left, right, node | anything that needs the children's answers first (heights, deleting) |

```python
def inorder(root):
    out = []
    def go(node):
        if not node:
            return
        go(node.left)
        out.append(node.val)
        go(node.right)
    go(root)
    return out

t = build([4, 2, 6, 1, 3, 5, 7])
assert inorder(t) == [1, 2, 3, 4, 5, 6, 7]
```

```cpp
vector<int> inorder(TreeNode* root) {
    vector<int> out;
    function<void(TreeNode*)> go = [&](TreeNode* node) {
        if (!node)
            return;
        go(node->left);
        out.push_back(node->val);
        go(node->right);
    };
    go(root);
    return out;
}
```

```java
class Solution {
    List<Integer> inorder(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        go(root, out);
        return out;
    }
    private void go(TreeNode node, List<Integer> out) {
        if (node == null)
            return;
        go(node.left, out);
        out.add(node.val);
        go(node.right, out);
    }
}
```

```javascript
function inorder(root) {
    const out = [];
    function go(node) {
        if (!node)
            return;
        go(node.left);
        out.push(node.val);
        go(node.right);
    }
    go(root);
    return out;
}

const t = build([4, 2, 6, 1, 3, 5, 7]);
console.assert(JSON.stringify(inorder(t)) === "[1,2,3,4,5,6,7]");
```

:::viz tree-inorder

Move the `out` line above the two calls and you get preorder; move it below them and you get postorder. Nothing else changes.

Interviewers sometimes ask for an iterative version. Inorder with an explicit stack: go left as far as possible pushing nodes, pop one, visit it, then move to its right child.

```python
def inorder_iter(root):
    out, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out

assert inorder_iter(t) == [1, 2, 3, 4, 5, 6, 7]
```

```cpp
vector<int> inorder_iter(TreeNode* root) {
    vector<int> out;
    vector<TreeNode*> stack;
    TreeNode* node = root;
    while (!stack.empty() || node) {
        while (node) {
            stack.push_back(node);
            node = node->left;
        }
        node = stack.back();
        stack.pop_back();
        out.push_back(node->val);
        node = node->right;
    }
    return out;
}
```

```java
class Solution {
    List<Integer> inorderIter(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = root;
        while (!stack.isEmpty() || node != null) {
            while (node != null) {
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            out.add(node.val);
            node = node.right;
        }
        return out;
    }
}
```

```javascript
function inorderIter(root) {
    const out = [], stack = [];
    let node = root;
    while (stack.length || node) {
        while (node) {
            stack.push(node);
            node = node.left;
        }
        node = stack.pop();
        out.push(node.val);
        node = node.right;
    }
    return out;
}

console.assert(JSON.stringify(inorderIter(t)) === "[1,2,3,4,5,6,7]");
```

## Level order (breadth first)

Use a queue. Process the tree one level at a time by noting how many nodes the queue holds when a level starts.

```python
def level_order(root):
    if not root:
        return []
    out, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):        # exactly the nodes of this level
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        out.append(level)
    return out

assert level_order(t) == [[4], [2, 6], [1, 3, 5, 7]]
```

```cpp
vector<vector<int>> level_order(TreeNode* root) {
    if (!root)
        return {};
    vector<vector<int>> out;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        vector<int> level;
        for (int k = q.size(); k > 0; k--) {     // exactly the nodes of this level
            TreeNode* node = q.front();
            q.pop();
            level.push_back(node->val);
            if (node->left)
                q.push(node->left);
            if (node->right)
                q.push(node->right);
        }
        out.push_back(level);
    }
    return out;
}
```

```java
class Solution {
    List<List<Integer>> levelOrder(TreeNode root) {
        List<List<Integer>> out = new ArrayList<>();
        if (root == null)
            return out;
        Deque<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        while (!q.isEmpty()) {
            List<Integer> level = new ArrayList<>();
            for (int k = q.size(); k > 0; k--) {     // exactly the nodes of this level
                TreeNode node = q.poll();
                level.add(node.val);
                if (node.left != null)
                    q.add(node.left);
                if (node.right != null)
                    q.add(node.right);
            }
            out.add(level);
        }
        return out;
    }
}
```

```javascript
function levelOrder(root) {
    if (!root)
        return [];
    const out = [], q = [root];
    let head = 0;
    while (head < q.length) {
        const level = [];
        for (let k = q.length - head; k > 0; k--) {   // exactly the nodes of this level
            const node = q[head++];
            level.push(node.val);
            if (node.left)
                q.push(node.left);
            if (node.right)
                q.push(node.right);
        }
        out.push(level);
    }
    return out;
}

console.assert(JSON.stringify(levelOrder(t)) === "[[4],[2,6],[1,3,5,7]]");
```

:::viz tree-level-order

Right side view is the last value of each level. Zigzag order reverses every other level. Left view is the first value of each level.

## "Ask the children, then combine"

Most tree problems are solved by a recursive function that **trusts** its calls on the left and right subtrees and combines their answers. Decide two things: what to return for an empty tree, and how to combine.

```python
def max_depth(root):
    if not root:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))

assert max_depth(t) == 3
```

```cpp
int max_depth(TreeNode* root) {
    if (!root)
        return 0;
    return 1 + max(max_depth(root->left), max_depth(root->right));
}
```

```java
class Solution {
    int maxDepth(TreeNode root) {
        if (root == null)
            return 0;
        return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
    }
}
```

```javascript
function maxDepth(root) {
    if (!root)
        return 0;
    return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}

console.assert(maxDepth(t) === 3);
```

### Returning one thing, tracking another

Sometimes what the parent needs is not the final answer. For the **diameter** (the longest path between any two nodes, counted in edges), a parent needs each child's *height*, but the answer is the best `left height + right height` seen at any node. Return the height and update the answer on the side.

```python
def diameter(root):
    best = 0
    def height(node):
        nonlocal best
        if not node:
            return 0
        l, r = height(node.left), height(node.right)
        best = max(best, l + r)        # longest path that bends at this node
        return 1 + max(l, r)           # what the parent needs
    height(root)
    return best

assert diameter(build([1, 2, 3, 4, 5])) == 3
```

```cpp
int diameter(TreeNode* root) {
    int best = 0;
    function<int(TreeNode*)> height = [&](TreeNode* node) {
        if (!node)
            return 0;
        int l = height(node->left), r = height(node->right);
        best = max(best, l + r);       // longest path that bends at this node
        return 1 + max(l, r);          // what the parent needs
    };
    height(root);
    return best;
}
```

```java
class Solution {
    private int best;

    int diameter(TreeNode root) {
        best = 0;
        height(root);
        return best;
    }
    private int height(TreeNode node) {
        if (node == null)
            return 0;
        int l = height(node.left), r = height(node.right);
        best = Math.max(best, l + r);  // longest path that bends at this node
        return 1 + Math.max(l, r);     // what the parent needs
    }
}
```

```javascript
function diameter(root) {
    let best = 0;
    function height(node) {
        if (!node)
            return 0;
        const l = height(node.left), r = height(node.right);
        best = Math.max(best, l + r);  // longest path that bends at this node
        return 1 + Math.max(l, r);     // what the parent needs
    }
    height(root);
    return best;
}

console.assert(diameter(build([1, 2, 3, 4, 5])) === 3);
```

Python needs `nonlocal` to let the inner function change `best`. C++ captures it by reference (`[&]`), Java keeps it in a field, and JavaScript closures can assign to it directly.

**Balanced tree** uses the same shape: return the height, or -1 as a signal that a subtree is already unbalanced so the parents can stop early. **Maximum path sum** is the diameter idea with node values instead of edge counts, and with negative branches clipped to 0.

## Passing information down

The other direction: some problems need facts from the ancestors, so you pass them down as arguments. To validate a binary search tree, each node must lie inside a range set by all of its ancestors.

```python
def is_valid_bst(root, low=float("-inf"), high=float("inf")):
    if not root:
        return True
    if not (low < root.val < high):
        return False
    return is_valid_bst(root.left, low, root.val) and is_valid_bst(root.right, root.val, high)

assert is_valid_bst(t)
assert not is_valid_bst(build([5, 1, 4, None, None, 3, 6]))
```

```cpp
bool is_valid_bst(TreeNode* root, long long low = LLONG_MIN, long long high = LLONG_MAX) {
    if (!root)
        return true;
    if (!(low < root->val && root->val < high))
        return false;
    return is_valid_bst(root->left, low, root->val) && is_valid_bst(root->right, root->val, high);
}
```

```java
class Solution {
    boolean isValidBst(TreeNode root) {
        return isValidBst(root, Long.MIN_VALUE, Long.MAX_VALUE);
    }
    boolean isValidBst(TreeNode root, long low, long high) {
        if (root == null)
            return true;
        if (!(low < root.val && root.val < high))
            return false;
        return isValidBst(root.left, low, root.val) && isValidBst(root.right, root.val, high);
    }
}
```

```javascript
function isValidBst(root, low = -Infinity, high = Infinity) {
    if (!root)
        return true;
    if (!(low < root.val && root.val < high))
        return false;
    return isValidBst(root.left, low, root.val) && isValidBst(root.right, root.val, high);
}

console.assert(isValidBst(t));
console.assert(!isValidBst(build([5, 1, 4, null, null, 3, 6])));
```

The C++ and Java versions use 64-bit bounds so that a node holding the smallest or largest `int` still fits strictly inside the starting range.

> **Common mistake**: Checking only that each node is bigger than its left child and smaller than its right child. That accepts a tree where a deep node breaks the rule against a grandparent. The range must come from all the ancestors.

## Lowest common ancestor

Ask each subtree: "did you find p or q?" If both sides say yes, the current node is where their paths split, so it is the answer. If only one side found something, pass that up.

```python
def lca(root, p, q):
    if not root or root is p or root is q:
        return root
    left, right = lca(root.left, p, q), lca(root.right, p, q)
    if left and right:
        return root
    return left or right

two, seven = t.left, t.right.right
assert lca(t, two, seven) is t
assert lca(t, two, two.right).val == 2
```

```cpp
TreeNode* lca(TreeNode* root, TreeNode* p, TreeNode* q) {
    if (!root || root == p || root == q)
        return root;
    TreeNode* left = lca(root->left, p, q);
    TreeNode* right = lca(root->right, p, q);
    if (left && right)
        return root;
    return left ? left : right;
}
```

```java
class Solution {
    TreeNode lca(TreeNode root, TreeNode p, TreeNode q) {
        if (root == null || root == p || root == q)
            return root;
        TreeNode left = lca(root.left, p, q), right = lca(root.right, p, q);
        if (left != null && right != null)
            return root;
        return left != null ? left : right;
    }
}
```

```javascript
function lca(root, p, q) {
    if (!root || root === p || root === q)
        return root;
    const left = lca(root.left, p, q), right = lca(root.right, p, q);
    if (left && right)
        return root;
    return left || right;
}

const two = t.left, seven = t.right.right;
console.assert(lca(t, two, seven) === t);
console.assert(lca(t, two, two.right).val === 2);
```

The comparisons are by identity (the same node object), not by value, because two different nodes may hold equal values.

## Costs

Every traversal touches each node once: O(n) time. Recursion uses O(h) space for the call stack, where h is the height: O(log n) for a balanced tree but O(n) for a tree shaped like a line. Level order uses O(w) for the queue, where w is the widest level.

## Keep learning

- [Binary tree level order traversal on LeetCode](https://leetcode.com/problems/binary-tree-level-order-traversal/): practise the level-by-level queue loop until you can write it without thinking.
- [Lowest common ancestor of a binary tree on LeetCode](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/): a great test of the "ask the children" style.
- [VisuAlgo](https://visualgo.net/en): animated binary trees and BSTs you can step through.
- [Video explanations of tree traversals](https://www.youtube.com/results?search_query=binary+tree+preorder+inorder+postorder+traversal): see the three orders traced on a drawing.
