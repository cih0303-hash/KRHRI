/* 한국지역사연구소 — 데이터(data.js)를 읽어 사업·자료 화면을 그립니다. */
(function () {
  'use strict';

  var D = window.HKRH || {};
  var PROJECTS = D.projects || [];
  var PUBS = D.publications || [];
  var DIRS = D.directions || { 1: '조사·연구', 2: '기반·네트워크', 3: '대중화' };
  var ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ'];
  var SITE = '한국지역사연구소';

  /* ---------- 도우미 ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null && text !== '') n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) {
      if (arguments[i]) parent.appendChild(arguments[i]);
    }
    return parent;
  }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function query(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    if (!m) return '';
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return ''; }
  }
  function ext(path) {
    var m = /\.([A-Za-z0-9]+)(?:[?#].*)?$/.exec(path || '');
    return m ? m[1].toUpperCase() : '';
  }
  /* 상대 경로(올린 파일)와 http(s) 주소만 허용. javascript: 등은 차단 */
  function safeHref(u) {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(u)) return '';
    return encodeURI(u);
  }
  function projectLink(id) { return 'project.html?id=' + encodeURIComponent(id); }
  function notice(msg) { return el('p', 'notice', msg); }
  function paras(text) {
    var box = el('div', 'prose');
    String(text || '').split(/\n\s*\n/).forEach(function (t) {
      if (t.trim()) box.appendChild(el('p', null, t.trim()));
    });
    return box;
  }
  function chips(container, items, onPick) {
    if (!container) return;
    container.innerHTML = '';
    items.forEach(function (it, i) {
      var b = el('button', 'chip' + (i === 0 ? ' on' : ''), it.label);
      b.type = 'button';
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(container.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on');
        onPick(it.value);
      });
      container.appendChild(b);
    });
  }

  /* ---------- 사업 카드 ---------- */
  function projectCard(p) {
    var a = el('a', 'card proj');
    a.href = projectLink(p.id);
    var meta = [];
    if (DIRS[p.direction]) meta.push(DIRS[p.direction]);
    if (p.period) meta.push(p.period);
    add(a,
      el('span', 'idx', meta.join(' · ')),
      el('h3', null, p.title),
      el('p', null, p.summary || ''),
      el('p', 'more', '자세히 보기 →'));
    return a;
  }

  function initHome() {
    var box = document.getElementById('home-projects');
    if (!box) return;
    if (!PROJECTS.length) { box.appendChild(notice('등록된 사업이 없습니다.')); return; }
    PROJECTS.slice(0, 3).forEach(function (p) { box.appendChild(projectCard(p)); });
  }

  function initProjects() {
    var box = document.getElementById('project-list');
    if (!box) return;
    var cur = 0;
    function draw() {
      box.innerHTML = '';
      var items = PROJECTS.filter(function (p) { return !cur || p.direction === cur; });
      if (!items.length) { box.appendChild(notice('해당하는 사업이 없습니다.')); return; }
      items.forEach(function (p) { box.appendChild(projectCard(p)); });
    }
    var list = [{ value: 0, label: '전체' }];
    [1, 2, 3].forEach(function (n) { if (DIRS[n]) list.push({ value: n, label: DIRS[n] }); });
    chips(document.getElementById('project-filter'), list, function (v) { cur = v; draw(); });
    draw();
  }

  /* ---------- 자료 목록 ---------- */
  function pubItem(p, showProject) {
    var li = el('li', 'pub');
    var main = el('div', 'pub-main');
    add(main, el('strong', null, p.title));
    var meta = [];
    if (p.type) meta.push(p.type);
    if (p.year) meta.push(String(p.year));
    if (p.note) meta.push(p.note);
    if (meta.length) add(main, el('span', 'pub-meta', meta.join(' · ')));
    if (showProject && p.project) {
      var pr = byId(PROJECTS, p.project);
      if (pr) {
        var pa = el('a', 'pub-proj', '관련 사업: ' + pr.title);
        pa.href = projectLink(pr.id);
        main.appendChild(pa);
      }
    }
    li.appendChild(main);

    var act = el('div', 'pub-act');
    var href = safeHref(p.file || p.url);
    if (href) {
      var a = el('a', 'btn sm', p.file ? '열람·내려받기' : '바로가기');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      act.appendChild(a);
      if (p.file && ext(p.file)) act.appendChild(el('span', 'badge', ext(p.file)));
    } else {
      act.appendChild(el('span', 'badge off', '준비 중'));
    }
    li.appendChild(act);
    return li;
  }

  function fillPubs(box, items, showProject, emptyMsg) {
    box.innerHTML = '';
    if (!items.length) { box.appendChild(notice(emptyMsg)); return; }
    add(box, el('p', 'count', '총 ' + items.length + '건'));
    var ul = el('ul', 'pub-list');
    items.forEach(function (p) { ul.appendChild(pubItem(p, showProject)); });
    box.appendChild(ul);
  }

  function initArchive() {
    var dbBox = document.getElementById('db-list');
    var box = document.getElementById('pub-list');
    if (!dbBox && !box) return;

    var sorted = PUBS.slice().sort(function (a, b) { return (b.year || 0) - (a.year || 0); });
    var isDB = function (p) { return p.type === '데이터베이스'; };

    if (dbBox) {
      fillPubs(dbBox, sorted.filter(isDB), true, '공개된 데이터베이스가 아직 없습니다. (준비 중)');
    }
    if (box) {
      var rest = sorted.filter(function (p) { return !isDB(p); });
      var type = '', kw = '';
      var draw = function () {
        var items = rest.filter(function (p) {
          if (type && p.type !== type) return false;
          if (kw && (p.title + ' ' + (p.note || '')).toLowerCase().indexOf(kw) < 0) return false;
          return true;
        });
        fillPubs(box, items, true, '조건에 맞는 자료가 없습니다.');
      };
      var types = [];
      rest.forEach(function (p) { if (p.type && types.indexOf(p.type) < 0) types.push(p.type); });
      var list = [{ value: '', label: '전체' }];
      types.forEach(function (t) { list.push({ value: t, label: t }); });
      chips(document.getElementById('pub-filter'), list, function (v) { type = v; draw(); });
      var search = document.getElementById('pub-search');
      if (search) {
        search.addEventListener('input', function () { kw = search.value.trim().toLowerCase(); draw(); });
      }
      draw();
    }
  }

  /* ---------- 사업 상세 ---------- */
  function titleBlock(h, sub) {
    var t = el('div', 'page-title');
    var w = el('div', 'wrap');
    add(w, el('h1', null, h), sub ? el('p', null, sub) : null);
    t.appendChild(w);
    return t;
  }
  function section(num, title, small, body) {
    var s = el('section', 'block');
    var w = el('div', 'wrap');
    var head = el('div', 'sec-head');
    var h2 = el('h2', null, title);
    if (small) h2.appendChild(el('small', null, small));
    add(head, el('span', 'num', num), h2);
    add(w, head, body);
    s.appendChild(w);
    return s;
  }
  function backButton() {
    var s = el('section', 'block');
    var w = el('div', 'wrap');
    var a = el('a', 'btn ghost', '← 추진사업 목록');
    a.href = 'projects.html#projects';
    add(w, a);
    s.appendChild(w);
    return s;
  }

  function initProjectPage() {
    var root = document.getElementById('project-root');
    if (!root) return;
    root.innerHTML = '';
    var p = byId(PROJECTS, query('id'));

    if (!p) {
      document.title = '사업을 찾을 수 없습니다 | ' + SITE;
      add(root, titleBlock('사업을 찾을 수 없습니다', '주소가 잘못되었거나 삭제된 사업입니다.'), backButton());
      return;
    }
    document.title = p.title + ' | ' + SITE;
    root.appendChild(titleBlock(p.title, p.summary));

    /* 기본 정보 */
    var info = el('dl', 'contact');
    var row = function (k, v) {
      if (!v) return;
      add(info, el('dt', null, k), el('dd', null, v));
    };
    row('추진방향', DIRS[p.direction] ? p.direction + '. ' + DIRS[p.direction] : '');
    row('사업 기간', p.period);
    row('협력·발주 기관', p.partner);
    row('진행 상태', p.status);
    if (info.children.length) {
      var s0 = el('section', 'block');
      s0.appendChild(add(el('div', 'wrap'), info));
      root.appendChild(s0);
    }

    var n = 0;
    var next = function () { return ROMAN[n++] || String(n); };

    if (p.overview) root.appendChild(section(next(), '사업 개요', 'Overview', paras(p.overview)));

    if (p.process && p.process.length) {
      var ol = el('ol', 'timeline');
      p.process.forEach(function (st, i) {
        var li = el('li');
        var h = el('h3', null, st.title || ('단계 ' + (i + 1)));
        if (st.date) h.appendChild(el('span', 'when', st.date));
        add(li, h, st.text ? el('p', null, st.text) : null);
        ol.appendChild(li);
      });
      root.appendChild(section(next(), '추진 과정', 'Process', ol));
    }

    if (p.outcomes && p.outcomes.length) {
      var ul = el('ul', 'rule-list');
      p.outcomes.forEach(function (t) { ul.appendChild(el('li', null, t)); });
      root.appendChild(section(next(), '성과', 'Outcomes', ul));
    }

    var imgs = (p.images || []).filter(function (im) { return im && safeHref(im.src); });
    if (imgs.length) {
      var g = el('div', 'gallery');
      imgs.forEach(function (im) {
        var f = el('figure');
        var img = el('img');
        img.src = safeHref(im.src);
        img.alt = im.caption || p.title;
        img.loading = 'lazy';
        add(f, img, im.caption ? el('figcaption', null, im.caption) : null);
        g.appendChild(f);
      });
      root.appendChild(section(next(), '사진', 'Gallery', g));
    }

    var related = PUBS.filter(function (x) { return x.project === p.id; });
    if (related.length) {
      var holder = el('div');
      fillPubs(holder, related, false, '');
      root.appendChild(section(next(), '관련 자료', 'Materials', holder));
    }

    root.appendChild(backButton());
  }

  initHome();
  initProjects();
  initArchive();
  initProjectPage();
})();
