// Gym Plan site: search, favorites, recently viewed, body map, 1RM calculator.
// Everything is stored only in this browser (localStorage); no accounts, no counters.
(() => {
  'use strict';
  const root = document.documentElement.getAttribute('data-root') || '';
  // Two sites: the page's language picks the texts, data.json and the links.
  const en = document.documentElement.lang === 'en';
  const base = root + (en ? '/en' : '/ru');
  const T = en ? {
    save: 'Save', saved: 'Saved', added: 'Saved', open: 'Open', removed: 'Removed from saved', unfav: 'Remove from saved: ',
    fav: '/saved/', calc: '/1rm-calculator/', calcName: '1RM calculator', cat: '/exercises/',
    recent: 'Recently viewed', groups: 'Muscle groups', tools: 'Tools',
    none: (q) => 'Nothing found for “' + q + '”', noneHint: 'Try something shorter: “press”, “squat”, “row”. Or choose a muscle group:',
    fail: 'Could not load the list', failHint: (u) => 'Check your connection. All exercises are <a href="' + u + '">in the catalog</a>.',
    all: (n) => 'Show all ' + n, arts: 'Articles', min: (n) => n + ' min read', rest: (n) => 'Show ' + n + ' more',
    search: 'Search', find: 'Exercise or article', close: 'Close search', also: 'Also works in:', more: (k) => k + ' more',
    kg: ' kg', w0: 'Enter a weight', w500: 'No more than 500 kg', r0: 'Enter the reps', r12: 'The formula does not work above 12 reps: too inaccurate',
    copied: 'Link copied', nocopy: 'Could not copy: ',
  } : {
    save: 'В избранное', saved: 'В избранном', added: 'Добавлено в избранное', open: 'Открыть', removed: 'Убрано из избранного', unfav: 'Убрать из избранного: ',
    fav: '/izbrannoe/', calc: '/kalkulyator-1pm/', calcName: 'Калькулятор 1ПМ', cat: '/uprazhneniya/',
    recent: 'Недавно смотрели', groups: 'Группы мышц', tools: 'Инструменты',
    none: (q) => 'Ничего не нашли по «' + q + '»', noneHint: 'Попробуйте короче: «жим», «присед», «тяга». Или выберите группу мышц:',
    fail: 'Не удалось загрузить список', failHint: (u) => 'Проверьте интернет. Все упражнения — <a href="' + u + '">в каталоге</a>.',
    all: (n) => 'Показать все ' + n, arts: 'Статьи', min: (n) => n + ' мин чтения', rest: (n) => 'Показать ещё ' + n,
    search: 'Поиск', find: 'Упражнение или статья', close: 'Закрыть поиск', also: 'Также работает:', more: (k) => 'Ещё ' + k,
    kg: ' кг', w0: 'Введите вес', w500: 'Не больше 500 кг', r0: 'Введите повторения', r12: 'Больше 12 повторений формула не считает: слишком неточно',
    copied: 'Ссылка скопирована', nocopy: 'Не удалось скопировать: ',
  };
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const plural = (n, a, b, c) => {
    const m = n % 10, h = n % 100;
    return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c;
  };
  const words = (n) => n + ' ' + (en ? (n === 1 ? 'exercise' : 'exercises') : plural(n, 'упражнение', 'упражнения', 'упражнений'));

  // ---------------------------------------------------------------- storage
  const canStore = (() => {
    try { localStorage.setItem('gp.t', '1'); localStorage.removeItem('gp.t'); return true; } catch (_) { return false; }
  })();
  const get = (k) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* full or blocked */ } };
  const FAV = 'gp.fav', REC = 'gp.recent';

  let dataP = null;
  const data = () => dataP || (dataP = fetch(base + '/data.json')
    .then((r) => r.json())
    .then((d) => { d.by = {}; d.ex.forEach((x) => { d.by[x.i] = x; }); return d; })
    .catch((err) => { dataP = null; throw err; }));
  const card = (x) => '<a class="alt ex" href="' + x.u + '"><img src="' + x.m + '" width="240" height="240" loading="lazy" alt="' +
    esc(x.n) + '"><div>' + esc(x.n) + '<small>' + esc(x.k) + '</small></div></a>';

  // ---------------------------------------------------------------- favorites
  const favs = () => get(FAV);
  const badge = () => {
    const n = favs().length;
    $$('[data-favn]').forEach((b) => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; });
  };
  let toastTimer;
  const toast = (html) => {
    let el = $('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.innerHTML = html;
    el.classList.add('in');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('in'), 2800);
  };
  const toggleFav = (id) => {
    const f = favs(), on = f.indexOf(id) >= 0;
    put(FAV, on ? f.filter((x) => x !== id) : [id].concat(f));
    badge();
    return !on;
  };
  if (!canStore) $$('[data-fav], [data-favlink]').forEach((el) => { el.hidden = true; });
  $$('[data-fav]').forEach((b) => {
    const id = b.getAttribute('data-fav');
    const paint = () => {
      const on = favs().indexOf(id) >= 0;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('span', b).textContent = on ? T.saved : T.save;
    };
    paint();
    b.addEventListener('click', () => {
      const on = toggleFav(id);
      paint();
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      toast(on ? T.added + ' <a href="' + base + T.fav + '">' + T.open + '</a>' : T.removed);
    });
  });
  badge();
  addEventListener('storage', (ev) => { if (ev.key === FAV) badge(); });

  // ---------------------------------------------------------------- recently viewed
  const exId = document.body.getAttribute('data-ex');
  if (exId && canStore) put(REC, [exId].concat(get(REC).filter((x) => x !== exId)).slice(0, 12));

  const recent = $('[data-recent]');
  if (recent && get(REC).length) {
    data().then((d) => {
      const xs = get(REC).map((i) => d.by[i]).filter(Boolean).slice(0, 8);
      if (!xs.length) return;
      $('.rlist', recent).innerHTML = xs.map(card).join('');
      recent.hidden = false;
    }).catch(() => {});
  }

  // ---------------------------------------------------------------- favorites page
  const favPage = $('[data-favpage]');
  if (favPage) {
    data().then((d) => {
      const render = () => {
        const xs = favs().map((i) => d.by[i]).filter(Boolean);
        $('[data-favlist]').innerHTML = xs.map((x) => '<div class="fcard">' + card(x) +
          '<button type="button" class="unfav" data-unfav="' + x.i + '" aria-label="' + T.unfav + esc(x.n) +
          '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2-4.6-4.4 6.3-.9Z"/></svg></button></div>').join('');
        $('[data-favempty]').hidden = xs.length > 0;
        $('[data-favcount]').textContent = xs.length ? ' · ' + xs.length : '';
        const rs = get(REC).map((i) => d.by[i]).filter(Boolean);
        $('[data-reclist]').innerHTML = rs.map(card).join('');
        $('[data-recbox]').hidden = !rs.length;
      };
      render();
      favPage.addEventListener('click', (ev) => {
        const u = ev.target.closest('[data-unfav]');
        if (u) { toggleFav(u.getAttribute('data-unfav')); render(); toast(T.removed); }
        if (ev.target.closest('[data-recclear]')) { put(REC, []); render(); }
      });
    }).catch(() => {});
  }

  // ---------------------------------------------------------------- search
  const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-z0-9а-я]+/g, ' ').trim();
  const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
  const RU = 'йцукенгшщзхъфывапролджэячсмитьбюё';
  const swap = (s) => s.toLowerCase().replace(/./g, (c) => { const i = EN.indexOf(c); return i < 0 ? c : RU[i]; });
  let index = null;
  const prep = (d) => index || (index = d.ex.map((x) => ({
    x,
    f: [[x.n, 10], [x.a.join(' '), 8], [x.e, 7], [x.g, 4], [x.q.join(' '), 3]]
      // Neighbouring words also joined: «pullup» finds «Pull-ups».
      .map(([s, w]) => { const n = norm(s), t = n.split(' '); return [n, w, t.concat(t.slice(1).map((y, i) => t[i] + y))]; }),
    // Muscles one by one: the first is the main target and weighs more.
    m: x.k.split(',').map(norm).filter(Boolean).map((s, i) => [s.split(' '), i ? 3 : 6]),
  })));
  // Edit distance of at most one (one typo; two swapped letters count as one: «sqaut»).
  const near = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++;
      else if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; } else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  };
  // One typo in the word, in the part typed so far («пресед»), or in its stem («присидания» → «присед»).
  const typo = (w, t) => near(w, t) || [-1, 0, 1].some((k) =>
    near(w, t.slice(0, w.length + k)) || (t.length >= 5 && w.length > t.length && near(w.slice(0, t.length + k), t)));
  const score = (it, ws, fuzzy) => {
    const hit = (w, t) => t.startsWith(w) || (fuzzy && w.length >= 4 && typo(w, t));
    let total = 0;
    for (const w of ws) {
      let best = 0;
      for (const [s, wt, toks] of it.f) {
        if (!s) continue;
        let v = 0;
        if (toks.some((t) => t.startsWith(w))) v = wt + (s.startsWith(w) ? 3 : 0);
        else if (w.length > 2 && s.indexOf(w) >= 0) v = wt / 2;
        else if (fuzzy && w.length >= 4 && toks.some((t) => typo(w, t))) v = wt / 3;
        if (v > best) best = v;
      }
      // «бицепс» is not «бицепс бедра»: a muscle counts fully only when the query covers all its words.
      for (const [toks, wt] of it.m) {
        if (!toks.some((t) => hit(w, t))) continue;
        const v = (toks.every((t) => ws.some((q) => hit(q, t))) ? wt : wt / 4) / (fuzzy ? 2 : 1);
        if (v > best) best = v;
      }
      if (!best) return 0;
      total += best;
    }
    return total;
  };
  const run = (d, q, fuzzy) => {
    const ws = norm(q).split(' ').filter(Boolean);
    if (!ws.length) return [];
    return prep(d).map((it) => [score(it, ws, fuzzy), it.x]).filter((r) => r[0] > 0)
      .sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).map((r) => r[1]);
  };
  // Articles: every word of the query must be in the title, the key words or the headings.
  // Endings differ («белок», «белка»), so long words are compared without the last two letters.
  const STOP = en ? ['how', 'to', 'the', 'a', 'in', 'of', 'do', 'is', 'and', 'for', 'i', 'my', 'much', 'many']
    : ['как', 'в', 'на', 'и', 'до', 'за', 'по', 'с', 'для', 'что', 'ли', 'мне', 'после', 'сколько', 'нужно'];
  const same = (w, t) => t.startsWith(w) || (w.length > 5 && t.startsWith(w.slice(0, -2)));
  const findArts = (d, q) => {
    const go = (str) => {
      const all = norm(str).split(' ').filter(Boolean), ws = all.filter((w) => STOP.indexOf(w) < 0);
      if (!ws.length || ws.join('').length < 3) return [];
      return (d.arts || []).map((a, i) => {
        const f = [[a.n, 6], [a.k, 5], [a.h, 2]].map(([v, k]) => [norm(v).split(' '), k]);
        let sum = 0;
        for (const w of ws) {
          const v = Math.max(...f.map(([ts, k]) => (ts.some((t) => same(w, t)) ? k : 0)));
          if (!v) return [0, i, a];
          sum += v;
        }
        return [sum, i, a];
      }).filter((r) => r[0] > 0).sort((x, y) => y[0] - x[0] || x[1] - y[1]).map((r) => r[2]);
    };
    const r = go(q);
    return r.length || !/[a-z]/i.test(q) ? r : go(swap(q));
  };
  // strict: no guessing of typos (when an article already answers the query: «белок» is not «в блоке»).
  const find = (d, q, strict) => {
    const latin = /[a-z]/i.test(q);
    let r = run(d, q, false);
    if (latin) { const r2 = run(d, swap(q), false); if (r2.length > r.length) r = r2; }
    if (strict) return r;
    if (!r.length) r = run(d, q, true);
    if (!r.length && latin) r = run(d, swap(q), true);
    return r;
  };
  const mark = (name, q) => {
    let out = esc(name);
    norm(q).split(' ').filter((w) => w.length > 1).forEach((w) => {
      const re = new RegExp('(^|[^0-9a-zа-яё])(' + w.replace(/е/g, '[её]') + ')', 'i');
      out = out.replace(re, '$1<mark>$2</mark>');
    });
    return out;
  };
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 6 12l4.8 4.8-1.5 1.5-4.8-4.8A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z"/></svg>';
  let ov = null, inp, list, items = [], act = -1, opened = false, pushed = false;
  const row = (x, q) => '<a class="sr" href="' + x.u + '"><img src="' + x.m + '" width="56" height="56" alt=""><span><b>' +
    (q ? mark(x.n, q) : esc(x.n)) + '</b><small>' + esc(x.g) + (x.q.length ? ' · ' + esc(x.q.join(', ')) : '') + '</small></span></a>';
  const artRow = (a, q) => '<a class="sr" href="' + a.u + '"><img class="wide" src="' + a.m + '" width="76" height="56" loading="lazy" alt=""><span><b>' +
    (q ? mark(a.n, q) : esc(a.n)) + '</b><small>' + T.min(a.t) + '</small></span></a>';
  const artList = (as, q) => (as.length ? '<p class="sh">' + T.arts + '</p>' + as.map((a) => artRow(a, q)).join('') : '');
  const groupTags = (d) => '<div class="tags">' + d.groups.map((g) => '<a href="' + g.u + '">' + esc(g.n) + '</a>').join('') + '</div>';
  const paintAct = () => {
    items.forEach((a, i) => a.classList.toggle('on', i === act));
    if (items[act]) items[act].scrollIntoView({ block: 'nearest' });
  };
  const CALC_Q = en ? /^(1 ?rm|calc|one rep|max)/ : /^(1 ?пм|1 ?rm|кальк|максим|разов)/;
  const visible = () => $$('.sr', list).filter((a) => !a.closest('[hidden]'));
  const render = () => data().then((d) => {
    const q = inp.value.trim();
    if (!q) {
      const rec = get(REC).map((i) => d.by[i]).filter(Boolean).slice(0, 6);
      list.innerHTML = (rec.length ? '<p class="sh">' + T.recent + '</p>' + rec.map((x) => row(x)).join('') : '') +
        '<p class="sh">' + T.groups + '</p>' + groupTags(d) +
        '<p class="sh">' + T.tools + '</p><div class="tags"><a href="' + base + T.calc + '">' + T.calcName + '</a></div>' +
        artList((d.arts || []).slice(0, 3));
      items = $$('.sr', list); act = -1; return;
    }
    const as = findArts(d, q), r = find(d, q, as.length > 0);
    // Articles stay in sight: they go after the first exercises, not after all of them.
    // The calculator is a page too: «1пм», «калькулятор».
    const calc = CALC_Q.test(norm(q));
    const cut = as.length && r.length > 7 ? 5 : 30, rest = r.slice(cut, 30);
    list.innerHTML = r.length || as.length || calc
      ? (calc ? '<p class="sh">' + T.tools + '</p><div class="tags"><a href="' + base + T.calc + '">' + T.calcName + '</a></div>' : '') +
        (r.length ? '<p class="sh">' + words(r.length) + '</p>' + r.slice(0, cut).map((x) => row(x, q)).join('') : '') +
        (rest.length ? '<div class="more-ex" hidden>' + rest.map((x) => row(x, q)).join('') + '</div><button type="button" class="srest">' + T.rest(rest.length) + '</button>' : '') +
        artList(as.slice(0, 5), q)
      : '<div class="snone"><b>' + T.none(esc(q)) + '</b><p>' + T.noneHint + '</p>' + groupTags(d) + '</div>' + artList((d.arts || []).slice(0, 3));
    items = visible(); act = r.length || as.length ? 0 : -1; paintAct();
  }).catch(() => {
    list.innerHTML = '<div class="snone"><b>' + T.fail + '</b><p>' + T.failHint(base + T.cat) + '</p></div>';
  });
  const close = (fromHistory) => {
    if (!opened) return;
    opened = false;
    ov.classList.remove('in');
    document.documentElement.classList.remove('lock');
    if (pushed && fromHistory !== true) { pushed = false; history.back(); }
    pushed = false;
  };
  const build = () => {
    ov = document.createElement('div');
    ov.className = 'srch';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', T.search);
    ov.innerHTML = '<div class="spanel"><div class="sbar">' + ICON + '<input type="search" placeholder="' + T.find + '" autocomplete="off" ' +
      'spellcheck="false" enterkeyhint="go" aria-label="' + T.find + '"><button type="button" class="sx" aria-label="' + T.close + '">✕</button></div>' +
      '<div class="sres"></div></div>';
    document.body.appendChild(ov);
    inp = $('input', ov);
    list = $('.sres', ov);
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); act = Math.min(act + 1, items.length - 1); paintAct(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); act = Math.max(act - 1, 0); paintAct(); }
      else if (ev.key === 'Enter' && items[act]) { ev.preventDefault(); location.href = items[act].href; }
      else if (ev.key === 'Escape') close();
    });
    list.addEventListener('click', (ev) => {
      const b = ev.target.closest('.srest');
      if (!b) return;
      b.previousElementSibling.hidden = false;
      b.remove();
      items = visible();
      if (items[5]) { act = 5; paintAct(); }
    });
    list.addEventListener('mousemove', (ev) => {
      const a = ev.target.closest('.sr');
      if (a && items.indexOf(a) !== act) { act = items.indexOf(a); items.forEach((x, i) => x.classList.toggle('on', i === act)); }
    });
    $('.sx', ov).addEventListener('click', close);
    ov.addEventListener('click', (ev) => { if (ev.target === ov) close(); });
    addEventListener('popstate', () => close(true));
  };
  const open = () => {
    if (!ov) build();
    if (opened) return;
    opened = true;
    ov.classList.add('in');
    document.documentElement.classList.add('lock');
    inp.value = '';
    inp.focus({ preventScroll: true });
    render();
    try { history.pushState({ gpSearch: 1 }, ''); pushed = true; } catch (_) { pushed = false; }
  };
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest && ev.target.closest('[data-search]');
    if (t) { ev.preventDefault(); open(); }
  });
  document.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest && ev.target.closest('[data-search]')) data().catch(() => {});
  }, { passive: true });
  document.addEventListener('keydown', (ev) => {
    if (opened || ev.defaultPrevented) return;
    const tag = (ev.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || ev.target.isContentEditable;
    if ((ev.key === '/' && !typing) || ((ev.ctrlKey || ev.metaKey) && (ev.key === 'k' || ev.key === 'K'))) {
      ev.preventDefault();
      open();
    }
  });

  // ---------------------------------------------------------------- body map
  const map = $('[data-bodymap]');
  const ALSO = 8; // same as ALSO_MAX in build.py
  if (map) {
    const panel = (z, d) => {
      const prim = z.p.map((i) => d.by[i]).filter(Boolean), sec = z.s.map((i) => d.by[i]).filter(Boolean);
      return '<div class="zhead"><div><b>' + esc(z.n) + '</b><small>' + words(prim.length) + '</small></div><a class="more" href="' + z.u +
        '">' + esc(z.gn) + ' →</a></div><div class="fold cut"><div class="alts list">' + prim.map(card).join('') + '</div>' +
        (prim.length > 4 ? '<button type="button" class="xmore' + (prim.length <= 6 ? ' few' : '') + '" data-more>' + T.all(prim.length) + '</button>' : '') + '</div>' +
        (sec.length ? '<p class="also">' + T.also + '</p><div class="tags' + (sec.length > ALSO ? ' cut' : '') + '">' +
          sec.map((x) => '<a href="' + x.u + '">' + esc(x.n) + '</a>').join('') +
          (sec.length > ALSO ? '<button type="button" class="tmore" data-tmore>' + T.more(sec.length - ALSO) + '</button>' : '') + '</div>' : '');
    };
    const select = (key, fromFigure) => data().then((d) => {
      const z = d.zones.find((q) => q.z === key);
      if (!z) return;
      $$('a[data-z]', map).forEach((a) => a.classList.toggle('on', a.getAttribute('data-z') === key));
      $$('[data-zc]', map).forEach((b) => {
        const on = b.getAttribute('data-zc') === key;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        // Bring the chip into view sideways only: the page itself does not jump.
        if (on && fromFigure) {
          const row = b.parentNode;
          row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
        }
      });
      const p = $('[data-zpanel]', map);
      p.innerHTML = panel(z, d);
      p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap');
      try { history.replaceState(history.state, '', '#' + key); } catch (_) { /* file:// */ }
      if (fromFigure && p.getBoundingClientRect().top > innerHeight - 120) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(() => {});
    map.addEventListener('click', (ev) => {
      const more = ev.target.closest('[data-tmore]');
      if (more) { more.parentNode.classList.remove('cut'); more.remove(); return; }
      const a = ev.target.closest('a[data-z]');
      const b = ev.target.closest('[data-zc]');
      if (a) { ev.preventDefault(); select(a.getAttribute('data-z'), true); }
      else if (b) select(b.getAttribute('data-zc'), false);
    });
    const h = decodeURIComponent(location.hash.slice(1));
    if (h && $$('[data-zc]', map).some((b) => b.getAttribute('data-zc') === h)) select(h, false);
  }

  // ---------------------------------------------------------------- 1RM calculator
  const calc = $('[data-calc]');
  if (calc) {
    const w = $('#cw', calc), r = $('#cr', calc), out = $('[data-rm]', calc), note = $('[data-cnote]', calc);
    const reps = $('[data-reps]'), pct = $('[data-pct]');
    const plate = (v) => Math.floor(v / 2.5 + 0.5) * 2.5;
    const fmt = (v) => { const s = String(Math.round(v * 10) / 10); return en ? s : s.replace('.', ','); };
    const kg = (v) => fmt(v) + T.kg;
    let shown = parseFloat(out.textContent.replace(',', '.')) || 0, raf = 0;
    const animate = (to) => {
      const from = shown, t0 = performance.now();
      shown = to;
      cancelAnimationFrame(raf);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { out.textContent = fmt(to); return; }
      const f = (t) => {
        const k = Math.min(1, (t - t0) / 450);
        out.textContent = k < 1 ? String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))) : fmt(to);
        if (k < 1) raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    };
    const num = (el) => parseFloat(String(el.value).replace(',', '.'));
    const compute = (save) => {
      const v = num(w), n = Math.round(num(r));
      let msg = '';
      if (!(v > 0)) msg = T.w0;
      else if (v > 500) msg = T.w500;
      else if (!(n >= 1)) msg = T.r0;
      else if (n > 12) msg = T.r12;
      note.textContent = msg;
      calc.classList.toggle('bad', !!msg);
      if (msg) return;
      const rm = n === 1 ? v : v * (1 + n / 30);
      animate(plate(rm));
      let a = '';
      for (let i = 1; i <= 12; i++) a += '<tr><td>' + i + '</td><td>' + kg(plate(i === 1 ? rm : rm / (1 + i / 30))) + '</td></tr>';
      reps.innerHTML = a;
      let b = '';
      for (let p = 100; p >= 50; p -= 5) b += '<tr><td>' + p + '%</td><td>' + kg(plate(rm * p / 100)) + '</td></tr>';
      pct.innerHTML = b;
      if (save) { try { localStorage.setItem('gp.calc', JSON.stringify([v, n])); } catch (_) { /* blocked */ } }
    };
    try {
      const s = JSON.parse(localStorage.getItem('gp.calc'));
      if (Array.isArray(s) && s[0] > 0 && s[1] >= 1) { w.value = s[0]; r.value = s[1]; }
    } catch (_) { /* nothing saved */ }
    [w, r].forEach((el) => el.addEventListener('input', () => compute(true)));
    $$('[data-st]', calc).forEach((b) => b.addEventListener('click', () => {
      const [id, step] = b.getAttribute('data-st').split(':');
      const el = $('#' + id, calc), lo = +el.min, hi = +el.max;
      const v = (num(el) || 0) + parseFloat(step);
      el.value = Math.max(lo, Math.min(hi, Math.round(v * 2) / 2));
      compute(true);
    }));
    compute(false);
  }

  // ---------------------------------------------------------------- articles: reading bar, contents, share
  const art = $('.atext');
  if (art) {
    const bar = $('.rbar'), toc = $$('.stoc a');
    const heads = toc.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    let ticking = false;
    const upd = () => {
      ticking = false;
      const r = art.getBoundingClientRect();
      if (bar) bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight * 0.5))) + ')';
      let cur = null;
      heads.forEach((h) => { if (h.getBoundingClientRect().top < innerHeight * 0.3) cur = h; });
      toc.forEach((a) => {
        if (cur && a.getAttribute('href') === '#' + cur.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd, { passive: true });
    upd();
  }
  // ---------------------------------------------------------------- exercise page: the jump button of the section in view
  const jump = $$('.xnav a');
  if (jump.length) {
    const secs = jump.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    let wait = false;
    const upd = () => {
      wait = false;
      let cur = -1;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < Math.max(120, innerHeight * 0.3)) cur = i; });
      const last = secs[secs.length - 1];
      if (last && last.getBoundingClientRect().bottom < 60) cur = -1;  // past the last section
      jump.forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd, { passive: true });
    upd();
    // The jump is smooth unless the reader asked for less motion; the address keeps the section.
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest && ev.target.closest('.xnav a, .xstats a');
      const s = a && document.getElementById(a.getAttribute('href').slice(1));
      if (!s) return;
      ev.preventDefault();
      s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      try { history.replaceState(history.state, '', a.getAttribute('href')); } catch (_) { /* file page */ }
      s.setAttribute('tabindex', '-1');
      s.focus({ preventScroll: true });
    });
  }
  const copyText = (s) => {
    const t = document.createElement('textarea');
    t.value = s;
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    t.remove();
    return ok;
  };
  document.addEventListener('click', (ev) => {
    if (!(ev.target.closest && ev.target.closest('[data-copy]'))) return;
    const url = location.href.split('#')[0];
    const done = () => toast(T.copied);
    const fail = () => toast(copyText(url) ? T.copied : T.nocopy + esc(url));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fail);
    else fail();
  });
})();
