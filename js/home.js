// Home: hero image cycle, category chips, sort, grid.
(function () {
  'use strict'
  const grid = document.getElementById('grid')
  const chips = document.getElementById('chips')
  const sortSel = document.getElementById('sort')
  const countEl = document.getElementById('count')
  const toolbar = document.querySelector('.toolbar')
  const ORDER = ['Necklace Sets', 'Earrings', 'Bangles & Bracelets', 'Mangalsutra', 'Necklaces', 'Pendant Sets', 'Chains', 'Rings', 'Anklets', 'Hair Accessories', 'Combo Sets']
  let all = []
  let cat = new URLSearchParams(location.search).get('c') || 'All'

  function render () {
    let list = cat === 'All' ? all.slice() : all.filter((p) => p.cat === cat)
    const s = sortSel.value
    if (s === 'low') list.sort((a, b) => a.price - b.price)
    else if (s === 'high') list.sort((a, b) => b.price - a.price)
    else if (s === 'rated') list.sort((a, b) => b.rating - a.rating || b.ratings - a.ratings)
    countEl.textContent = list.length + (list.length === 1 ? ' piece' : ' pieces')
    grid.innerHTML = list.length ? list.map((p, i) => KV.card(p, i < 4)).join('') : '<p class="empty">Nothing here yet. Try another category.</p>'
  }

  function renderChips () {
    const cats = ['All'].concat(ORDER.filter((c) => all.some((p) => p.cat === c)))
    chips.innerHTML = cats.map((c) => '<button class="chip" type="button" aria-pressed="' + (c === cat) + '" data-cat="' + KV.esc(c) + '">' + KV.esc(c) + '</button>').join('')
    const circles = document.getElementById('cats')
    if (circles) {
      circles.innerHTML = cats.filter((c) => c !== 'All').map((c) => {
        const p = all.find((x) => x.cat === c)
        return '<button class="cat" type="button" data-cat="' + KV.esc(c) + '"><span class="cat-img"><img src="' + KV.esc(p.imgs[0]) + '" alt="" width="72" height="72" loading="lazy"></span><span class="cat-name">' + KV.esc(c.replace(' & ', ' & ')) + '</span></button>'
      }).join('')
    }
  }
  function pick (c) {
    cat = c
    chips.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x.getAttribute('data-cat') === c)))
    const u = new URL(location.href); if (c === 'All') u.searchParams.delete('c'); else u.searchParams.set('c', c)
    history.replaceState(null, '', u)
    render()
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.cat[data-cat]'); if (!b) return
    pick(b.getAttribute('data-cat'))
    document.getElementById('shop').scrollIntoView({ behavior: 'smooth', block: 'start' })
  })

  chips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return
    cat = b.getAttribute('data-cat')
    chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)))
    const u = new URL(location.href); if (cat === 'All') u.searchParams.delete('c'); else u.searchParams.set('c', cat)
    history.replaceState(null, '', u)
    render()
    const top = document.getElementById('shop').getBoundingClientRect().top + scrollY - 100
    if (scrollY > top) scrollTo({ top: top, behavior: 'smooth' })
  })
  sortSel.addEventListener('change', render)

  if (toolbar && 'IntersectionObserver' in window) {
    const s = document.createElement('div'); toolbar.before(s)
    new IntersectionObserver(([e]) => toolbar.classList.toggle('stuck', !e.isIntersecting), { rootMargin: '-90px 0px 0px 0px' }).observe(s)
  }

  // Hero: cycle the best sellers inside the arch
  function heroCycle () {
    const img = document.getElementById('heroImg'); const tag = document.getElementById('heroPrice')
    const picks = all.filter((p) => p.cat === 'Necklace Sets').slice(0, 5)
    if (!img || !picks.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let i = 0
    setInterval(() => {
      if (document.hidden) return
      i = (i + 1) % picks.length
      const p = picks[i]; const pre = new Image(); pre.src = p.imgs[0]
      pre.onload = () => {
        img.style.opacity = 0
        setTimeout(() => { img.src = p.imgs[0]; img.alt = p.title; tag.textContent = KV.rupees(p.price); document.getElementById('heroLink').href = '/p.html?id=' + encodeURIComponent(p.id); img.style.opacity = 1 }, 350)
      }
    }, 3800)
  }

  KV.products().then((list) => {
    all = list
    if (cat !== 'All' && !all.some((p) => p.cat === cat)) cat = 'All'
    renderChips(); render(); heroCycle()
  }).catch(() => {
    grid.innerHTML = '<p class="empty">Could not load the collection. Please check your internet and <a href="/">try again</a>.</p>'
  })
})()
