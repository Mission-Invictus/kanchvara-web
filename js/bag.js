// Bag + checkout: lines, address, payment (Razorpay prepaid or COD), confirmation.
(function () {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const API = 'https://api.missioninvictus.com/api/v1/kanchvara'
  const COD_FEE = 49
  let codMax = 1500
  let all = []
  const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal']
  $('state').insertAdjacentHTML('beforeend', STATES.map((s) => '<option>' + s + '</option>').join(''))

  const payMethod = () => document.querySelector('input[name="pay"]:checked').value
  const lines = () => KV.read().map((l) => Object.assign({}, l, { p: all.find((x) => x.id === l.id) })).filter((l) => l.p)
  const subtotal = () => lines().reduce((s, l) => s + l.p.price * l.qty, 0)

  function render () {
    const ls = lines()
    if (!ls.length) { $('bagView').hidden = true; $('emptyBag').hidden = false; $('paybar').classList.remove('show'); return }
    $('emptyBag').hidden = true; $('bagView').hidden = false; if (typeof syncBar === 'function') setTimeout(syncBar, 0)
    $('lines').innerHTML = ls.map((l) => {
      const k = KV.keyOf(l)
      return '<div class="line"><img src="' + KV.esc(l.p.imgs[0]) + '" alt="" width="76" height="95">' +
        '<div><a class="line-t" href="/p.html?id=' + encodeURIComponent(l.id) + '">' + KV.esc(l.p.title) + '</a>' +
        (l.size ? '<div class="line-s">Size: ' + KV.esc(l.size) + '</div>' : '') +
        '<div class="line-row"><span class="qty"><button type="button" data-k="' + KV.esc(k) + '" data-d="-1" aria-label="One less"' + (l.qty <= 1 ? ' disabled' : '') + '>−</button><span aria-live="polite">' + l.qty + '</span><button type="button" data-k="' + KV.esc(k) + '" data-d="1" aria-label="One more"' + (l.qty >= 5 ? ' disabled' : '') + '>+</button></span>' +
        '<span class="price num" style="font-size:1.15rem">' + KV.rupees(l.p.price * l.qty) + '</span></div>' +
        '<button class="rm" type="button" data-rm="' + KV.esc(k) + '">Remove</button></div></div>'
    }).join('')
    totals()
  }

  function totals () {
    const sub = subtotal(); const cod = payMethod() === 'cod'
    const codOk = sub <= codMax
    const codInput = document.querySelector('input[value="cod"]')
    codInput.disabled = !codOk
    $('codNote').textContent = codOk ? 'Pay cash when it arrives · +₹49 COD charge' : 'Available on orders up to ' + KV.rupees(codMax)
    if (!codOk && cod) document.querySelector('input[value="razorpay"]').checked = true
    const isCod = payMethod() === 'cod'
    $('sItems').textContent = lines().reduce((s, l) => s + l.qty, 0)
    $('sSub').textContent = KV.rupees(sub)
    $('sCodRow').hidden = !isCod
    $('sTot').textContent = KV.rupees(sub + (isCod ? COD_FEE : 0))
    $('pbTot').textContent = KV.rupees(sub + (isCod ? COD_FEE : 0))
    $('placeBtn').textContent = isCod ? 'Place COD order · ' + KV.rupees(sub + COD_FEE) : 'Pay ' + KV.rupees(sub) + ' securely'
  }

  $('lines').addEventListener('click', (e) => {
    const q = e.target.closest('[data-d]'); const r = e.target.closest('[data-rm]')
    if (q) { const l = KV.read().find((x) => KV.keyOf(x) === q.dataset.k); if (l) KV.setQty(q.dataset.k, Math.max(1, Math.min(5, l.qty + Number(q.dataset.d)))) }
    if (r) KV.setQty(r.dataset.rm, 0)
    if (q || r) render()
  })
  document.querySelectorAll('input[name="pay"]').forEach((r) => r.addEventListener('change', () => {
    totals()
    if (payMethod() === 'razorpay') return
    window.kvTrack('AddPaymentInfo', { value: subtotal() + COD_FEE, currency: 'INR', payment_method: 'cod' })
  }))

  // ---------- validation ----------
  const cleanPhone = (v) => { let p = v.replace(/[\s\-().]/g, ''); if (/^0[6-9]\d{9}$/.test(p)) p = p.slice(1); if (/^\+?91[6-9]\d{9}$/.test(p)) p = p.replace(/^\+?91/, ''); return p }
  const RULES = {
    name: (v) => v.trim().length >= 2 || 'Enter your full name',
    phone: (v) => /^[6-9]\d{9}$/.test(cleanPhone(v)) || 'Enter a valid 10-digit mobile number',
    addressLine: (v) => v.trim().length >= 5 || 'Enter your house number and street',
    pincode: (v) => /^[1-9]\d{5}$/.test(v.trim()) || 'Enter a valid 6-digit PIN code',
    city: (v) => v.trim().length >= 2 || 'Enter your city',
    state: (v) => !!v || 'Choose your state',
    email: (v) => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Check the email address'
  }
  function check (id) {
    const el = $(id); const res = RULES[id](el.value); const fld = el.closest('.fld')
    let err = fld.querySelector('.err')
    if (res === true) { fld.classList.remove('bad'); el.removeAttribute('aria-invalid'); if (err) err.remove(); return true }
    fld.classList.add('bad'); el.setAttribute('aria-invalid', 'true')
    if (!err) { err = document.createElement('p'); err.className = 'err'; err.id = id + 'Err'; fld.appendChild(err); el.setAttribute('aria-describedby', err.id) }
    err.textContent = res
    return false
  }
  Object.keys(RULES).forEach((id) => $(id).addEventListener('blur', () => { if ($(id).value || $(id).closest('.bad')) check(id) }))

  // PIN → city/state autofill (India Post public API); silent if it fails
  $('pincode').addEventListener('input', () => {
    const v = $('pincode').value.replace(/\D/g, '').slice(0, 6); $('pincode').value = v
    if (v.length !== 6) return
    fetch('https://api.postalpincode.in/pincode/' + v).then((r) => r.json()).then((j) => {
      const po = j && j[0] && j[0].PostOffice && j[0].PostOffice[0]; if (!po) return
      if (!$('city').value) $('city').value = po.District
      const st = STATES.find((s) => s.toLowerCase() === String(po.State).toLowerCase())
      if (st && !$('state').value) $('state').value = st
    }).catch(() => {})
  })

  // Restore last address (on this device only)
  try { const a = JSON.parse(localStorage.getItem('kv_addr') || 'null'); if (a) Object.keys(a).forEach((k) => { if ($(k) && !$(k).value) $(k).value = a[k] }) } catch (e) {}

  function payload () {
    const d = {}
    ;['name', 'phone', 'addressLine', 'area', 'landmark', 'pincode', 'city', 'state', 'email'].forEach((k) => { d[k] = $(k).value.trim() })
    d.phone = cleanPhone(d.phone)
    d.items = KV.read().map((l) => ({ id: l.id, size: l.size || '', qty: l.qty }))
    return d
  }

  function busy (on, label) {
    const b = $('placeBtn'); b.disabled = on
    if (on) b.innerHTML = '<span class="spin" aria-hidden="true"></span> ' + label
    else totals()
  }
  function showErr (msg) { $('formErr').textContent = msg; $('formErr').hidden = !msg }

  function done (orderNo, amount, method) {
    const ids = KV.read().map((l) => l.id)
    window.kvTrack('Purchase', { value: amount, currency: 'INR', content_ids: ids, content_type: 'product', num_items: KV.count() })
    KV.clear()
    $('bagView').hidden = true; $('paybar').classList.remove('show'); $('done').hidden = false
    $('doneNo').textContent = orderNo
    $('doneMsg').textContent = method === 'cod'
      ? 'We will call or WhatsApp you to confirm, then ship. Keep ' + KV.rupees(amount) + ' cash ready at delivery.'
      : 'Payment of ' + KV.rupees(amount) + ' received. Your jewellery ships within 1–2 days.'
    scrollTo(0, 0); $('doneTitle').focus()
  }

  let started = false
  $('placeBtn').addEventListener('click', () => {
    showErr('')
    const bad = Object.keys(RULES).filter((id) => !check(id))
    if (bad.length) { $(bad[0]).focus(); showErr('Please fill in the highlighted details.'); return }
    if (!lines().length) { render(); return }
    const data = payload()
    try { const a = Object.assign({}, data); delete a.items; localStorage.setItem('kv_addr', JSON.stringify(a)) } catch (e) {}
    const method = payMethod()
    if (!started) { started = true; window.kvTrack('InitiateCheckout', { value: subtotal(), currency: 'INR', num_items: KV.count(), content_ids: data.items.map((i) => i.id), content_type: 'product' }) }

    if (method === 'cod') {
      busy(true, 'Placing order…')
      fetch(API + '/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then((r) => r.json().then((j) => ({ ok: r.ok, j: j })))
        .then(({ ok, j }) => {
          if (!ok) throw new Error((j && (j.info || j.message)) || 'Could not place the order.')
          const d = (j.data && j.data.data) || j.data || {}
          done(d.orderNo, d.amount, 'cod')
        })
        .catch((e) => { busy(false); showErr(e.message && e.message !== 'Failed to fetch' ? e.message : 'No internet connection. Please try again.') })
      return
    }

    if (!window.MIPay) { showErr('Online payment is loading, please try again in a moment.'); return }
    window.kvTrack('AddPaymentInfo', { value: subtotal(), currency: 'INR', payment_method: 'online' })
    busy(true, 'Opening payment…')
    window.MIPay.checkout({ product: 'kanchvara', data: data, theme: '#4a0d17', onOpen: () => busy(true, 'Waiting for payment…') })
      .then((paid) => { const r = paid.result || {}; done(r.orderNo, r.amount || paid.amount, 'razorpay') })
      .catch((e) => {
        busy(false)
        if (e.code === 'dismissed') showErr('Payment not completed. You can try again, or choose Cash on Delivery.')
        else if (e.code === 'network') showErr('No internet connection. Please try again.')
        else showErr(e.message || 'Payment could not start. Please try again or choose Cash on Delivery.')
      })
  })

  // phone: sticky bottom bar until the real button is on screen
  let btnSeen = false
  function syncBar () {
    const show = !btnSeen && !$('bagView').hidden
    $('paybar').classList.toggle('show', show); $('paybar').setAttribute('aria-hidden', String(!show)); $('pbBtn').tabIndex = show ? 0 : -1
  }
  $('pbBtn').addEventListener('click', () => $('placeBtn').click())
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { btnSeen = e.isIntersecting; syncBar() }).observe($('placeBtn'))
  }

  fetch(API + '/config').then((r) => r.json()).then((j) => { const d = (j.data && j.data.data) || j.data || {}; if (d.codMax) { codMax = d.codMax; totals() } }).catch(() => {})
  KV.products().then((list) => { all = list; render() }).catch(() => { $('emptyBag').hidden = false })
})()
