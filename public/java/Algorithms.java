import java.util.*;

/** One reference exercise per week. Attempt the prompt before reading its method. */
public final class Algorithms {
    private Algorithms() {}

    // 1. Two sum: expected O(n) time, O(n) space. Never reuse an index.
    static int[] pair(int[] a, int target) {
        Map<Long, Integer> seen = new HashMap<>();
        for (int i = 0; i < a.length; i++) {
            Integer match = seen.get((long) target - a[i]);
            if (match != null) return new int[]{match, i};
            seen.put((long) a[i], i);
        }
        return new int[0];
    }

    // 2. Maximum nonempty subarray: O(n) time, O(1) space.
    static long maxSum(int[] a) {
        if (a.length == 0) throw new IllegalArgumentException("Empty array");
        long best = a[0], end = a[0];
        for (int i = 1; i < a.length; i++) {
            end = Math.max(a[i], end + a[i]);
            best = Math.max(best, end);
        }
        return best;
    }

    // 3. First value >= target in sorted input: O(log n) time, O(1) space.
    static int lowerBound(int[] sorted, int target) {
        int l = 0, r = sorted.length;
        while (l < r) {
            int mid = l + (r - l) / 2;
            if (sorted[mid] < target) l = mid + 1;
            else r = mid;
        }
        return l;
    }

    // 4. Longest distinct substring in code points: expected O(n) time, O(n) space.
    static int distinct(String input) {
        Map<Integer, Integer> after = new HashMap<>();
        int start = 0, best = 0, index = 0;
        for (var it = input.codePoints().iterator(); it.hasNext();) {
            int ch = it.nextInt();
            start = Math.max(start, after.getOrDefault(ch, 0));
            after.put(ch, ++index);
            best = Math.max(best, index - start);
        }
        return best;
    }

    // 5. Reverse a finite list: O(n) time, O(1) space.
    static final class Link {
        final int value;
        Link next;
        Link(int value, Link next) { this.value = value; this.next = next; }
    }
    static Link reverse(Link node) {
        Link previous = null;
        while (node != null) {
            Link next = node.next;
            node.next = previous;
            previous = node;
            node = next;
        }
        return previous;
    }

    // 6. Next strictly greater value, -1 when absent: O(n) time and space.
    static int[] greater(int[] a) {
        int[] result = new int[a.length];
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = a.length - 1; i >= 0; i--) {
            while (!stack.isEmpty() && stack.peek() <= a[i]) stack.pop();
            result[i] = stack.isEmpty() ? -1 : stack.peek();
            stack.push(a[i]);
        }
        return result;
    }

    // 7. Enumerate subsets: O(n * 2^n) time/output, O(n) auxiliary stack.
    static List<List<Integer>> subsets(int[] a) {
        var result = new ArrayList<List<Integer>>();
        enumerate(a, 0, new ArrayList<>(), result);
        return result;
    }
    private static void enumerate(int[] a, int i, List<Integer> path, List<List<Integer>> result) {
        if (i == a.length) { result.add(List.copyOf(path)); return; }
        enumerate(a, i + 1, path, result);
        path.add(a[i]);
        enumerate(a, i + 1, path, result);
        path.removeLast();
    }

    record Tree(int value, Tree left, Tree right) {}

    // 8. Level-order traversal: O(n) time, O(width) auxiliary space.
    static List<Integer> breadth(Tree root) {
        var result = new ArrayList<Integer>();
        var queue = new ArrayDeque<Tree>();
        if (root != null) queue.add(root);
        while (!queue.isEmpty()) {
            Tree t = queue.remove();
            result.add(t.value);
            if (t.left != null) queue.add(t.left);
            if (t.right != null) queue.add(t.right);
        }
        return result;
    }

    // 9. Diameter in edges: O(n) time, O(height) stack.
    record Measure(int height, int diameter) {}
    static Measure measure(Tree t) {
        if (t == null) return new Measure(0, 0);
        Measure l = measure(t.left), r = measure(t.right);
        return new Measure(1 + Math.max(l.height, r.height),
            Math.max(l.height + r.height, Math.max(l.diameter, r.diameter)));
    }

    // 10. Strict BST validation: O(n) time, O(height) stack.
    static boolean bst(Tree t) { return ordered(t, Long.MIN_VALUE, Long.MAX_VALUE); }
    private static boolean ordered(Tree t, long low, long high) {
        return t == null || (low < t.value && t.value < high
            && ordered(t.left, low, t.value) && ordered(t.right, t.value, high));
    }

    // 11. Kth largest: O(n log(k+1)) time, O(k) space.
    static int kth(int[] a, int k) {
        if (k < 1 || k > a.length) throw new IllegalArgumentException("Invalid rank");
        var heap = new PriorityQueue<Integer>();
        for (int x : a) {
            heap.add(x);
            if (heap.size() > k) heap.remove();
        }
        return heap.element();
    }

    // 12. Maximum non-overlapping half-open intervals: O(n log n) time, O(n) space.
    static int schedule(int[][] intervals) {
        int[][] sorted = intervals.clone();
        Arrays.sort(sorted, Comparator.comparingInt(a -> a[1]));
        int end = Integer.MIN_VALUE, count = 0;
        for (int[] slot : sorted) {
            if (slot[0] >= slot[1]) throw new IllegalArgumentException("Invalid interval");
            if (slot[0] >= end) { end = slot[1]; count++; }
        }
        return count;
    }

    // 13. Unweighted distances: O(V + E) time, O(V) space. Unreachable = -1.
    static int[] distances(int[][] graph, int source) {
        int[] d = new int[graph.length];
        Arrays.fill(d, -1);
        d[source] = 0;
        var queue = new ArrayDeque<Integer>();
        queue.add(source);
        while (!queue.isEmpty()) {
            int u = queue.remove();
            for (int v : graph[u]) if (d[v] == -1) {
                d[v] = d[u] + 1;
                queue.add(v);
            }
        }
        return d;
    }

    // 14. Kahn cycle detection: O(V + E) time, O(V) space.
    static boolean acyclic(int[][] graph) {
        int[] in = new int[graph.length];
        for (int[] neighbors : graph) for (int v : neighbors) in[v]++;
        var ready = new ArrayDeque<Integer>();
        for (int i = 0; i < in.length; i++) if (in[i] == 0) ready.add(i);
        int removed = 0;
        while (!ready.isEmpty()) {
            int u = ready.remove();
            removed++;
            for (int v : graph[u]) if (--in[v] == 0) ready.add(v);
        }
        return removed == graph.length;
    }

    // 15. Bellman-Ford: O(VE + V) time, O(V) space. Vertices numbered from zero.
    record Edge(int from, int to, int weight) {}
    static long[] shortest(int vertices, List<Edge> edges, int source) {
        long[] d = new long[vertices];
        Arrays.fill(d, Long.MAX_VALUE);
        d[source] = 0;
        for (int step = 0; step < vertices; step++) {
            boolean changed = false;
            for (Edge e : edges) {
                if (d[e.from] == Long.MAX_VALUE) continue;
                long next = d[e.from] + e.weight;
                if (next >= d[e.to]) continue;
                if (step == vertices - 1) throw new IllegalArgumentException("Reachable negative cycle");
                d[e.to] = next;
                changed = true;
            }
            if (!changed) break;
        }
        return d;
    }

    // 16. Kruskal forest cost: O(V + E log(E+1)) time, O(V+E) space.
    static long forest(int n, List<Edge> edges) {
        int[] parent = new int[n], size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
        long cost = 0;
        for (Edge e : edges.stream().sorted(Comparator.comparingInt(Edge::weight)).toList()) {
            int u = root(parent, e.from), v = root(parent, e.to);
            if (u == v) continue;
            if (size[u] < size[v]) { int tmp = u; u = v; v = tmp; }
            parent[v] = u;
            size[u] += size[v];
            cost += e.weight;
        }
        return cost;
    }
    private static int root(int[] parent, int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    // 17. Paths moving right or down: O(rows * cols) time, O(cols) space.
    static long paths(int rows, int cols) {
        if (rows <= 0 || cols <= 0) return 0;
        long[] d = new long[cols];
        d[0] = 1;
        for (int i = 0; i < rows; i++)
            for (int j = 1; j < cols; j++) d[j] = Math.addExact(d[j], d[j - 1]);
        return d[cols - 1];
    }

    // 18. 0/1 subset sum for nonnegative input: O(n * (target+1)) time, O(target+1) space.
    static boolean subset(int[] values, int target) {
        if (target < 0) return false;
        boolean[] can = new boolean[target + 1];
        can[0] = true;
        for (int v : values) {
            if (v < 0) throw new IllegalArgumentException("Negative value");
            for (int j = target; j >= v; j--) can[j] |= can[j - v];
        }
        return can[target];
    }

    // 19. Strict LIS via minimum tails: O(n log n) time, O(n) space.
    static int lis(int[] values) {
        int[] tails = new int[values.length];
        int length = 0;
        for (int x : values) {
            int i = Arrays.binarySearch(tails, 0, length, x);
            if (i < 0) i = -i - 1;
            tails[i] = x;
            if (i == length) length++;
        }
        return length;
    }

    // 20. Unlimited transactions, fee on sale: O(n) time, O(1) space.
    static long profit(int[] prices, int fee) {
        if (prices.length == 0) return 0;
        long cash = 0, holding = -(long) prices[0];
        for (int i = 1; i < prices.length; i++) {
            long oldCash = cash;
            cash = Math.max(cash, holding + prices[i] - fee);
            holding = Math.max(holding, oldCash - prices[i]);
        }
        return cash;
    }

    // 21. Count set bits by clearing the lowest one: O(set bits) time, O(1) space.
    static int bits(int x) {
        int n = 0;
        while (x != 0) { x &= x - 1; n++; }
        return n;
    }

    // 22. Longest zero-sum subarray: expected O(n) time and space.
    static int zeroSum(int[] a) {
        var first = new HashMap<Long, Integer>();
        first.put(0L, -1);
        long sum = 0;
        int longest = 0;
        for (int i = 0; i < a.length; i++) {
            sum += a[i];
            first.putIfAbsent(sum, i);
            longest = Math.max(longest, i - first.get(sum));
        }
        return longest;
    }

    // 23. Missing member of 0..n, no duplicates: O(n) time, O(1) space.
    static int missing(int[] values) {
        int result = values.length;
        for (int i = 0; i < values.length; i++) result ^= i ^ values[i];
        return result;
    }

    // 24. Unicode anagrams, exact case: expected O(n+m) time, O(alphabet) space.
    static boolean anagrams(String a, String b) {
        var counts = new HashMap<Integer, Integer>();
        a.codePoints().forEach(c -> counts.merge(c, 1, Integer::sum));
        b.codePoints().forEach(c -> counts.merge(c, -1, Integer::sum));
        return counts.values().stream().allMatch(n -> n == 0);
    }
}
