import { useState } from 'react'
import { Minus, Pencil, Plus, ShoppingCart } from 'lucide-react'
import { Panel } from '../ui.jsx'
import { Pager, submit, useAccount, useData } from './api.jsx'

const money = cents => `$${(cents / 100).toFixed(2)}`
function Inventory({ edit, cancel }) {
  const { api } = useAccount()
  return <Panel title={edit ? 'Update inventory' : 'Add product'}>
    <form className="stack" key={edit?.id} onSubmit={submit(async values => {
      await api(edit ? `/products/${edit.id}` : '/products', edit ? 'PATCH' : 'POST', {
        title: values.title, price: Math.round(Number(values.price) * 100), stock: Number(values.stock), previousStock: edit?.stock
      })
      cancel()
    })}>
      <label>Product name<input name="title" required defaultValue={edit?.title} maxLength="100" /></label>
      <div className="row">
        <label>Price (USD)<input name="price" required type="number" min=".01" step=".01" defaultValue={edit && edit.price / 100} /></label>
        <label>Units<input name="stock" required type="number" min="0" defaultValue={edit?.stock} /></label>
      </div>
      <div className="row">
        <button type="submit">{edit ? 'Update product' : 'Create product'}</button>
        {edit && <button type="button" onClick={cancel}>Cancel</button>}
      </div>
    </form>
  </Panel>
}

function Orders({ pay, busy }) {
  const { admin, user } = useAccount()
  const [page, select] = useState(1)
  const data = useData(`/orders?page=${page}`)
  return <Panel title={admin ? 'All orders' : 'My orders'}>
    {data && !data.items.length && <p>No orders yet.</p>}
    {data?.items.map(order => <div className="list-row" key={order.id}>
      <span>{order.items.map(i => `${i.quantity} × ${i.title}`).join(', ')}
        <small>{new Date(order.created_at).toLocaleString()} • {order.id.slice(0, 8)}</small>
      </span>
      <strong>{money(order.total)}</strong><b className="pill">{order.status}</b>
      {order.status === 'pending' && user.id === order.user_id &&
        <button disabled={busy} onClick={() => pay({ id: order.id, payment: order.payment,
          items: order.items.map(({ id, quantity }) => ({ id, quantity })) })}>Retry payment</button>}
    </div>)}
    <Pager data={data} select={select} />
  </Panel>
}

export default function Shop() {
  const { api, admin, user, refresh } = useAccount()
  const catalog = useData('/products')
  const summary = useData(admin ? '/shop/summary' : null)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const key = `project-z.cart.${user.id}`
  const fresh = () => ({ quantities: {}, payment: 'approved', id: crypto.randomUUID() })
  const [cart, setCart] = useState(() => JSON.parse(sessionStorage.getItem(key) || 'null') ?? fresh())
  const save = changes => {
    const next = { ...cart, ...changes, id: crypto.randomUUID() }
    sessionStorage.setItem(key, JSON.stringify(next))
    setCart(next)
  }
  const change = (id, delta) => {
    setNotice('')
    save({ quantities: { ...cart.quantities, [id]: (cart.quantities[id] ?? 0) + delta } })
  }
  const items = catalog?.items.filter(i => cart.quantities[i.id] > 0) ?? []
  const total = items.reduce((sum, i) => sum + i.price * cart.quantities[i.id], 0)
  async function pay(order) {
    setBusy(true)
    setNotice('')
    try {
      const result = await api('/orders', 'POST', order)
      if (result.status === 'declined') {
        setNotice('Payment declined. Inventory released.')
        if (order.id === cart.id) save({})
      } else {
        if (order.id === cart.id) save(fresh())
        setNotice(`Payment approved. Order ${result.id.slice(0, 8)}.`)
      }
    } catch { refresh() }
    finally { setBusy(false) }
  }
  return <>
    {summary && <Panel title="Admin dashboard">
      <div className="row wrap between">
        <span>Paid orders: <strong>{summary.ordersPaid}</strong></span>
        <span>Test revenue: <strong>{money(summary.revenue)}</strong></span>
        <span>Available units: <strong>{summary.available}</strong></span>
        <span>Below five units: <strong>{summary.lowStock}</strong></span>
      </div>
    </Panel>}
    <div className="grid">
      <div className="stack">
        <Panel title="Product catalog">
          {catalog?.items.map(p => <div key={p.id} className="list-row">
            <span><strong>{p.title}</strong><small>{money(p.price)} • {p.stock} in stock</small></span>
            {admin && <button className="icon" aria-label={`Edit ${p.title}`} onClick={() => setEdit(p)}><Pencil /></button>}
            <button disabled={busy || (cart.quantities[p.id] ?? 0) >= Math.min(p.stock, 99)} onClick={() => change(p.id, 1)}>Add to cart</button>
          </div>)}
        </Panel>
        {admin && <Inventory edit={edit} cancel={() => setEdit(null)} />}
      </div>
      <Panel title="Cart" icon={ShoppingCart}>
        {!items.length && <p>Add a product from the catalog.</p>}
        {items.map(i => <div className="list-row" key={i.id}>
          <span>{i.title}<small>{money(cart.quantities[i.id] * i.price)}</small></span>
          <button className="icon" disabled={busy} aria-label={`Remove one ${i.title}`} onClick={() => change(i.id, -1)}><Minus /></button>
          {cart.quantities[i.id]}
          <button className="icon" disabled={busy || cart.quantities[i.id] >= Math.min(i.stock, 99)}
            aria-label={`Add one ${i.title}`} onClick={() => change(i.id, 1)}><Plus /></button>
        </div>)}
        <label>{catalog?.sandbox} • test payments only
          <select disabled={busy} value={cart.payment} onChange={e => save({ payment: e.target.value })}>
            <option value="approved">Test card: approve</option>
            <option value="declined">Test card: decline</option>
          </select>
        </label>
        <button className="primary" disabled={!items.length || busy} onClick={() => pay({
          id: cart.id, payment: cart.payment, items: items.map(i => ({ id: i.id, quantity: cart.quantities[i.id] }))
        })}>{busy ? 'Processing…' : `Pay ${money(total)}`}</button>
        {notice && <p role="status">{notice}</p>}
      </Panel>
    </div>
    <Orders pay={pay} busy={busy} />
  </>
}
