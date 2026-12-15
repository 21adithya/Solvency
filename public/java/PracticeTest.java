import java.util.*;
import java.util.concurrent.atomic.*;

public final class PracticeTest {
    private static void algorithms() {
        assert Arrays.equals(Algorithms.pair(new int[]{5, 5}, 10), new int[]{0, 1});
        assert Algorithms.pair(new int[]{Integer.MAX_VALUE, 2}, Integer.MIN_VALUE + 1).length == 0;
        assert Algorithms.maxSum(new int[]{-4, -2, -5}) == -2;
        assert Algorithms.lowerBound(new int[]{1, 2, 2, 3}, 2) == 1;
        assert Algorithms.distinct("abba") == 2;
        var list = new Algorithms.Link(1, new Algorithms.Link(2, null));
        assert Algorithms.reverse(list).next == list && list.next == null;
        assert Arrays.equals(Algorithms.greater(new int[]{1, 1, 4, 3}), new int[]{4, 4, -1, -1});
        assert new HashSet<>(Algorithms.subsets(new int[]{1, 2, 3})).size() == 8;
        var tree = new Algorithms.Tree(3, new Algorithms.Tree(2, null, null), new Algorithms.Tree(4, null, null));
        assert Algorithms.breadth(tree).equals(List.of(3, 2, 4));
        assert Algorithms.measure(tree).diameter() == 2;
        assert Algorithms.bst(tree) && !Algorithms.bst(new Algorithms.Tree(4, tree, null));
        assert Algorithms.kth(new int[]{3, 2, 3, 4}, 2) == 3;
        assert Algorithms.schedule(new int[][]{{0, 4}, {1, 2}, {2, 3}}) == 2;
        int[][] graph = {{1}, {2}, {}, {}};
        assert Arrays.equals(Algorithms.distances(graph, 0), new int[]{0, 1, 2, -1});
        assert Algorithms.acyclic(graph) && !Algorithms.acyclic(new int[][]{{1}, {0}});
        var edges = List.of(new Algorithms.Edge(0, 1, 3), new Algorithms.Edge(0, 2, 7), new Algorithms.Edge(1, 2, -2));
        assert Algorithms.shortest(3, edges, 0)[2] == 1;
        assert Algorithms.forest(3, edges) == 1;
        assert Algorithms.paths(3, 4) == 10;
        assert !Algorithms.subset(new int[]{3, 5}, 6) && Algorithms.subset(new int[]{3, 5}, 8);
        assert Algorithms.lis(new int[]{2, 2, 1, 4, 5}) == 3;
        assert Algorithms.profit(new int[]{1, 3, 2, 8, 4, 9}, 2) == 8;
        assert Algorithms.bits(-1) == 32;
        assert Algorithms.zeroSum(new int[]{1, -1, 2, -2, 3}) == 4;
        assert Algorithms.missing(new int[]{3, 0, 1}) == 2;
        assert Algorithms.anagrams("ab\uD83D\uDE80", "\uD83D\uDE80ba");
    }

    private static void designs() {
        var lot = new Designs.ParkingLot(List.of(Designs.Size.LARGE));
        var ticket = lot.park(Designs.Size.LARGE).orElseThrow();
        assert lot.park(Designs.Size.SMALL).isEmpty() && lot.leave(ticket) && !lot.leave(ticket);
        var copy = new Designs.LibraryCopy();
        copy.request("A", 1);
        copy.request("B", 2);
        assert !copy.renew("A");
        copy.giveBack("A", 7);
        assert copy.dueDay() == 21 && copy.renew("B");
        var lift = new Designs.Dispatcher();
        lift.request(4);
        assert lift.assign(Map.of(1, 10, 2, 3)).orElseThrow().car() == 2;
        var out = new ArrayList<String>();
        var log = new Designs.Logger(Designs.Level.WARN, out::add);
        log.write(Designs.Level.INFO, "skip");
        log.write(Designs.Level.ERROR, "failed");
        assert out.equals(List.of("failed"));
        var cart = new Designs.Cart();
        cart.add(1000);
        cart.apply("less", n -> n - 150);
        cart.apply("less", n -> n - 150);
        assert cart.total() == 850;
        var failed = Designs.notifyChannels(Map.of("sms", m -> { throw new IllegalStateException(); }, "email", out::add), "ok");
        assert failed.equals(List.of("sms")) && out.contains("ok");
        var cache = new Designs.Lru<Integer, Integer>(2);
        cache.put(1, 10); cache.put(2, 20); cache.get(1); cache.put(3, 30);
        assert cache.get(2) == null && cache.get(1) == 10;
        var clock = new AtomicLong(999);
        var limiter = new Designs.WindowLimit(clock::get, 1);
        assert limiter.allow() && !limiter.allow();
        clock.incrementAndGet();
        assert limiter.allow();
        var course = new Designs.Course(1, Set.of("intro"));
        assert !course.enroll("A", Set.of()) && course.enroll("A", Set.of("intro")) && !course.enroll("B", Set.of("intro"));
        var task = new Designs.Task();
        task.advance(); task.advance(); task.undo();
        assert task.stage() == Designs.Stage.ACTIVE;
        var slots = new Designs.Calendar();
        assert slots.reserve(1, 3) && slots.reserve(3, 4) && !slots.reserve(2, 5);
        var folder = new Designs.Directory(List.of(new Designs.File(12), new Designs.Directory(List.of(new Designs.File(8)))));
        assert folder.bytes() == 20;
        assert Designs.adapt(n -> { throw new IllegalStateException(); }).charge(100) == Designs.Result.UNKNOWN;
        var count = new AtomicInteger();
        var order = new Designs.Reservation(count::incrementAndGet);
        order.settle(Designs.Result.DECLINED);
        order.settle(Designs.Result.DECLINED);
        assert count.get() == 1;
        var room = new Designs.Room(Set.of("A"));
        var id = UUID.randomUUID();
        assert room.send("A", id, "hello") && !room.send("A", id, "hello");
        try { room.send("B", id, "hi"); throw new AssertionError(); } catch (SecurityException expected) {}
    }

    public static void main(String[] args) {
        if (!PracticeTest.class.desiredAssertionStatus()) throw new IllegalStateException("Enable assertions with -ea");
        algorithms();
        designs();
        System.out.println("24 weekly algorithms and 15 design exercises passed.");
    }
}
