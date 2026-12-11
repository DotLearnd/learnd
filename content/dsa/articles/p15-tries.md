---
title: Tries for prefixes and words
summary: A tree keyed by letters, how to insert and search in O(word length), counting prefixes, wildcard search, and the bitwise trie behind maximum XOR.
level: intermediate
minutes: 13
problems: implement-trie-prefix-tree, implement-trie-ii-count-words-and-prefixes, design-add-and-search-words-data-structure, replace-words, longest-word-in-dictionary, number-of-distinct-substrings-in-a-string, maximum-xor-of-two-numbers-in-an-array, maximum-xor-with-an-element-from-array, word-search-ii
---
A trie (say "try") stores words letter by letter. Each node is one prefix, and its children are the letters that can come next. Looking up a word, or asking "does any word start with this?", costs O(length of the word), however many words you stored.

## The shape

Picture the words `cat`, `car` and `do`. The root has children `c` and `d`. Under `c` is `a`, and under `a` are `t` and `r`. Nodes where a word ends carry a flag. Words that share a prefix share the nodes for it, which is why tries are good at prefix questions.

```text
        (root)
        /    \
       c      d
       |      |
       a      o*
      / \
     t*  r*          * = a word ends here
```

## A trie with a map of children

A hash map of children per node is the simplest version, and it handles any alphabet. Each node also counts how many words end at it and how many pass through it.

```python
class TrieNode:
    __slots__ = ("children", "end", "count")

    def __init__(self):
        self.children = {}
        self.end = 0       # how many words end here
        self.count = 0     # how many words pass through here

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, TrieNode())
            node.count += 1
        node.end += 1

    def _walk(self, s):
        node = self.root
        for ch in s:
            node = node.children.get(ch)
            if node is None:
                return None
        return node

    def search(self, word):
        node = self._walk(word)
        return bool(node and node.end)

    def starts_with(self, prefix):
        return self._walk(prefix) is not None

    def count_prefix(self, prefix):
        node = self._walk(prefix)
        return node.count if node else 0

t = Trie()
for w in ["apple", "app", "apply", "bat", "apple"]:
    t.insert(w)
assert t.search("app") and not t.search("ap")
assert t.starts_with("ap") and not t.starts_with("cat")
assert t.count_prefix("app") == 4        # apple, app, apply, apple
```

```cpp
struct TrieNode {
    unordered_map<char, TrieNode*> children;
    int end = 0;    // how many words end here
    int count = 0;  // how many words pass through here
};

struct Trie {
    TrieNode* root = new TrieNode();

    void insert(const string& word) {
        TrieNode* node = root;
        for (char ch : word) {
            if (!node->children.count(ch)) {
                node->children[ch] = new TrieNode();
            }
            node = node->children[ch];
            node->count++;
        }
        node->end++;
    }

    TrieNode* walk(const string& s) {
        TrieNode* node = root;
        for (char ch : s) {
            auto it = node->children.find(ch);
            if (it == node->children.end()) {
                return nullptr;
            }
            node = it->second;
        }
        return node;
    }

    bool search(const string& word) {
        TrieNode* node = walk(word);
        return node && node->end > 0;
    }

    bool startsWith(const string& prefix) {
        return walk(prefix) != nullptr;
    }

    int countPrefix(const string& prefix) {
        TrieNode* node = walk(prefix);
        return node ? node->count : 0;
    }
};
```

```java
class TrieNode {
    Map<Character, TrieNode> children = new HashMap<>();
    int end = 0;    // how many words end here
    int count = 0;  // how many words pass through here
}

class Trie {
    TrieNode root = new TrieNode();

    void insert(String word) {
        TrieNode node = root;
        for (char ch : word.toCharArray()) {
            node = node.children.computeIfAbsent(ch, k -> new TrieNode());
            node.count++;
        }
        node.end++;
    }

    TrieNode walk(String s) {
        TrieNode node = root;
        for (char ch : s.toCharArray()) {
            node = node.children.get(ch);
            if (node == null) {
                return null;
            }
        }
        return node;
    }

    boolean search(String word) {
        TrieNode node = walk(word);
        return node != null && node.end > 0;
    }

    boolean startsWith(String prefix) {
        return walk(prefix) != null;
    }

    int countPrefix(String prefix) {
        TrieNode node = walk(prefix);
        return node != null ? node.count : 0;
    }
}
```

```javascript
class TrieNode {
  constructor() {
    this.children = new Map();
    this.end = 0;   // how many words end here
    this.count = 0; // how many words pass through here
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(word) {
    let node = this.root;
    for (const ch of word) {
      if (!node.children.has(ch)) {
        node.children.set(ch, new TrieNode());
      }
      node = node.children.get(ch);
      node.count++;
    }
    node.end++;
  }

  walk(s) {
    let node = this.root;
    for (const ch of s) {
      node = node.children.get(ch);
      if (node === undefined) {
        return null;
      }
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return Boolean(node && node.end);
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }

  countPrefix(prefix) {
    const node = this.walk(prefix);
    return node ? node.count : 0;
  }
}

const t = new Trie();
for (const w of ["apple", "app", "apply", "bat", "apple"]) {
  t.insert(w);
}
console.assert(t.search("app") && !t.search("ap"));
console.assert(t.startsWith("ap") && !t.startsWith("cat"));
console.assert(t.countPrefix("app") === 4); // apple, app, apply, apple
```

:::viz trie

The `count` field is what **Trie II** asks for: words equal to a string is `end` at its node, and words starting with it is `count`. To erase a word, walk it again and subtract one from each `count` and from the final `end`.

> **Tip**: Tries with many nodes use a lot of memory. In Python, `__slots__` shrinks each node noticeably. When the alphabet is only lowercase letters, a fixed array of 26 children (`TrieNode* next[26]` in C++, `new TrieNode[26]` in Java) is faster and smaller than a hash map, and is what most C++ and Java solutions use.

## Shortest root: replace words

**Replace words.** Replace each word in a sentence by the shortest dictionary root that starts it. Walk the word in the trie and stop at the first node where a root ends.

```python
def replace_words(roots, sentence):
    trie = Trie()
    for r in roots:
        trie.insert(r)
    out = []
    for word in sentence.split():
        node, cut = trie.root, None
        for i, ch in enumerate(word):
            node = node.children.get(ch)
            if node is None:
                break
            if node.end:
                cut = i + 1
                break
        out.append(word[:cut] if cut else word)
    return " ".join(out)

assert replace_words(["cat", "bat", "rat"], "the cattle was rattled by the battery") == \
    "the cat was rat by the bat"
```

```cpp
string replaceWords(const vector<string>& roots, const string& sentence) {
    Trie trie;
    for (const string& r : roots) {
        trie.insert(r);
    }
    istringstream in(sentence);
    string word, out;
    while (in >> word) {
        TrieNode* node = trie.root;
        int cut = 0;  // 0 means no root found
        for (int i = 0; i < (int)word.size(); i++) {
            auto it = node->children.find(word[i]);
            if (it == node->children.end()) {
                break;
            }
            node = it->second;
            if (node->end) {
                cut = i + 1;
                break;
            }
        }
        if (!out.empty()) out += ' ';
        out += cut ? word.substr(0, cut) : word;
    }
    return out;
}
```

```java
class Solution {
    String replaceWords(List<String> roots, String sentence) {
        Trie trie = new Trie();
        for (String r : roots) {
            trie.insert(r);
        }
        List<String> out = new ArrayList<>();
        for (String word : sentence.split(" ")) {
            TrieNode node = trie.root;
            int cut = 0;  // 0 means no root found
            for (int i = 0; i < word.length(); i++) {
                node = node.children.get(word.charAt(i));
                if (node == null) {
                    break;
                }
                if (node.end > 0) {
                    cut = i + 1;
                    break;
                }
            }
            out.add(cut > 0 ? word.substring(0, cut) : word);
        }
        return String.join(" ", out);
    }
}
```

```javascript
function replaceWords(roots, sentence) {
  const trie = new Trie();
  for (const r of roots) {
    trie.insert(r);
  }
  const out = [];
  for (const word of sentence.split(" ")) {
    let node = trie.root;
    let cut = 0; // 0 means no root found
    for (let i = 0; i < word.length; i++) {
      node = node.children.get(word[i]);
      if (node === undefined) {
        break;
      }
      if (node.end) {
        cut = i + 1;
        break;
      }
    }
    out.push(cut ? word.slice(0, cut) : word);
  }
  return out.join(" ");
}

console.assert(replaceWords(["cat", "bat", "rat"], "the cattle was rattled by the battery") ===
  "the cat was rat by the bat");
```

## Wildcards: search with dots

**Add and search words.** A `.` matches any letter. Where the word has a dot, try every child, so this part is a small DFS.

```python
def search_with_dots(node, word, i=0):
    if i == len(word):
        return node.end > 0
    ch = word[i]
    if ch == ".":
        return any(search_with_dots(child, word, i + 1) for child in node.children.values())
    nxt = node.children.get(ch)
    return nxt is not None and search_with_dots(nxt, word, i + 1)

d = Trie()
for w in ["bad", "dad", "mad"]:
    d.insert(w)
assert search_with_dots(d.root, ".ad")
assert search_with_dots(d.root, "b..")
assert not search_with_dots(d.root, "pad")
```

```cpp
bool searchWithDots(TrieNode* node, const string& word, int i = 0) {
    if (i == (int)word.size()) {
        return node->end > 0;
    }
    char ch = word[i];
    if (ch == '.') {
        for (auto& [letter, child] : node->children) {
            if (searchWithDots(child, word, i + 1)) {
                return true;
            }
        }
        return false;
    }
    auto it = node->children.find(ch);
    return it != node->children.end() && searchWithDots(it->second, word, i + 1);
}
```

```java
class Solution {
    boolean searchWithDots(TrieNode node, String word) {
        return searchWithDots(node, word, 0);
    }

    boolean searchWithDots(TrieNode node, String word, int i) {
        if (i == word.length()) {
            return node.end > 0;
        }
        char ch = word.charAt(i);
        if (ch == '.') {
            for (TrieNode child : node.children.values()) {
                if (searchWithDots(child, word, i + 1)) {
                    return true;
                }
            }
            return false;
        }
        TrieNode nxt = node.children.get(ch);
        return nxt != null && searchWithDots(nxt, word, i + 1);
    }
}
```

```javascript
function searchWithDots(node, word, i = 0) {
  if (i === word.length) {
    return node.end > 0;
  }
  const ch = word[i];
  if (ch === ".") {
    for (const child of node.children.values()) {
      if (searchWithDots(child, word, i + 1)) {
        return true;
      }
    }
    return false;
  }
  const nxt = node.children.get(ch);
  return nxt !== undefined && searchWithDots(nxt, word, i + 1);
}

const d = new Trie();
for (const w of ["bad", "dad", "mad"]) {
  d.insert(w);
}
console.assert(searchWithDots(d.root, ".ad"));
console.assert(searchWithDots(d.root, "b.."));
console.assert(!searchWithDots(d.root, "pad"));
```

**Word search II** combines this with grid DFS: put all the words in one trie and walk the grid, following trie children as you step. You search for every word at once instead of once per word.

## A trie of bits: maximum XOR

To make `a ^ b` as large as possible, you want the bits of `b` to differ from `a` from the highest bit down. Store each number's bits, high to low, in a trie with two children (0 and 1). For each number, walk the trie preferring the opposite bit at every step.

The numbers in these problems are non-negative and below 2 to the 31, so bit 30 is the highest bit that can be set.

```python
def max_xor(nums, bits=30):
    root = {}
    for x in nums:
        node = root
        for b in range(bits, -1, -1):
            node = node.setdefault((x >> b) & 1, {})
    best = 0
    for x in nums:
        node, cur = root, 0
        for b in range(bits, -1, -1):
            want = 1 - ((x >> b) & 1)
            if want in node:
                cur |= 1 << b
                node = node[want]
            else:
                node = node[1 - want]
        best = max(best, cur)
    return best

assert max_xor([3, 10, 5, 25, 2, 8]) == 28      # 5 ^ 25
```

```cpp
struct BitNode {
    BitNode* kid[2] = {nullptr, nullptr};
};

int maxXor(const vector<int>& nums, int bits = 30) {
    BitNode* root = new BitNode();
    for (int x : nums) {
        BitNode* node = root;
        for (int b = bits; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (!node->kid[bit]) node->kid[bit] = new BitNode();
            node = node->kid[bit];
        }
    }
    int best = 0;
    for (int x : nums) {
        BitNode* node = root;
        int cur = 0;
        for (int b = bits; b >= 0; b--) {
            int want = 1 - ((x >> b) & 1);
            if (node->kid[want]) {
                cur |= 1 << b;
                node = node->kid[want];
            } else {
                node = node->kid[1 - want];
            }
        }
        best = max(best, cur);
    }
    return best;
}
```

```java
class BitNode {
    BitNode[] kid = new BitNode[2];
}

class Solution {
    int maxXor(int[] nums) {
        return maxXor(nums, 30);
    }

    int maxXor(int[] nums, int bits) {
        BitNode root = new BitNode();
        for (int x : nums) {
            BitNode node = root;
            for (int b = bits; b >= 0; b--) {
                int bit = (x >> b) & 1;
                if (node.kid[bit] == null) node.kid[bit] = new BitNode();
                node = node.kid[bit];
            }
        }
        int best = 0;
        for (int x : nums) {
            BitNode node = root;
            int cur = 0;
            for (int b = bits; b >= 0; b--) {
                int want = 1 - ((x >> b) & 1);
                if (node.kid[want] != null) {
                    cur |= 1 << b;
                    node = node.kid[want];
                } else {
                    node = node.kid[1 - want];
                }
            }
            best = Math.max(best, cur);
        }
        return best;
    }
}
```

```javascript
function maxXor(nums, bits = 30) {
  const root = {};
  for (const x of nums) {
    let node = root;
    for (let b = bits; b >= 0; b--) {
      const bit = (x >> b) & 1;
      node[bit] ??= {};
      node = node[bit];
    }
  }
  let best = 0;
  for (const x of nums) {
    let node = root;
    let cur = 0;
    for (let b = bits; b >= 0; b--) {
      const want = 1 - ((x >> b) & 1);
      if (want in node) {
        cur |= 1 << b;
        node = node[want];
      } else {
        node = node[1 - want];
      }
    }
    best = Math.max(best, cur);
  }
  return best;
}

console.assert(maxXor([3, 10, 5, 25, 2, 8]) === 28); // 5 ^ 25
```

> **Key idea**: Whenever a problem says "maximise the XOR", think of a binary trie walked greedily from the top bit. The top bit is worth more than all the lower bits together, so the greedy choice is safe.

**Maximum XOR with an element from the array** adds a limit per query. Sort the queries by their limit and insert numbers into the trie only while they are within it, so each query sees exactly the numbers it may use.

## Counting distinct substrings

Insert every suffix of the string into a trie. Every node you create is a new distinct substring, so the number of nodes (plus one for the empty string, if counted) is the answer. That is O(n²) time, fine for the sizes these problems use.

```python
def distinct_substrings(s):
    root, nodes = {}, 0
    for i in range(len(s)):
        node = root
        for ch in s[i:]:
            if ch not in node:
                node[ch] = {}
                nodes += 1
            node = node[ch]
    return nodes + 1          # count the empty substring too

assert distinct_substrings("abab") == 8    # "", a, b, ab, ba, aba, bab, abab
```

```cpp
int distinctSubstrings(const string& s) {
    vector<unordered_map<char, int>> trie(1);  // node 0 is the root; children hold node indexes
    int nodes = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        int node = 0;
        for (int j = i; j < (int)s.size(); j++) {
            char ch = s[j];
            if (!trie[node].count(ch)) {
                trie[node][ch] = trie.size();
                trie.push_back({});
                nodes++;
            }
            node = trie[node][ch];
        }
    }
    return nodes + 1;  // count the empty substring too
}
```

```java
class Solution {
    int distinctSubstrings(String s) {
        List<Map<Character, Integer>> trie = new ArrayList<>();  // node 0 is the root
        trie.add(new HashMap<>());
        int nodes = 0;
        for (int i = 0; i < s.length(); i++) {
            int node = 0;
            for (int j = i; j < s.length(); j++) {
                char ch = s.charAt(j);
                if (!trie.get(node).containsKey(ch)) {
                    trie.get(node).put(ch, trie.size());
                    trie.add(new HashMap<>());
                    nodes++;
                }
                node = trie.get(node).get(ch);
            }
        }
        return nodes + 1;  // count the empty substring too
    }
}
```

```javascript
function distinctSubstrings(s) {
  const root = {};
  let nodes = 0;
  for (let i = 0; i < s.length; i++) {
    let node = root;
    for (const ch of s.slice(i)) {
      if (!(ch in node)) {
        node[ch] = {};
        nodes++;
      }
      node = node[ch];
    }
  }
  return nodes + 1; // count the empty substring too
}

console.assert(distinctSubstrings("abab") === 8); // "", a, b, ab, ba, aba, bab, abab
```

## Checklist

- Is the question about prefixes, or many words at once? Use a trie.
- Do I need counts per node, or only an end flag?
- Does a wildcard turn one step into a DFS over the children?
- Is it about XOR? Use a trie of bits, from the top bit down.

## Keep learning

- [Implement trie on LeetCode](https://leetcode.com/problems/implement-trie-prefix-tree/): write insert, search and startsWith yourself.
- [Design add and search words on LeetCode](https://leetcode.com/problems/design-add-and-search-words-data-structure/): the wildcard DFS.
- [Maximum XOR of two numbers on LeetCode](https://leetcode.com/problems/maximum-xor-of-two-numbers-in-an-array/): the binary trie in action.
- [Video search: trie data structure explained](https://www.youtube.com/results?search_query=trie+data+structure+explained): visual walkthroughs of inserting and searching.
