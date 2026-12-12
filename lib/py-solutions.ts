// Reference solutions for lib/py-exercises.ts. Only tests import this file, so the
// answers are never bundled into the site. tests/python.test.ts runs each one against
// every visible and hidden test case with python3.
export const PY_SOLUTIONS: Record<string, string> = {
  'pair-sum': `
def pair_with_sum(nums, target):
    i, j = 0, len(nums) - 1
    while i < j:
        s = nums[i] + nums[j]
        if s == target:
            return [i, j]
        if s < target:
            i += 1
        else:
            j -= 1
    return []
`,
  'clean-palindrome': `
def is_clean_palindrome(s):
    i, j = 0, len(s) - 1
    while i < j:
        if not s[i].isalnum():
            i += 1
        elif not s[j].isalnum():
            j -= 1
        elif s[i].lower() != s[j].lower():
            return False
        else:
            i += 1
            j -= 1
    return True
`,
  'window-sum': `
def max_window_sum(nums, k):
    cur = sum(nums[:k])
    best = cur
    for i in range(k, len(nums)):
        cur += nums[i] - nums[i - k]
        best = max(best, cur)
    return best
`,
  'longest-unique': `
def longest_unique(s):
    last = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = right
        best = max(best, right - left + 1)
    return best
`,
  'first-unique': `
from collections import Counter

def first_unique(s):
    count = Counter(s)
    for i, ch in enumerate(s):
        if count[ch] == 1:
            return i
    return -1
`,
  'anagram-groups': `
def group_anagrams(words):
    groups = {}
    for w in words:
        groups.setdefault("".join(sorted(w)), []).append(w)
    return list(groups.values())
`,
  'balanced-brackets': `
def is_balanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack
`,
  'next-warmer': `
def next_greater(nums):
    ans = [-1] * len(nums)
    waiting = []
    for i, x in enumerate(nums):
        while waiting and nums[waiting[-1]] < x:
            ans[waiting.pop()] = x
        waiting.append(i)
    return ans
`,
  'first-position': `
def first_index(nums, target):
    lo, hi, found = 0, len(nums) - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            found = mid
            hi = mid - 1
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return found
`,
  flatten: `
def flatten(items):
    out = []
    for x in items:
        if isinstance(x, list):
            out.extend(flatten(x))
        else:
            out.append(x)
    return out
`,
  'merge-meetings': `
def merge_meetings(meetings):
    merged = []
    for start, end in sorted(meetings):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
`,
  'run-length': `
def squeeze(s):
    parts = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        parts.append(s[i] + (str(j - i) if j - i > 1 else ""))
        i = j
    return "".join(parts)
`,
  'trim-history': `
def trim_history(tokens, budget):
    keep = [0]
    total = tokens[0]
    for i in range(len(tokens) - 1, 0, -1):
        if total + tokens[i] > budget:
            break
        total += tokens[i]
        keep.append(i)
    return sorted(keep)
`,
  'check-tool-args': `
def check_args(schema, required, args):
    kinds = {"string": str, "integer": int, "boolean": bool}
    problems = []
    for name in required:
        if name not in args:
            problems.append("missing: " + name)
    for name, value in args.items():
        if name not in schema:
            problems.append("unknown: " + name)
            continue
        want = schema[name]
        ok = isinstance(value, kinds[want])
        if want == "integer" and isinstance(value, bool):
            ok = False
        if not ok:
            problems.append("wrong type: " + name)
    return sorted(problems)
`,
  'company-key': `
FREE_MAIL = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com"}


def company_key(email):
    text = email.strip().lower()
    if "@" not in text:
        return None
    domain = text.split("@", 1)[1]
    if domain.startswith("www."):
        domain = domain[4:]
    if not domain or domain in FREE_MAIL:
        return None
    return domain
`,
  'waterfall-enrich': `
def waterfall(providers, fields):
    found = {}
    for field in fields:
        for answer in providers:
            value = answer.get(field)
            if value is not None and value != "":
                found[field] = value
                break
    return found
`,
  'mixed-dates': `
from datetime import datetime


def to_iso(texts):
    out = []
    for text in texts:
        day = None
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d %b %Y"):
            try:
                day = datetime.strptime(text.strip(), fmt).date().isoformat()
                break
            except ValueError:
                pass
        out.append(day)
    return out
`,
  'conversion-lift': `
def lift(a_users, a_conv, b_users, b_conv):
    if a_users == 0 or b_users == 0:
        return None
    rate_a = a_conv / a_users
    rate_b = b_conv / b_users
    if rate_a == 0:
        return None
    return round((rate_b - rate_a) / rate_a * 100, 1)
`,
  'precision-recall': `
def precision_recall(actual, predicted):
    tp = sum(1 for a, p in zip(actual, predicted) if a == 1 and p == 1)
    pred_pos = sum(predicted)
    real_pos = sum(actual)
    precision = tp / pred_pos if pred_pos else 0.0
    recall = tp / real_pos if real_pos else 0.0
    return [round(precision, 3), round(recall, 3)]
`,
  'latest-records': `
def latest(records):
    best = {}
    for r in records:
        old = best.get(r["id"])
        if old is None or r["updated"] >= old["updated"]:
            best[r["id"]] = r
    return [best[k] for k in sorted(best)]
`,
  'sliding-rate-limit': `
from collections import deque


def allowed(times, limit, window):
    recent = deque()
    out = []
    for t in times:
        while recent and recent[0] <= t - window:
            recent.popleft()
        if len(recent) < limit:
            recent.append(t)
            out.append(True)
        else:
            out.append(False)
    return out
`,
  'server-error-rate': `
def error_rate(lines):
    total = errors = 0
    for line in lines:
        parts = line.split()
        if len(parts) != 4 or not parts[2].isdigit():
            continue
        total += 1
        if 500 <= int(parts[2]) <= 599:
            errors += 1
    return round(errors / total * 100, 1) if total else 0.0
`,
};
