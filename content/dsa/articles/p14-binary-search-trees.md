---
title: Binary search trees
summary: The one rule that makes a BST useful, search and insert and delete, validating with bounds, and why the inorder walk solves half the BST problems.
level: intermediate
minutes: 14
problems: search-in-a-binary-search-tree, insert-into-a-binary-search-tree, delete-node-in-a-bst, floor-and-ceil-in-a-bst, validate-binary-search-tree, kth-smallest-element-in-a-bst, kth-largest-element-in-a-bst, lowest-common-ancestor-of-a-binary-search-tree, convert-sorted-array-to-binary-search-tree, construct-binary-search-tree-from-preorder-traversal, inorder-successor-in-a-bst, binary-search-tree-iterator, two-sum-iv-input-is-a-bst, recover-binary-search-tree, largest-bst-in-a-binary-tree
---
A binary search tree (BST) is a binary tree with one rule: **everything in the left subtree is smaller than the node, and everything in the right subtree is larger.** That rule holds for the whole subtree, not only the children. It turns every search into a walk down one path, so a balanced BST answers in O(log n).

## The rule, and what it buys you

Here is a small node class and a helper that builds a BST by inserting values one at a time.

```python
class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def build(values):
    root = None
    for v in values:
        root = insert(root, v)
    return root

def inorder(root):
    return inorder(root.left) + [root.val] + inorder(root.right) if root else []

tree = build([8, 3, 10, 1, 6, 14, 4, 7, 13])
assert inorder(tree) == [1, 3, 4, 6, 7, 8, 10, 13, 14]
```

```cpp
struct Node {
    int val;
    Node* left;
    Node* right;
    Node(int v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r) {}
};

Node* insert(Node* root, int val) {
    if (root == nullptr) {
        return new Node(val);
    }
    if (val < root->val) {
        root->left = insert(root->left, val);
    } else {
        root->right = insert(root->right, val);
    }
    return root;
}

Node* build(const vector<int>& values) {
    Node* root = nullptr;
    for (int v : values) {
        root = insert(root, v);
    }
    return root;
}

void inorder(Node* root, vector<int>& out) {
    if (root == nullptr) return;
    inorder(root->left, out);
    out.push_back(root->val);
    inorder(root->right, out);
}

vector<int> inorder(Node* root) {
    vector<int> out;
    inorder(root, out);
    return out;
}
```

```java
class Node {
    int val;
    Node left, right;
    Node(int val) { this.val = val; }
    Node(int val, Node left, Node right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}

class Solution {
    Node insert(Node root, int val) {
        if (root == null) {
            return new Node(val);
        }
        if (val < root.val) {
            root.left = insert(root.left, val);
        } else {
            root.right = insert(root.right, val);
        }
        return root;
    }

    Node build(int[] values) {
        Node root = null;
        for (int v : values) {
            root = insert(root, v);
        }
        return root;
    }

    List<Integer> inorder(Node root) {
        List<Integer> out = new ArrayList<>();
        inorder(root, out);
        return out;
    }

    void inorder(Node root, List<Integer> out) {
        if (root == null) return;
        inorder(root.left, out);
        out.add(root.val);
        inorder(root.right, out);
    }
}
```

```javascript
class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function insert(root, val) {
  if (root === null) {
    return new Node(val);
  }
  if (val < root.val) {
    root.left = insert(root.left, val);
  } else {
    root.right = insert(root.right, val);
  }
  return root;
}

function build(values) {
  let root = null;
  for (const v of values) {
    root = insert(root, v);
  }
  return root;
}

function inorder(root) {
  return root ? [...inorder(root.left), root.val, ...inorder(root.right)] : [];
}

const tree = build([8, 3, 10, 1, 6, 14, 4, 7, 13]);
console.assert(inorder(tree).join() === [1, 3, 4, 6, 7, 8, 10, 13, 14].join());
```

The last line is the most useful fact about BSTs: **the inorder walk gives the values in sorted order.** Many "hard" BST problems become array problems once you remember that.

> **Warning**: A BST is only O(log n) when it is balanced. Inserting already sorted values makes a chain, and every operation becomes O(n). Real libraries use self-balancing trees: C++ `std::set` and `std::map` and Java `TreeMap` and `TreeSet` are red-black trees. Python and JavaScript have no built-in balanced BST. In interviews you can say so and assume balance.

## Search, floor and ceil

Search walks left or right and never needs to look at the other side. You do not even need recursion.

```python
def search(root, target):
    while root and root.val != target:
        root = root.left if target < root.val else root.right
    return root

assert search(tree, 6).val == 6
assert search(tree, 5) is None
```

```cpp
Node* searchBST(Node* root, int target) {
    while (root && root->val != target) {
        root = target < root->val ? root->left : root->right;
    }
    return root;
}
```

```java
class Solution {
    Node searchBST(Node root, int target) {
        while (root != null && root.val != target) {
            root = target < root.val ? root.left : root.right;
        }
        return root;
    }
}
```

```javascript
function searchBST(root, target) {
  while (root && root.val !== target) {
    root = target < root.val ? root.left : root.right;
  }
  return root;
}

console.assert(searchBST(tree, 6).val === 6);
console.assert(searchBST(tree, 5) === null);
```

:::viz bst-search

**Floor** is the largest value that is at most the target; **ceil** is the smallest value that is at least it. Walk down as in search, and remember the best candidate each time you move in the useful direction.

```python
def floor_ceil(root, target):
    floor = ceil = None
    while root:
        if root.val == target:
            return root.val, root.val
        if root.val < target:
            floor, root = root.val, root.right
        else:
            ceil, root = root.val, root.left
    return floor, ceil

assert floor_ceil(tree, 5) == (4, 6)
assert floor_ceil(tree, 15) == (14, None)
```

```cpp
// -1 stands for "none" (the values here are positive)
pair<int, int> floorCeil(Node* root, int target) {
    int floorVal = -1, ceilVal = -1;
    while (root) {
        if (root->val == target) {
            return {root->val, root->val};
        }
        if (root->val < target) {
            floorVal = root->val;
            root = root->right;
        } else {
            ceilVal = root->val;
            root = root->left;
        }
    }
    return {floorVal, ceilVal};
}
```

```java
class Solution {
    // returns {floor, ceil}; -1 stands for "none" (the values here are positive)
    int[] floorCeil(Node root, int target) {
        int floorVal = -1, ceilVal = -1;
        while (root != null) {
            if (root.val == target) {
                return new int[] {root.val, root.val};
            }
            if (root.val < target) {
                floorVal = root.val;
                root = root.right;
            } else {
                ceilVal = root.val;
                root = root.left;
            }
        }
        return new int[] {floorVal, ceilVal};
    }
}
```

```javascript
function floorCeil(root, target) {
  let floorVal = null, ceilVal = null;
  while (root) {
    if (root.val === target) {
      return [root.val, root.val];
    }
    if (root.val < target) {
      floorVal = root.val;
      root = root.right;
    } else {
      ceilVal = root.val;
      root = root.left;
    }
  }
  return [floorVal, ceilVal];
}

console.assert(floorCeil(tree, 5).join() === [4, 6].join());
console.assert(floorCeil(tree, 15)[0] === 14 && floorCeil(tree, 15)[1] === null);
```

**Inorder successor** is ceil with a strict "greater than", and the **LCA in a BST** is the first node whose value lies between the two targets: if both are smaller go left, if both are larger go right, otherwise you are there.

## Validate with bounds, not with children

**Validate a BST.** Checking only `left.val < node.val < right.val` is wrong, because a deep node can break the rule with an ancestor. Pass down the allowed range instead.

```python
def is_bst(root, low=float("-inf"), high=float("inf")):
    if root is None:
        return True
    if not low < root.val < high:
        return False
    return is_bst(root.left, low, root.val) and is_bst(root.right, root.val, high)

assert is_bst(tree) is True
bad = Node(5, Node(1), Node(6, Node(3), Node(7)))   # 3 sits right of 5
assert is_bst(bad) is False
```

```cpp
// long long bounds, so a node holding INT_MIN or INT_MAX still fits strictly inside
bool isBST(Node* root, long long low = LLONG_MIN, long long high = LLONG_MAX) {
    if (root == nullptr) {
        return true;
    }
    if (!(low < root->val && root->val < high)) {
        return false;
    }
    return isBST(root->left, low, root->val) && isBST(root->right, root->val, high);
}
```

```java
class Solution {
    boolean isBST(Node root) {
        return isBST(root, Long.MIN_VALUE, Long.MAX_VALUE);
    }

    // long bounds, so a node holding Integer.MIN_VALUE or MAX_VALUE still fits strictly inside
    boolean isBST(Node root, long low, long high) {
        if (root == null) {
            return true;
        }
        if (!(low < root.val && root.val < high)) {
            return false;
        }
        return isBST(root.left, low, root.val) && isBST(root.right, root.val, high);
    }
}
```

```javascript
function isBST(root, low = -Infinity, high = Infinity) {
  if (root === null) {
    return true;
  }
  if (!(low < root.val && root.val < high)) {
    return false;
  }
  return isBST(root.left, low, root.val) && isBST(root.right, root.val, high);
}

console.assert(isBST(tree) === true);
const bad = new Node(5, new Node(1), new Node(6, new Node(3), new Node(7))); // 3 sits right of 5
console.assert(isBST(bad) === false);
```

> **Common mistake**: Comparing each node only with its own children. The tree above passes that check at every node and is still not a BST.

## Inorder walks: kth smallest and two sum

Because inorder is sorted, the kth smallest is the kth value an inorder walk produces. An iterative walk lets you stop as soon as you reach it.

```python
def kth_smallest(root, k):
    stack = []
    while True:
        while root:
            stack.append(root)
            root = root.left
        root = stack.pop()
        k -= 1
        if k == 0:
            return root.val
        root = root.right

assert kth_smallest(tree, 3) == 4
```

```cpp
int kthSmallest(Node* root, int k) {
    stack<Node*> st;
    while (true) {
        while (root) {
            st.push(root);
            root = root->left;
        }
        root = st.top();
        st.pop();
        k--;
        if (k == 0) {
            return root->val;
        }
        root = root->right;
    }
}
```

```java
class Solution {
    int kthSmallest(Node root, int k) {
        Deque<Node> stack = new ArrayDeque<>();
        while (true) {
            while (root != null) {
                stack.push(root);
                root = root.left;
            }
            root = stack.pop();
            k--;
            if (k == 0) {
                return root.val;
            }
            root = root.right;
        }
    }
}
```

```javascript
function kthSmallest(root, k) {
  const stack = [];
  while (true) {
    while (root) {
      stack.push(root);
      root = root.left;
    }
    root = stack.pop();
    k--;
    if (k === 0) {
      return root.val;
    }
    root = root.right;
  }
}

console.assert(kthSmallest(tree, 3) === 4);
```

That same stack is the **BST iterator** problem: keep it as the iterator's state, and `next()` does one pop plus "push the left spine of the right child". Each node is pushed and popped once, so it is O(1) on average and O(h) memory. For the **kth largest**, walk right first instead of left (a reverse inorder).

**Two sum in a BST** can then be two pointers on the sorted inorder list, or two iterators, one forward and one backward.

```python
def two_sum_bst(root, k):
    vals = inorder(root)
    i, j = 0, len(vals) - 1
    while i < j:
        s = vals[i] + vals[j]
        if s == k:
            return True
        i, j = (i + 1, j) if s < k else (i, j - 1)
    return False

assert two_sum_bst(tree, 17) is True     # 3 + 14
assert two_sum_bst(tree, 100) is False
```

```cpp
bool twoSumBST(Node* root, int k) {
    vector<int> vals = inorder(root);
    int i = 0, j = (int)vals.size() - 1;
    while (i < j) {
        int s = vals[i] + vals[j];
        if (s == k) {
            return true;
        }
        if (s < k) i++;
        else j--;
    }
    return false;
}
```

```java
class Solution {
    boolean twoSumBST(Node root, int k) {
        List<Integer> vals = inorder(root);
        int i = 0, j = vals.size() - 1;
        while (i < j) {
            int s = vals.get(i) + vals.get(j);
            if (s == k) {
                return true;
            }
            if (s < k) i++;
            else j--;
        }
        return false;
    }
}
```

```javascript
function twoSumBST(root, k) {
  const vals = inorder(root);
  let i = 0, j = vals.length - 1;
  while (i < j) {
    const s = vals[i] + vals[j];
    if (s === k) {
      return true;
    }
    if (s < k) i++;
    else j--;
  }
  return false;
}

console.assert(twoSumBST(tree, 17) === true); // 3 + 14
console.assert(twoSumBST(tree, 100) === false);
```

## Deleting a node

There are three cases. A leaf just goes. A node with one child is replaced by that child. A node with two children takes the value of its **inorder successor** (the smallest value in its right subtree), and then that successor is deleted from the right subtree.

```python
def delete(root, key):
    if root is None:
        return None
    if key < root.val:
        root.left = delete(root.left, key)
    elif key > root.val:
        root.right = delete(root.right, key)
    else:
        if root.left is None:
            return root.right
        if root.right is None:
            return root.left
        succ = root.right
        while succ.left:
            succ = succ.left
        root.val = succ.val
        root.right = delete(root.right, succ.val)
    return root

t = build([8, 3, 10, 1, 6, 14, 4, 7, 13])
t = delete(t, 3)          # two children
t = delete(t, 14)         # one child
t = delete(t, 1)          # leaf
assert inorder(t) == [4, 6, 7, 8, 10, 13]
assert is_bst(t)
```

```cpp
// (named deleteNode because delete is a keyword; freeing memory is left out to keep it short)
Node* deleteNode(Node* root, int key) {
    if (root == nullptr) {
        return nullptr;
    }
    if (key < root->val) {
        root->left = deleteNode(root->left, key);
    } else if (key > root->val) {
        root->right = deleteNode(root->right, key);
    } else {
        if (root->left == nullptr) {
            return root->right;
        }
        if (root->right == nullptr) {
            return root->left;
        }
        Node* succ = root->right;
        while (succ->left) {
            succ = succ->left;
        }
        root->val = succ->val;
        root->right = deleteNode(root->right, succ->val);
    }
    return root;
}
```

```java
class Solution {
    Node deleteNode(Node root, int key) {
        if (root == null) {
            return null;
        }
        if (key < root.val) {
            root.left = deleteNode(root.left, key);
        } else if (key > root.val) {
            root.right = deleteNode(root.right, key);
        } else {
            if (root.left == null) {
                return root.right;
            }
            if (root.right == null) {
                return root.left;
            }
            Node succ = root.right;
            while (succ.left != null) {
                succ = succ.left;
            }
            root.val = succ.val;
            root.right = deleteNode(root.right, succ.val);
        }
        return root;
    }
}
```

```javascript
// (named deleteNode because delete is a keyword)
function deleteNode(root, key) {
  if (root === null) {
    return null;
  }
  if (key < root.val) {
    root.left = deleteNode(root.left, key);
  } else if (key > root.val) {
    root.right = deleteNode(root.right, key);
  } else {
    if (root.left === null) {
      return root.right;
    }
    if (root.right === null) {
      return root.left;
    }
    let succ = root.right;
    while (succ.left) {
      succ = succ.left;
    }
    root.val = succ.val;
    root.right = deleteNode(root.right, succ.val);
  }
  return root;
}

let t = build([8, 3, 10, 1, 6, 14, 4, 7, 13]);
t = deleteNode(t, 3);  // two children
t = deleteNode(t, 14); // one child
t = deleteNode(t, 1);  // leaf
console.assert(inorder(t).join() === [4, 6, 7, 8, 10, 13].join());
console.assert(isBST(t));
```

## Building a balanced BST

From a sorted array, the middle value is the root; the left half builds the left subtree and the right half the right one. The result has height about log n.

```python
def sorted_to_bst(nums, lo=0, hi=None):
    if hi is None:
        hi = len(nums) - 1
    if lo > hi:
        return None
    mid = (lo + hi) // 2
    return Node(nums[mid], sorted_to_bst(nums, lo, mid - 1), sorted_to_bst(nums, mid + 1, hi))

def height(root):
    return 1 + max(height(root.left), height(root.right)) if root else 0

b = sorted_to_bst(list(range(1, 16)))
assert inorder(b) == list(range(1, 16)) and height(b) == 4
```

```cpp
Node* sortedToBST(const vector<int>& nums, int lo, int hi) {
    if (lo > hi) {
        return nullptr;
    }
    int mid = lo + (hi - lo) / 2;
    return new Node(nums[mid], sortedToBST(nums, lo, mid - 1), sortedToBST(nums, mid + 1, hi));
}

Node* sortedToBST(const vector<int>& nums) {
    return sortedToBST(nums, 0, (int)nums.size() - 1);
}

int height(Node* root) {
    return root ? 1 + max(height(root->left), height(root->right)) : 0;
}
```

```java
class Solution {
    Node sortedToBST(int[] nums) {
        return sortedToBST(nums, 0, nums.length - 1);
    }

    Node sortedToBST(int[] nums, int lo, int hi) {
        if (lo > hi) {
            return null;
        }
        int mid = lo + (hi - lo) / 2;
        return new Node(nums[mid], sortedToBST(nums, lo, mid - 1), sortedToBST(nums, mid + 1, hi));
    }

    int height(Node root) {
        return root != null ? 1 + Math.max(height(root.left), height(root.right)) : 0;
    }
}
```

```javascript
function sortedToBST(nums, lo = 0, hi = nums.length - 1) {
  if (lo > hi) {
    return null;
  }
  const mid = Math.floor((lo + hi) / 2);
  return new Node(nums[mid], sortedToBST(nums, lo, mid - 1), sortedToBST(nums, mid + 1, hi));
}

function height(root) {
  return root ? 1 + Math.max(height(root.left), height(root.right)) : 0;
}

const nums15 = Array.from({ length: 15 }, (_, i) => i + 1);
const b = sortedToBST(nums15);
console.assert(inorder(b).join() === nums15.join() && height(b) === 4);
```

**Construct from preorder** uses the bounds idea again: read values in order, and a value belongs in the current subtree only while it is below the upper bound.

## Checklist

- Does the inorder (sorted) order turn this into an array problem?
- Am I validating with bounds passed down from ancestors?
- Can I walk one path down instead of visiting the whole tree?
- For delete: which of the three cases am I in?

## Keep learning

- [VisuAlgo: binary search tree](https://visualgo.net/en/bst): insert, search and delete step by step, including the two-children case.
- [Validate binary search tree on LeetCode](https://leetcode.com/problems/validate-binary-search-tree/): the bounds idea in practice.
- [Delete node in a BST on LeetCode](https://leetcode.com/problems/delete-node-in-a-bst/): all three delete cases.
- [std::set on cppreference](https://en.cppreference.com/w/cpp/container/set): the balanced BST that C++ gives you for free.
