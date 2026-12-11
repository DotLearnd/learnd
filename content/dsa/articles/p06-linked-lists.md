---
title: Linked list techniques
summary: Dummy heads, fast and slow pointers, and in-place reversal, the three tools behind almost every linked list problem.
level: beginner
minutes: 13
problems: reverse-linked-list, middle-of-the-linked-list, merge-two-sorted-lists, remove-nth-node-from-end-of-list, linked-list-cycle, linked-list-cycle-ii, palindrome-linked-list, reorder-list, reverse-nodes-in-k-group
---
Linked list problems rarely need clever algorithms. They need careful pointer handling. Three tools cover nearly all of them, and drawing boxes and arrows on paper covers the rest.

In interview judges, a list node looks like this. The two helpers turn an array into a list and back, which makes testing easy:

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(values):
    dummy = ListNode()
    cur = dummy
    for v in values:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

assert to_list(build([1, 2, 3])) == [1, 2, 3]
```

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int val = 0, ListNode* next = nullptr) : val(val), next(next) {}
};

ListNode* build(const vector<int>& values) {
    ListNode dummy;
    ListNode* cur = &dummy;
    for (int v : values) {
        cur->next = new ListNode(v);
        cur = cur->next;
    }
    return dummy.next;
}

vector<int> toList(ListNode* head) {
    vector<int> out;
    while (head) {
        out.push_back(head->val);
        head = head->next;
    }
    return out;
}
```

```java
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class Solution {
    static ListNode build(int[] values) {
        ListNode dummy = new ListNode();
        ListNode cur = dummy;
        for (int v : values) {
            cur.next = new ListNode(v);
            cur = cur.next;
        }
        return dummy.next;
    }

    static List<Integer> toList(ListNode head) {
        List<Integer> out = new ArrayList<>();
        while (head != null) {
            out.add(head.val);
            head = head.next;
        }
        return out;
    }
}
```

```javascript
class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

function build(values) {
  const dummy = new ListNode();
  let cur = dummy;
  for (const v of values) {
    cur.next = new ListNode(v);
    cur = cur.next;
  }
  return dummy.next;
}

function toList(head) {
  const out = [];
  while (head) {
    out.push(head.val);
    head = head.next;
  }
  return out;
}

console.assert(JSON.stringify(toList(build([1, 2, 3]))) === JSON.stringify([1, 2, 3]));
```

## Tool 1: the dummy head

Whenever the head itself might change (deleting the first node, merging, inserting at the front), create a fake node before the head. Then every real node has a previous node, and there is no special case. Return `dummy.next` at the end. You can see it in `build` above.

```python
def merge_two(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b                 # attach whatever is left
    return dummy.next

assert to_list(merge_two(build([1, 2, 4]), build([1, 3, 4]))) == [1, 1, 2, 3, 4, 4]
```

```cpp
ListNode* mergeTwo(ListNode* a, ListNode* b) {
    ListNode dummy;
    ListNode* tail = &dummy;
    while (a && b) {
        if (a->val <= b->val) {
            tail->next = a;
            a = a->next;
        } else {
            tail->next = b;
            b = b->next;
        }
        tail = tail->next;
    }
    tail->next = a ? a : b;            // attach whatever is left
    return dummy.next;
}
```

```java
class Solution {
    public ListNode mergeTwo(ListNode a, ListNode b) {
        ListNode dummy = new ListNode();
        ListNode tail = dummy;
        while (a != null && b != null) {
            if (a.val <= b.val) {
                tail.next = a;
                a = a.next;
            } else {
                tail.next = b;
                b = b.next;
            }
            tail = tail.next;
        }
        tail.next = (a != null) ? a : b;   // attach whatever is left
        return dummy.next;
    }
}
```

```javascript
function mergeTwo(a, b) {
  const dummy = new ListNode();
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a ?? b;                // attach whatever is left
  return dummy.next;
}

console.assert(JSON.stringify(toList(mergeTwo(build([1, 2, 4]), build([1, 3, 4])))) === JSON.stringify([1, 1, 2, 3, 4, 4]));
```

## Tool 2: reversing in place

Walk the list and turn each arrow around. You need three variables: the node before, the current node, and the one after (saved before you overwrite `cur.next`).

```python
def reverse(head):
    prev = None
    cur = head
    while cur:
        nxt = cur.next      # save before breaking the link
        cur.next = prev     # turn the arrow around
        prev, cur = cur, nxt
    return prev             # the old tail is the new head

assert to_list(reverse(build([1, 2, 3, 4]))) == [4, 3, 2, 1]
assert reverse(None) is None
```

```cpp
ListNode* reverse(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* cur = head;
    while (cur) {
        ListNode* nxt = cur->next;   // save before breaking the link
        cur->next = prev;            // turn the arrow around
        prev = cur;
        cur = nxt;
    }
    return prev;                     // the old tail is the new head
}
```

```java
class Solution {
    public ListNode reverse(ListNode head) {
        ListNode prev = null;
        ListNode cur = head;
        while (cur != null) {
            ListNode nxt = cur.next;     // save before breaking the link
            cur.next = prev;             // turn the arrow around
            prev = cur;
            cur = nxt;
        }
        return prev;                     // the old tail is the new head
    }
}
```

```javascript
function reverse(head) {
  let prev = null;
  let cur = head;
  while (cur) {
    const nxt = cur.next;     // save before breaking the link
    cur.next = prev;          // turn the arrow around
    prev = cur;
    cur = nxt;
  }
  return prev;                // the old tail is the new head
}

console.assert(JSON.stringify(toList(reverse(build([1, 2, 3, 4])))) === JSON.stringify([4, 3, 2, 1]));
console.assert(reverse(null) === null);
```

:::viz reverse-linked-list

Write this until you can do it without thinking. Palindrome list, reorder list and reverse in k-groups all reuse it. It runs in O(n) time and O(1) extra space.

## Tool 3: fast and slow pointers

Move `slow` one step and `fast` two steps at a time.

**Find the middle.** When `fast` reaches the end, `slow` is in the middle.

```python
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow

assert middle(build([1, 2, 3, 4, 5])).val == 3
assert middle(build([1, 2, 3, 4, 5, 6])).val == 4     # second middle for even length
```

```cpp
ListNode* middle(ListNode* head) {
    ListNode* slow = head;
    ListNode* fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}
```

```java
class Solution {
    public ListNode middle(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
        }
        return slow;
    }
}
```

```javascript
function middle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}

console.assert(middle(build([1, 2, 3, 4, 5])).val === 3);
console.assert(middle(build([1, 2, 3, 4, 5, 6])).val === 4);     // second middle for even length
```

**Detect a cycle (Floyd).** If there is a loop, the fast pointer gains one step per round on the slow one, so it must catch it. If there is no loop, fast reaches the end.

**Find where the cycle starts.** After they meet, move one pointer back to the head and step both one at a time; they meet at the start of the cycle. The reason: if the distance from head to the cycle start is `a` and the meeting point is `b` steps into the cycle of length `c`, the slow pointer walked `a + b` and the fast one walked twice that, which forces `a` to equal `c - b` plus whole laps. So walking `a` more steps from the meeting point lands on the start.

Note that the check is whether the two pointers are the **same node** (`is` in Python, pointer or reference equality with `==` in C++ and Java, `===` in JavaScript), not whether they hold equal values.

```python
def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            slow = head
            while slow is not fast:
                slow, fast = slow.next, fast.next
            return slow
    return None

nodes = build([3, 2, 0, -4])
tail = nodes
while tail.next:
    tail = tail.next
tail.next = nodes.next          # -4 points back to 2
assert cycle_start(nodes).val == 2
```

```cpp
ListNode* cycleStart(ListNode* head) {
    ListNode* slow = head;
    ListNode* fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            slow = head;
            while (slow != fast) {
                slow = slow->next;
                fast = fast->next;
            }
            return slow;
        }
    }
    return nullptr;
}
```

```java
class Solution {
    public ListNode cycleStart(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) {
                slow = head;
                while (slow != fast) {
                    slow = slow.next;
                    fast = fast.next;
                }
                return slow;
            }
        }
        return null;
    }
}
```

```javascript
function cycleStart(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      slow = head;
      while (slow !== fast) {
        slow = slow.next;
        fast = fast.next;
      }
      return slow;
    }
  }
  return null;
}

const nodes = build([3, 2, 0, -4]);
let tail = nodes;
while (tail.next) tail = tail.next;
tail.next = nodes.next;          // -4 points back to 2
console.assert(cycleStart(nodes).val === 2);
```

**Nth node from the end.** Move `fast` n steps ahead first, then move both until `fast` reaches the end. `slow` is now just before the node to remove. Start both at a dummy head so removing the first node needs no special case.

```python
def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    slow = fast = dummy
    for _ in range(n):
        fast = fast.next
    while fast.next:
        slow, fast = slow.next, fast.next
    slow.next = slow.next.next
    return dummy.next

assert to_list(remove_nth_from_end(build([1, 2, 3, 4, 5]), 2)) == [1, 2, 3, 5]
assert to_list(remove_nth_from_end(build([1]), 1)) == []
```

```cpp
ListNode* removeNthFromEnd(ListNode* head, int n) {
    ListNode dummy(0, head);
    ListNode* slow = &dummy;
    ListNode* fast = &dummy;
    for (int i = 0; i < n; i++)
        fast = fast->next;
    while (fast->next) {
        slow = slow->next;
        fast = fast->next;
    }
    slow->next = slow->next->next;   // (in production code, delete the removed node)
    return dummy.next;
}
```

```java
class Solution {
    public ListNode removeNthFromEnd(ListNode head, int n) {
        ListNode dummy = new ListNode(0, head);
        ListNode slow = dummy, fast = dummy;
        for (int i = 0; i < n; i++)
            fast = fast.next;
        while (fast.next != null) {
            slow = slow.next;
            fast = fast.next;
        }
        slow.next = slow.next.next;
        return dummy.next;
    }
}
```

```javascript
function removeNthFromEnd(head, n) {
  const dummy = new ListNode(0, head);
  let slow = dummy, fast = dummy;
  for (let i = 0; i < n; i++)
    fast = fast.next;
  while (fast.next) {
    slow = slow.next;
    fast = fast.next;
  }
  slow.next = slow.next.next;
  return dummy.next;
}

console.assert(JSON.stringify(toList(removeNthFromEnd(build([1, 2, 3, 4, 5]), 2))) === JSON.stringify([1, 2, 3, 5]));
console.assert(JSON.stringify(toList(removeNthFromEnd(build([1]), 1))) === JSON.stringify([]));
```

## Combining the tools: palindrome list in O(1) space

Find the middle, reverse the second half, compare the two halves node by node. (A polite solution reverses the second half back afterwards so the input is unchanged.) This reuses `middle` and `reverse` from above.

```python
def is_palindrome(head):
    mid = middle(head)
    second = reverse(mid)
    a, b = head, second
    ok = True
    while b:
        if a.val != b.val:
            ok = False
            break
        a, b = a.next, b.next
    reverse(second)              # restore the list
    return ok

assert is_palindrome(build([1, 2, 2, 1]))
assert not is_palindrome(build([1, 2]))
```

```cpp
bool isPalindrome(ListNode* head) {
    ListNode* mid = middle(head);
    ListNode* second = reverse(mid);
    ListNode* a = head;
    ListNode* b = second;
    bool ok = true;
    while (b) {
        if (a->val != b->val) {
            ok = false;
            break;
        }
        a = a->next;
        b = b->next;
    }
    reverse(second);             // restore the list
    return ok;
}
```

```java
class Solution {
    public boolean isPalindrome(ListNode head) {
        ListNode mid = middle(head);
        ListNode second = reverse(mid);
        ListNode a = head, b = second;
        boolean ok = true;
        while (b != null) {
            if (a.val != b.val) {
                ok = false;
                break;
            }
            a = a.next;
            b = b.next;
        }
        reverse(second);             // restore the list
        return ok;
    }
}
```

```javascript
function isPalindrome(head) {
  const mid = middle(head);
  const second = reverse(mid);
  let a = head, b = second;
  let ok = true;
  while (b) {
    if (a.val !== b.val) {
      ok = false;
      break;
    }
    a = a.next;
    b = b.next;
  }
  reverse(second);             // restore the list
  return ok;
}

console.assert(isPalindrome(build([1, 2, 2, 1])));
console.assert(!isPalindrome(build([1, 2])));
```

> **Common mistake**: Losing the rest of the list. Before you change `node.next`, ask "do I still need what it points to?" If yes, save it in a variable first.

## Checklist before you submit

- Empty list and one-node list.
- Did you return the right head (often `dummy.next`, or `prev` after a reversal)?
- Is the last node's `next` set to null (`None`, `nullptr`, `null`), or did you leave an accidental cycle?

## Keep learning

- [Reverse Linked List on LeetCode](https://leetcode.com/problems/reverse-linked-list/): drill the prev/cur/next loop until it is automatic.
- [Linked List Cycle II on LeetCode](https://leetcode.com/problems/linked-list-cycle-ii/): Floyd's algorithm, including finding where the cycle starts.
- [VisuAlgo linked list visualisation](https://visualgo.net/en/list): watch insertions and removals redraw the arrows.
- [Video explanations of Floyd's cycle detection](https://www.youtube.com/results?search_query=floyd+cycle+detection+linked+list+proof): see why the second phase lands on the cycle start.
