# Project API and architecture

The browser and service share an origin. Prefix REST paths below with `/api`. Send JSON and `Authorization: Bearer <token>` except for health, login and registration. Errors have shape `{ "error": "..." }`. Invalid input returns 400, missing or expired identity 401, role or membership violations 403, missing records 404, and duplicate records or inventory conflicts 409.

## Identity

| Method and path | Request and response |
|---|---|
| `GET /health` | Checks SQL connectivity; returns `{ "ok": true }`. |
| `POST /register` | `{ "name":"Sam", "email":"sam@example.test", "password":"eight-or-more" }` → 201 `{ user, token }`. Creates only students. |
| `POST /login` | `{ email, password }` → `{ user, token }`. |
| `GET /me` | Current `{ id, name, email, role }`. |

The server salts and hashes passwords with scrypt. Tokens use HS256, a fixed audience and an eight-hour expiry. The server reloads the user and role from SQL. Room sockets verify the same JWT on connection and disconnect at expiry.

## Campus

Paged lists accept `?page=1&size=10` (size 1–50) and return `{ page, size, total, items }`. Identifiers are UUIDs.

| Method and path | Access | Body / result |
|---|---|---|
| `GET /students` | Admin | Paged public student profiles |
| `POST /students` | Admin | `{ name, email, password }` → 201 profile |
| `PATCH /students/:id` | Admin | `{ name, email }` |
| `GET /courses` | Signed in | Paged `{ id, title }` |
| `POST /courses` | Admin | `{ title }` → 201 course |
| `PATCH /courses/:id` | Admin | `{ title }` |
| `DELETE /courses/:id` | Admin | Removes course and its enrollments, 204 |
| `GET /enrollments` | Admin: all; student: own | Paged `{ studentId, courseId, name, title }` |
| `PUT /enrollments/:courseId/:studentId` | Admin or matching student | Enroll, 204. Duplicate pair returns 409. |
| `DELETE /enrollments/:courseId/:studentId` | Admin or matching student | Withdraw, 204 |

Foreign keys and a composite primary key enforce valid, unique enrollments. The API uses parameterized queries; page bounds are validated integers.

## Shop

| Method and path | Access | Body / result |
|---|---|---|
| `GET /products` | Signed in | `{ items, sandbox }`; prices in USD cents |
| `POST /products` | Admin | `{ title, price, stock }` → 201 product |
| `PATCH /products/:id` | Admin | `{ title, price, stock, previousStock }`; stale inventory gives 409 |
| `GET /shop/summary` | Admin | Paid order count, test revenue in cents, available units and count of products with fewer than five units |
| `GET /orders` | Admin: all; student: own | Paged orders, newest first |
| `POST /orders` | Signed in | `{ id, payment, items: [{ id, quantity }] }` → order |

Choose a new UUID per checkout and reuse it for retries. `payment` is `approved` or `declined`, selecting only sandbox instruments. Send 1–50 distinct products and 1–99 units per item. Totals are recalculated from the database.

1. A transaction claims the order ID, locks products in stable order, validates stock and reserves all items together. SQLite serializes transactions on its single connection. MySQL uses row locks.
2. Outside the transaction, the local simulator or Stripe test PaymentIntent processes the payment. Stripe receives the order UUID as its idempotency key. A provider timeout or uncertain result leaves the reservation pending. Retry from the original buyer's orders; do not create another checkout to resolve the original one.
3. A second transaction locks the order. A confirmed decline restores stock once. A confirmed approval writes `paid` and a durable SQL job together. The worker checks jobs every three seconds; status update and job removal commit atomically. `fulfilled` represents simulated fulfillment.
4. With Redis configured, catalog reads use cache-aside with a 30-second TTL. Inventory writes rotate the cache generation. Slow fills of the previous generation cannot repopulate the current key. If a connected cache goes offline, reads can fall back to SQL. Checkout always checks SQL.

## Private collaboration

| Method and path | Access | Body / result |
|---|---|---|
| `GET /rooms` | Signed in | Member rooms. `invite` appears only for the owner. |
| `POST /rooms` | Signed in | `{ title }` → 201 `{ id, title, invite }` and owner membership |
| `POST /rooms/join` | Invite holder | `{ invite }` → `{ id, title }`. Joining again is safe. |
| `GET /rooms/:id/messages` | Member | Stored messages ordered by timestamp, then ID |

Socket.IO uses WebSocket transport on `/socket.io/`. Supply `auth: { token }` at connection. Both events require an acknowledgment callback returning `{ data }` or `{ error }`.

```js
import { io } from 'socket.io-client'

const socket = io({ auth: { token }, transports: ['websocket'] })
socket.on('message', mergeMessage)
socket.on('connect', async () => {
  const replay = await socket.timeout(10000).emitWithAck('subscribe', { room })
  if (replay.data) replay.data.forEach(mergeMessage)
})
const input = { room, clientId: crypto.randomUUID(), body: 'Study group at 3?' }
const reply = await socket.timeout(5000).emitWithAck('send', input)
```

`room` is the room UUID. `mergeMessage` should upsert by server `id`. Message bodies must be 1–2,000 characters. The service checks membership on each event. It joins the socket before reading history to avoid a gap. A unique `(room_id, user_id, client_id)` constraint suppresses duplicate writes and broadcasts. A duplicate send acknowledges the original message. The browser keeps unacknowledged messages per account and room in session storage, resends the same client IDs after reconnect, and merges overlapping history, broadcasts and acknowledgments.

This deployment uses one WebSocket process, full history replay and database durability. Scaling beyond a study room would require bounded replay with a durable cursor and a shared broadcast adapter. `npm run test:load` starts a temporary local server, connects 20 sockets to one room, sends five unique messages and one retry per socket, then checks each socket saw each ID exactly once. The reported duration includes replay verification.
