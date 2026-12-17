// Kanchvara shared store: product data, bag (localStorage), formatting, small UI helpers.
(function () {
  'use strict'
  const KEY = 'kv_bag_v1'
  const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN')
  let productsP = null

  function products () {
    if (!productsP) {
      const el = document.querySelector('link[rel="preload"][data-products]')
      const url = (el && el.href) || '/data/products.json'
      productsP = fetch(url).then((r) => { if (!r.ok) throw new Error('load'); return r.json() })
    }
    return productsP
  }

  function read () {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch (e) { return [] }
  }
  function write (lines) {
    try { localStorage.setItem(KEY, JSON.stringify(lines)) } catch (e) {}
    renderCount(true)
  }
  const keyOf = (l) => l.id + '|' + (l.size || '')

  function add (id, size, qty) {
    const lines = read()
    const k = id + '|' + (size || '')
    const hit = lines.find((l) => keyOf(l) === k)
    if (hit) hit.qty = Math.min(5, hit.qty + (qty || 1))
    else lines.push({ id: id, size: size || '', qty: qty || 1 })
    write(lines.slice(0, 10))
  }
  function setQty (k, qty) {
    const lines = read().map((l) => (keyOf(l) === k ? Object.assign({}, l, { qty: qty }) : l)).filter((l) => l.qty > 0)
    write(lines)
  }
  function clear () { write([]) }
  const count = () => read().reduce((s, l) => s + l.qty, 0)

  function renderCount (bump) {
    const n = count()
    document.querySelectorAll('[data-bag-count]').forEach((el) => {
      el.textContent = n
      el.hidden = n === 0
      if (bump && n) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump') }
    })
    document.querySelectorAll('[data-bag-link]').forEach((a) => a.setAttribute('aria-label', 'Bag, ' + n + (n === 1 ? ' item' : ' items')))
  }

  let toastT
  function toast (html) {
    let t = document.getElementById('kvToast')
    if (!t) {
      t = document.createElement('div')
      t.id = 'kvToast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite')
      document.body.appendChild(t)
    }
    t.innerHTML = html
    t.classList.add('show')
    clearTimeout(toastT)
    toastT = setTimeout(() => t.classList.remove('show'), 3200)
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const off = (p) => (p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0)
  const ordersLabel = (n) => (n >= 1000 ? (Math.floor(n / 100) / 10).toString().replace(/\.0$/, '') + 'k+' : n + '+')

  function card (p, eager) {
    const o = off(p)
    const needsSize = p.sizes && p.sizes.length > 1
    return '<article class="pc">' +
      '<div class="pc-img"><img src="' + esc(p.imgs[0]) + '" alt="' + esc(p.title) + '" width="400" height="500"' + (eager ? '' : ' loading="lazy" decoding="async"') + '>' +
      (o >= 10 ? '<span class="pc-off">' + o + '% off</span>' : '') + '</div>' +
      '<div class="pc-body">' +
      '<a class="pc-title" href="/p.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.title) + '</a>' +
      '<div class="pc-price"><span class="price num">' + rupees(p.price) + '</span>' + (p.mrp > p.price ? '<span class="mrp num">' + rupees(p.mrp) + '</span>' : '') + '</div>' +
      '<div class="pc-meta"><span class="star">★ ' + p.rating.toFixed(1) + '</span><span>' + ordersLabel(p.orders) + ' bought</span></div>' +
      '<button class="pc-add" type="button" data-add="' + esc(p.id) + '"' + (needsSize ? ' data-needs-size="1"' : '') + '>' + (needsSize ? 'Choose size' : 'Add to bag') + '</button>' +
      '</div></article>'
  }

  // Grid "Add to bag" buttons (event delegation)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]')
    if (!b) return
    const id = b.getAttribute('data-add')
    if (b.hasAttribute('data-needs-size')) { location.href = '/p.html?id=' + encodeURIComponent(id); return }
    products().then((all) => {
      const p = all.find((x) => x.id === id); if (!p) return
      add(id, (p.sizes && p.sizes[0]) || '', 1)
      window.kvTrack('AddToCart', { content_ids: [id], content_type: 'product', value: p.price, currency: 'INR' })
      b.classList.add('added'); b.textContent = 'Added ✓'
      setTimeout(() => { b.classList.remove('added'); b.textContent = 'Add to bag' }, 1600)
      toast('Added to bag <a href="/bag.html">View bag</a>')
    })
  })

  window.KV = { products, read, add, setQty, clear, count, keyOf, rupees, esc, off, card, toast, ordersLabel, renderCount }
  renderCount(false)
})()
