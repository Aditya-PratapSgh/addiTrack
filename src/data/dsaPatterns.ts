export type PatternId =
  | "arrays"
  | "strings"
  | "hashing"
  | "two-pointers"
  | "sliding-window"
  | "binary-search"
  | "linked-lists"
  | "stacks-queues"
  | "trees-bst"
  | "heaps"
  | "backtracking"
  | "greedy"
  | "dp"
  | "graphs"
  | "tries"
  | "bit-manipulation"

export interface PatternInfo { id: PatternId; name: string; icon: string; summary: string; useWhen: string[]; ideas: string[]; complexity: string }

// The pattern library (reference text only: no user data lives here).
export const PATTERNS: PatternInfo[] = [
  { id: "arrays", name: "Arrays", icon: "🧮",
    summary: "Indexed, contiguous data. Most problems become one pass with a running value, a prefix sum, or a sort first.",
    useWhen: ["Best, max or sum over a subarray", "Rearranging or compacting in place", "Counting values or answering range queries"],
    ideas: ["Prefix sums answer range-sum queries in O(1) after O(n) setup", "Kadane’s algorithm tracks the best subarray ending at each index", "Sorting first often simplifies pairing and interval problems", "Reuse the array itself (swap or overwrite) to save space"],
    complexity: "Usually O(n) time with O(1) extra space; O(n log n) when you sort first." },
  { id: "strings", name: "Strings", icon: "🔤",
    summary: "Arrays of characters with extra tricks: frequency counts, windows and two-ended scans.",
    useWhen: ["Anagrams, palindromes and prefixes", "Parsing or transforming text", "Substring questions"],
    ideas: ["Count characters with an array of 26 or a hash map", "Compare from both ends for palindromes", "Build results in a list and join, instead of repeated concatenation", "Check empty strings, spaces and letter case"],
    complexity: "Mostly O(n); sorting each word adds O(k log k)." },
  { id: "hashing", name: "Hashing", icon: "#️⃣",
    summary: "Trade memory for speed: look up, count or group by key in O(1) on average.",
    useWhen: ["Find a pair or a complement", "Detect duplicates or count frequencies", "Group items by a computed key"],
    ideas: ["Store value → index to find a complement in one pass", "Frequency maps turn nested loops into a single loop", "Use a set when you only need membership", "A sorted string or tuple can be the key that groups anagrams"],
    complexity: "O(n) time and O(n) space on average." },
  { id: "two-pointers", name: "Two Pointers", icon: "👉",
    summary: "Two indexes move through the data and replace a nested loop with one pass.",
    useWhen: ["Sorted array and a target sum or pair", "In-place removal or partitioning", "Palindromes and comparing from both ends"],
    ideas: ["Opposite ends: move the pointer that can still improve the answer", "Same direction: one pointer reads, one writes", "Sort first when order is not required", "Skip duplicates carefully in triplet and quadruplet problems"],
    complexity: "O(n) after sorting; O(n log n) including the sort." },
  { id: "sliding-window", name: "Sliding Window", icon: "🪟",
    summary: "Keep a contiguous range and update it as it moves, instead of recomputing from scratch.",
    useWhen: ["Longest or shortest subarray or substring with a rule", "Fixed-size windows of length k", "Counting windows that satisfy a condition"],
    ideas: ["Fixed window: add the new element, drop the old one", "Variable window: expand right, shrink left while invalid", "Track the window with a running sum or a frequency map", "Each element enters and leaves once, so it stays O(n)"],
    complexity: "O(n) time, O(1) to O(k) space." },
  { id: "binary-search", name: "Binary Search", icon: "🔎",
    summary: "Halve the search space every step when the data, or the answer, is monotonic.",
    useWhen: ["Sorted or rotated sorted arrays", "First or last position of a value", "Minimize or maximize a value with a yes/no check (“binary search on the answer”)"],
    ideas: ["Write the condition first, then decide how low and high move", "Use low + (high − low) / 2 to avoid overflow", "Decide whether you want the first true or the last true and keep a loop invariant", "In a rotated array, one half is always sorted"],
    complexity: "O(log n) time, O(1) space." },
  { id: "linked-lists", name: "Linked Lists", icon: "🔗",
    summary: "Nodes joined by pointers. Most problems are careful pointer rewiring.",
    useWhen: ["Reverse, merge or reorder nodes", "Detect cycles or find the middle", "Remove or insert without extra memory"],
    ideas: ["A dummy head node removes edge cases at the front", "Fast and slow pointers find the middle and detect cycles", "Reverse in place: save next before you change the link", "Draw the pointers on paper before coding"],
    complexity: "O(n) time, O(1) space for most in-place solutions." },
  { id: "stacks-queues", name: "Stacks & Queues", icon: "📚",
    summary: "A stack is last-in-first-out; a queue is first-in-first-out (and the engine of BFS).",
    useWhen: ["Matching brackets or nested structure", "Next greater or smaller element", "Level-by-level traversal (queue)"],
    ideas: ["A monotonic stack keeps indexes ordered to answer next-greater questions", "Push on open, pop on close for matching problems", "A queue (or deque) processes items in arrival order", "Each element is pushed and popped at most once, so it is O(n)"],
    complexity: "Typically O(n) time and O(n) space." },
  { id: "trees-bst", name: "Trees & BSTs", icon: "🌳",
    summary: "Hierarchical data, usually solved with recursion (DFS) or a queue (BFS).",
    useWhen: ["Depth, height, paths and sums", "Level-order or zigzag output", "Ordered lookups in a BST"],
    ideas: ["Pick the traversal: pre-order to copy, in-order for BST order, post-order for bottom-up answers", "Let the recursive function return what the parent needs", "In-order traversal of a BST visits values in sorted order", "BFS with a queue handles level-by-level questions"],
    complexity: "O(n) to visit every node; O(h) recursion space, where h is the height." },
  { id: "heaps", name: "Heaps", icon: "⛰️",
    summary: "A priority queue gives the smallest or largest item in O(log n).",
    useWhen: ["Top k, or the k-th largest / smallest", "Merge k sorted lists", "Running median or scheduling by priority"],
    ideas: ["Keep a min-heap of size k to track the k largest values", "Two heaps (a max-heap and a min-heap) maintain a running median", "Push (priority, item) pairs; negate numbers to get a max-heap where only min-heaps exist", "Heapify an array in O(n)"],
    complexity: "O(n log k) for top-k; each push or pop is O(log n)." },
  { id: "backtracking", name: "Backtracking", icon: "🧭",
    summary: "Build a solution step by step and undo the last step when it cannot work.",
    useWhen: ["Generate all subsets, permutations or combinations", "Constraint puzzles (N-Queens, Sudoku, word search)", "Partitioning with rules"],
    ideas: ["Choose, explore, un-choose", "Prune early when a partial answer already breaks a rule", "Sort and skip equal neighbours to avoid duplicate results", "Pass the current path and the remaining choices as parameters"],
    complexity: "Often exponential (for example O(2^n) or O(n!)); pruning makes it practical." },
  { id: "greedy", name: "Greedy", icon: "🎯",
    summary: "Take the best local choice at every step when that is provably enough.",
    useWhen: ["Intervals, scheduling, meeting rooms", "Jump, coin or assignment problems with a clear ordering", "Problems where sorting makes the next choice obvious"],
    ideas: ["Sort by the right key (end time, ratio, size)", "Prove it with an exchange argument: swapping to the greedy choice never hurts", "If you find a counterexample, move to dynamic programming", "Keep running totals instead of re-scanning"],
    complexity: "Usually O(n log n) because of sorting." },
  { id: "dp", name: "Dynamic Programming", icon: "🧩",
    summary: "Break a problem into overlapping subproblems and store each answer once.",
    useWhen: ["Count ways, or find a min or max cost", "Choices at each step with repeated subproblems", "Subsequences, knapsack, grids and stock-style problems"],
    ideas: ["Define the state in one sentence (dp[i] means …)", "Write the transition and the base cases", "Start with recursion + memo, then convert to a table", "Often only the last row or two values are needed, so space can shrink"],
    complexity: "Number of states × work per transition." },
  { id: "graphs", name: "Graphs", icon: "🕸️",
    summary: "Nodes and edges. Pick the traversal that matches the question.",
    useWhen: ["Connected components, islands and cycles", "Shortest path (BFS if unweighted, Dijkstra if weighted)", "Ordering with dependencies (topological sort)"],
    ideas: ["Build an adjacency list first", "BFS gives shortest paths in unweighted graphs", "Track visited nodes so you never loop forever", "Union-Find answers “are these connected?” quickly"],
    complexity: "O(V + E) for BFS or DFS; O((V + E) log V) for Dijkstra with a heap." },
  { id: "tries", name: "Tries", icon: "🗂️",
    summary: "A prefix tree: every path from the root spells a word.",
    useWhen: ["Prefix search and autocomplete", "Searching many words in a grid or text", "Longest-common-prefix style questions"],
    ideas: ["Each node stores its children by character and an end-of-word flag", "Insert and search cost O(length of the word), not O(number of words)", "Build the trie once, then prune it during DFS (Word Search II)", "A binary trie over bits solves maximum-XOR problems"],
    complexity: "O(L) per insert or lookup; space grows with the total characters stored." },
  { id: "bit-manipulation", name: "Bit Manipulation", icon: "⚙️",
    summary: "Work directly on the binary form of numbers.",
    useWhen: ["Find the unique number among pairs", "Count or toggle set bits", "Represent subsets as bitmasks"],
    ideas: ["x ^ x = 0 and x ^ 0 = x, so XOR cancels pairs", "n & (n − 1) removes the lowest set bit", "Check bit i with (n >> i) & 1; set it with n | (1 << i)", "A mask from 0 to 2^n − 1 enumerates every subset"],
    complexity: "Often O(1) per operation, or O(number of bits)." },
]

// Which pattern each section of the DSA sheet (PDF) belongs to.
export const SECTION_TO_PATTERN: Record<string, PatternId> = {
  'two-pointers': 'two-pointers',
  'fast-slow-pointers': 'linked-lists',
  'sliding-window': 'sliding-window',
  'kadane-max-min-subarray': 'arrays',
  'prefix-sum': 'arrays',
  'merge-intervals': 'arrays',
  'in-place-reversal-of-a-linkedlist': 'linked-lists',
  'stack': 'stacks-queues',
  'hash-maps': 'hashing',
  'binary-search': 'binary-search',
  'heap': 'heaps',
  'recursion-backtracking': 'backtracking',
  'trees': 'trees-bst',
  'graphs': 'graphs',
  'dynamic-programming': 'dp',
  'greedy': 'greedy',
}

// Individual problems that fit a different pattern than their sheet section.
export const PATTERN_OVERRIDE: Record<string, PatternId> = {
  'fast-slow-pointers/happy-number': 'hashing',
  'fast-slow-pointers/find-duplicate-number': 'arrays',
  'fast-slow-pointers/cycle-in-a-circular-array': 'arrays',
  'stack/reverse-a-string': 'strings',
  'recursion-backtracking/palindrome-string': 'strings',
  'recursion-backtracking/remove-all-occurrences-of-a-character-in-a-string': 'strings',
}

// Suggested starter problems for patterns the sheet does not cover (LeetCode links).
// Nothing here counts as solved: your progress is stored in your own account.
export interface Starter { pattern: PatternId; title: string; difficulty: 'Easy' | 'Medium' | 'Hard'; slug: string }
export const STARTERS: Starter[] = [
  { pattern: "arrays", title: "Contains Duplicate", difficulty: "Easy", slug: "contains-duplicate" },
  { pattern: "arrays", title: "Move Zeroes", difficulty: "Easy", slug: "move-zeroes" },
  { pattern: "arrays", title: "Majority Element", difficulty: "Easy", slug: "majority-element" },
  { pattern: "arrays", title: "Missing Number", difficulty: "Easy", slug: "missing-number" },
  { pattern: "arrays", title: "Product of Array Except Self", difficulty: "Medium", slug: "product-of-array-except-self" },
  { pattern: "arrays", title: "Rotate Array", difficulty: "Medium", slug: "rotate-array" },
  { pattern: "arrays", title: "Set Matrix Zeroes", difficulty: "Medium", slug: "set-matrix-zeroes" },
  { pattern: "arrays", title: "Spiral Matrix", difficulty: "Medium", slug: "spiral-matrix" },
  { pattern: "arrays", title: "First Missing Positive", difficulty: "Hard", slug: "first-missing-positive" },
  { pattern: "strings", title: "Valid Anagram", difficulty: "Easy", slug: "valid-anagram" },
  { pattern: "strings", title: "Valid Palindrome", difficulty: "Easy", slug: "valid-palindrome" },
  { pattern: "strings", title: "Longest Common Prefix", difficulty: "Easy", slug: "longest-common-prefix" },
  { pattern: "strings", title: "Isomorphic Strings", difficulty: "Easy", slug: "isomorphic-strings" },
  { pattern: "strings", title: "Reverse Words in a String", difficulty: "Medium", slug: "reverse-words-in-a-string" },
  { pattern: "strings", title: "Group Anagrams", difficulty: "Medium", slug: "group-anagrams" },
  { pattern: "strings", title: "Longest Palindromic Substring", difficulty: "Medium", slug: "longest-palindromic-substring" },
  { pattern: "strings", title: "String to Integer (atoi)", difficulty: "Medium", slug: "string-to-integer-atoi" },
  { pattern: "hashing", title: "Two Sum", difficulty: "Easy", slug: "two-sum" },
  { pattern: "hashing", title: "Intersection of Two Arrays", difficulty: "Easy", slug: "intersection-of-two-arrays" },
  { pattern: "hashing", title: "Longest Consecutive Sequence", difficulty: "Medium", slug: "longest-consecutive-sequence" },
  { pattern: "hashing", title: "Valid Sudoku", difficulty: "Medium", slug: "valid-sudoku" },
  { pattern: "hashing", title: "4Sum II", difficulty: "Medium", slug: "4sum-ii" },
  { pattern: "tries", title: "Implement Trie (Prefix Tree)", difficulty: "Medium", slug: "implement-trie-prefix-tree" },
  { pattern: "tries", title: "Design Add and Search Words Data Structure", difficulty: "Medium", slug: "design-add-and-search-words-data-structure" },
  { pattern: "tries", title: "Replace Words", difficulty: "Medium", slug: "replace-words" },
  { pattern: "tries", title: "Longest Word in Dictionary", difficulty: "Medium", slug: "longest-word-in-dictionary" },
  { pattern: "tries", title: "Map Sum Pairs", difficulty: "Medium", slug: "map-sum-pairs" },
  { pattern: "tries", title: "Search Suggestions System", difficulty: "Medium", slug: "search-suggestions-system" },
  { pattern: "tries", title: "Maximum XOR of Two Numbers in an Array", difficulty: "Medium", slug: "maximum-xor-of-two-numbers-in-an-array" },
  { pattern: "tries", title: "Word Search II", difficulty: "Hard", slug: "word-search-ii" },
  { pattern: "bit-manipulation", title: "Single Number", difficulty: "Easy", slug: "single-number" },
  { pattern: "bit-manipulation", title: "Number of 1 Bits", difficulty: "Easy", slug: "number-of-1-bits" },
  { pattern: "bit-manipulation", title: "Counting Bits", difficulty: "Easy", slug: "counting-bits" },
  { pattern: "bit-manipulation", title: "Reverse Bits", difficulty: "Easy", slug: "reverse-bits" },
  { pattern: "bit-manipulation", title: "Power of Two", difficulty: "Easy", slug: "power-of-two" },
  { pattern: "bit-manipulation", title: "Hamming Distance", difficulty: "Easy", slug: "hamming-distance" },
  { pattern: "bit-manipulation", title: "Sum of Two Integers", difficulty: "Medium", slug: "sum-of-two-integers" },
  { pattern: "bit-manipulation", title: "Single Number II", difficulty: "Medium", slug: "single-number-ii" },
  { pattern: "bit-manipulation", title: "Single Number III", difficulty: "Medium", slug: "single-number-iii" },
]
