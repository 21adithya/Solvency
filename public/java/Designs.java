import java.util.*;
import java.util.function.*;

/** Small in-process models for the fifteen LLD prompts. Money is in cents. */
public final class Designs {
    private Designs() {}

    enum Size { SMALL, LARGE }
    record Ticket(UUID id, int spot) {}
    static final class ParkingLot {
        private final List<Size> sizes;
        private final Map<Integer, UUID> occupied = new HashMap<>();
        ParkingLot(List<Size> sizes) { this.sizes = List.copyOf(sizes); }

        synchronized Optional<Ticket> park(Size size) {
            for (int i = 0; i < sizes.size(); i++) {
                if (sizes.get(i).compareTo(size) >= 0 && !occupied.containsKey(i)) {
                    var id = UUID.randomUUID();
                    occupied.put(i, id);
                    return Optional.of(new Ticket(id, i));
                }
            }
            return Optional.empty();
        }
        synchronized boolean leave(Ticket t) { return occupied.remove(t.spot(), t.id()); }
    }

    static final class LibraryCopy {
        private final Queue<String> holds = new ArrayDeque<>();
        private String borrower;
        private int dueDay;

        void request(String reader, int day) {
            if (reader.equals(borrower) || holds.contains(reader)) return;
            if (borrower == null) { borrower = reader; dueDay = day + 14; }
            else holds.add(reader);
        }
        boolean renew(String reader) {
            if (!reader.equals(borrower) || !holds.isEmpty()) return false;
            dueDay += 14;
            return true;
        }
        void giveBack(String reader, int day) {
            if (!reader.equals(borrower)) throw new IllegalStateException();
            borrower = null;
            if (!holds.isEmpty()) request(holds.remove(), day);
        }
        int dueDay() { return dueDay; }
    }

    // Process calls FIFO, choosing the closest available car for the oldest call.
    static final class Dispatcher {
        private final Queue<Integer> calls = new ArrayDeque<>();
        void request(int floor) { calls.add(floor); }
        record Trip(int car, int floor) {}
        Optional<Trip> assign(Map<Integer, Integer> idleCars) {
            if (calls.isEmpty() || idleCars.isEmpty()) return Optional.empty();
            int target = calls.remove();
            int car = Collections.min(idleCars.keySet(),
                Comparator.comparingLong(id -> Math.abs((long) idleCars.get(id) - target)));
            return Optional.of(new Trip(car, target));
        }
    }

    enum Level { INFO, WARN, ERROR }
    record Logger(Level minimum, Consumer<String> sink) {
        void write(Level level, String message) {
            if (level.compareTo(minimum) >= 0) sink.accept(message);
        }
    }

    static final class Cart {
        private long subtotal;
        private final Map<String, LongUnaryOperator> coupons = new LinkedHashMap<>();
        void add(long price) {
            if (price < 0) throw new IllegalArgumentException();
            subtotal = Math.addExact(price, subtotal);
        }
        void apply(String code, LongUnaryOperator discount) { coupons.putIfAbsent(code, discount); }
        long total() {
            long value = subtotal;
            for (var rule : coupons.values()) value = Math.clamp(rule.applyAsLong(value), 0L, value);
            return value;
        }
    }

    static List<String> notifyChannels(Map<String, Consumer<String>> channels, String message) {
        var failures = new ArrayList<String>();
        channels.forEach((name, send) -> {
            try { send.accept(message); } catch (RuntimeException e) { failures.add(name); }
        });
        return List.copyOf(failures);
    }

    static final class Lru<K, V> {
        private final LinkedHashMap<K, V> data = new LinkedHashMap<>(16, .75f, true);
        private final int capacity;
        Lru(int capacity) {
            if (capacity < 1) throw new IllegalArgumentException();
            this.capacity = capacity;
        }
        void put(K key, V value) {
            data.put(key, value);
            if (data.size() > capacity) data.pollFirstEntry();
        }
        V get(K key) { return data.get(key); }
    }

    static final class WindowLimit {
        private final LongSupplier clock;
        private final int limit;
        private long window = -1;
        private int count;
        WindowLimit(LongSupplier millis, int perSecond) { clock = millis; limit = perSecond; }
        synchronized boolean allow() {
            long now = clock.getAsLong() / 1000;
            if (now > window) { window = now; count = 0; }
            if (count >= limit) return false;
            count++;
            return true;
        }
    }

    static final class Course {
        private final Set<String> enrolled = new HashSet<>();
        private final int seats;
        private final Set<String> required;
        Course(int seats, Set<String> required) { this.seats = seats; this.required = Set.copyOf(required); }
        synchronized boolean enroll(String student, Set<String> passed) {
            return passed.containsAll(required) && enrolled.size() < seats && enrolled.add(student);
        }
    }

    enum Stage { TODO, ACTIVE, DONE }
    static final class Task {
        private final Deque<Stage> history = new ArrayDeque<>(List.of(Stage.TODO));
        Stage stage() { return history.element(); }
        void advance() {
            history.push(switch (stage()) {
                case TODO -> Stage.ACTIVE;
                case ACTIVE -> Stage.DONE;
                case DONE -> throw new IllegalStateException("Already complete");
            });
        }
        void undo() { if (history.size() > 1) history.pop(); }
    }

    static final class Calendar {
        private final NavigableMap<Integer, Integer> slots = new TreeMap<>();
        synchronized boolean reserve(int start, int end) {
            var before = slots.floorEntry(start);
            var after = slots.ceilingKey(start);
            if (end <= start || (before != null && before.getValue() > start) || (after != null && after < end)) return false;
            slots.put(start, end);
            return true;
        }
    }

    sealed interface Entry permits File, Directory { long bytes(); }
    record File(long bytes) implements Entry {
        File { if (bytes < 0) throw new IllegalArgumentException(); }
    }
    record Directory(List<Entry> children) implements Entry {
        Directory { children = List.copyOf(children); }
        public long bytes() { return children.stream().mapToLong(Entry::bytes).reduce(0L, Math::addExact); }
    }

    enum Result { PAID, DECLINED, UNKNOWN }
    interface Payments { Result charge(int amount); }
    static Payments adapt(IntPredicate legacy) {
        return cents -> {
            try { return legacy.test(cents) ? Result.PAID : Result.DECLINED; }
            catch (RuntimeException e) { return Result.UNKNOWN; }
        };
    }

    static final class Reservation {
        private final Runnable release;
        private Result state = Result.UNKNOWN;
        Reservation(Runnable release) { this.release = release; }
        synchronized Result settle(Result outcome) {
            if (state != Result.UNKNOWN) return state;
            state = Objects.requireNonNull(outcome);
            if (state == Result.DECLINED) release.run();
            return state;
        }
    }

    static final class Room {
        private final Set<String> members;
        private record Key(String user, UUID id) {}
        private final Map<Key, String> messages = new LinkedHashMap<>();
        Room(Set<String> members) { this.members = Set.copyOf(members); }
        synchronized boolean send(String user, UUID id, String text) {
            if (!members.contains(user)) throw new SecurityException("Join first");
            return messages.putIfAbsent(new Key(user, id), Objects.requireNonNull(text)) == null;
        }
    }
}
