// Product page
(function () {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const id = new URLSearchParams(location.search).get('id')
  let p = null
  let size = ''

  function notFound () {
    $('pd').innerHTML = '<div class="empty-bag" style="grid-column:1/-1"><h1>This piece is not available</h1><p>It may have sold out. See the rest of the collection.</p><a class="btn" href="/">Shop the collection</a></div>'
  }

  function gallery () {
    const track = $('gTrack'); const dots = $('gDots')
    track.innerHTML = p.imgs.map((src, i) => '<img src="' + KV.esc(src) + '" alt="' + KV.esc(p.title) + ', photo ' + (i + 1) + '" width="800" height="1000"' + (i ? ' loading="lazy"' : ' fetchpriority="high"') + '>').join('')
    if (p.imgs.length < 2) { dots.hidden = true; return }
    dots.innerHTML = p.imgs.map((_, i) => '<button type="button" aria-label="Photo ' + (i + 1) + '"' + (i ? '' : ' aria-current="true"') + '></button>').join('')
    const btns = Array.from(dots.children)
    btns.forEach((b, i) => b.addEventListener('click', () => track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' })))
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth)
      btns.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current') })
    }, { passive: true })
  }

  function sizes () {
    if (!p.sizes || !p.sizes.length) return
    $('sizeBox').hidden = false
    if (p.sizes.length === 1) { size = p.sizes[0]; $('sizeLabel').textContent = 'Size' }
    $('sizes').innerHTML = p.sizes.map((s) => '<button class="size" type="button" aria-pressed="' + (s === size) + '" data-size="' + KV.esc(s) + '">' + KV.esc(s) + '</button>').join('')
    $('sizes').addEventListener('click', (e) => {
      const b = e.target.closest('[data-size]'); if (!b) return
      size = b.getAttribute('data-size'); $('sizeErr').hidden = true
      $('sizes').querySelectorAll('.size').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    })
  }

  function addToBag (go) {
    if (p.sizes && p.sizes.length > 1 && !size) {
      $('sizeErr').hidden = false
      $('sizeBox').scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    KV.add(p.id, size, 1)
    window.kvTrack('AddToCart', { content_ids: [p.id], content_type: 'product', value: p.price, currency: 'INR' })
    if (go) location.href = '/bag.html'
    else KV.toast('Added to bag <a href="/bag.html">View bag</a>')
  }

  KV.products().then((all) => {
    p = all.find((x) => x.id === id)
    if (!p) return notFound()
    document.title = p.title + ' — ' + KV.rupees(p.price) + ' | Kanchvara'
    $('pTitle').textContent = p.title
    $('crumbCat').textContent = p.cat; $('crumbCat').href = '/?c=' + encodeURIComponent(p.cat) + '#shop'
    $('pRate').innerHTML = '<span class="star">★ ' + p.rating.toFixed(1) + '</span> · ' + p.ratings.toLocaleString('en-IN') + ' ratings · ' + KV.ordersLabel(p.orders) + ' bought'
    $('pPrice').textContent = KV.rupees(p.price); $('bbPrice').textContent = KV.rupees(p.price)
    if (p.mrp > p.price) { $('pMrp').textContent = KV.rupees(p.mrp); $('pSave').textContent = KV.off(p) + '% off' }
    $('pDesc').textContent = p.desc || p.title
    gallery(); sizes()
    $('addBtn').onclick = () => addToBag(false); $('buyBtn').onclick = () => addToBag(true)
    $('bbAdd').onclick = () => addToBag(false); $('bbBuy').onclick = () => addToBag(true)
    window.kvTrack('ViewContent', { content_ids: [p.id], content_type: 'product', content_name: p.title, content_category: p.cat, value: p.price, currency: 'INR' })

    const bar = $('buybar')
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        const show = !e.isIntersecting && e.boundingClientRect.top < 0
        bar.classList.toggle('show', show); bar.setAttribute('aria-hidden', String(!show))
        bar.querySelectorAll('button').forEach((b) => { b.tabIndex = show ? 0 : -1 })
      }).observe($('actions'))
    }

    const more = all.filter((x) => x.cat === p.cat && x.id !== p.id).concat(all.filter((x) => x.cat !== p.cat)).slice(0, 8)
    $('more').innerHTML = more.map((x) => KV.card(x)).join('')
  }).catch(notFound)
})()
