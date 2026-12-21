/* Studio Traços v3 · telas de jogo */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toque = matchMedia('(hover: none)').matches;

  /* máquina de escrever com cancelamento; clique pula pro fim */
  const escrever = (() => {
    const tokens = new WeakMap();
    return (el, texto, vel = 16) => {
      const t = {}; tokens.set(el, t);
      if (calmo) { el.textContent = texto; return; }
      el.textContent = ''; let i = 0;
      const passo = () => {
        if (tokens.get(el) !== t) return;
        i = Math.min(texto.length, i + (texto[i] === ' ' ? 2 : 1));
        el.textContent = texto.slice(0, i);
        if (i < texto.length) setTimeout(passo, vel);
      };
      el.closest('.dialogo, .hud')?.addEventListener('click', () => { if (tokens.get(el) === t) { tokens.set(el, {}); el.textContent = texto; } }, { once: true });
      passo();
    };
  })();

  /* ---------- menu principal ---------- */
  const itens = $$('[data-menu] .item');
  const cursor = $('[data-cursor]');
  const hud = $('[data-hud]');
  const previa = $('[data-previa]');
  const tatts = $$('.previa:not([data-item])', previa);
  const imgItem = $('[data-item]', previa);
  const plaq = $('[data-plaqueta]');
  let sel = 0, ciclo = 0, timerCiclo;

  function moverCursor() {
    const it = itens[sel]; if (!it) return;
    const txt = $('.item__txt', it);
    const base = cursor.parentElement.getBoundingClientRect();
    const r = txt.getBoundingClientRect(), ri = it.getBoundingClientRect();
    const final = it.classList.contains('is-sel') ? (innerWidth < 761 ? 12 : 18) : 0;
    const pad = final - parseFloat(getComputedStyle(it).paddingLeft); // recuo que ainda vai acontecer
    const y = ri.top - base.top + ri.height / 2 + txt.offsetHeight * .66;
    const w = r.left - base.left + pad + txt.offsetWidth * 1.08 + 26;
    cursor.style.transform = `translateY(${y}px)`;
    cursor.style.setProperty('--w', w + 'px');
  }
  function mostrarTattoo(n) {
    imgItem.classList.remove('is-on');
    tatts.forEach((im, i) => im.classList.toggle('is-on', i === n));
    plaq.textContent = tatts[n].dataset.tattoo;
  }
  function selecionar(i, falar = true) {
    sel = (i + itens.length) % itens.length;
    itens.forEach((it, k) => it.classList.toggle('is-sel', k === sel));
    moverCursor(); setTimeout(moverCursor, 300);
    const it = itens[sel];
    if (falar) escrever(hud, it.dataset.fala, 14);
    clearInterval(timerCiclo);
    if (sel <= 1) { // orçamento e trabalhos: as tattoos dele passando
      mostrarTattoo(ciclo);
      timerCiclo = setInterval(() => { ciclo = (ciclo + 1) % tatts.length; mostrarTattoo(ciclo); }, 3600);
    } else {
      imgItem.src = it.dataset.img; imgItem.alt = it.textContent.trim();
      tatts.forEach(im => im.classList.remove('is-on'));
      requestAnimationFrame(() => imgItem.classList.add('is-on'));
      plaq.textContent = it.textContent.trim();
    }
  }
  itens.forEach((it, i) => {
    it.addEventListener('mouseenter', () => { if (sel !== i) selecionar(i); });
    it.addEventListener('focus', () => { if (sel !== i) selecionar(i); });
    it.addEventListener('click', e => {
      e.preventDefault(); selecionar(i, false);
      const alvo = document.getElementById(it.dataset.alvo);
      setTimeout(() => alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }), toque ? 220 : 120);
    });
  });
  const inicio = $('#inicio');
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,dialog')) return;
    const r = inicio.getBoundingClientRect();
    if (r.bottom < innerHeight * .5) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); selecionar(sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selecionar(sel - 1); }
    else if (e.key === 'Enter' && !e.target.closest('a,button')) { itens[sel].click(); }
  });
  addEventListener('resize', moverCursor);
  document.fonts?.ready.then(moverCursor);
  selecionar(0, false);
  setTimeout(() => escrever(hud, itens[0].dataset.fala, 18), 500);

  /* ---------- barra fixa + progresso + flutuante ---------- */
  const barra = $('[data-barra]'), prog = $('[data-progresso]'), flut = $('.flutua');
  barra.hidden = false;
  const links = $$('.barra__nav a');
  const secoes = links.map(a => document.querySelector(a.getAttribute('href')));
  let pend = false;
  const rolar = () => {
    pend = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    const fora = y > innerHeight * .6;
    barra.classList.toggle('is-on', fora); flut.classList.toggle('is-on', fora);
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    let at = -1; secoes.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .45) at = i; });
    links.forEach((a, i) => a.classList.toggle('is-on', i === at));
  };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(rolar); } }, { passive: true });
  rolar();

  /* ---------- trabalhos: carrossel de cartas ---------- */
  const OBRAS = JSON.parse($('#obras').textContent);
  const NOMES = { realismo: 'Realismo', geek: 'Geek', delicadas: 'Delicadas', coloridas: 'Coloridas', coberturas: 'Coberturas' };
  const trilho = $('[data-trilho]'), vit = $('[data-vitrine]');
  const cont = $('[data-cont]'), contB = $('[data-cont-barra]');
  const vCat = $('[data-v-cat]'), vFala = $('[data-v-fala]');
  let lista = OBRAS, atual = 0, cartas = [];
  const asas = '<span class="selo" aria-hidden="true"><i></i><i></i></span>';
  function montar() {
    trilho.innerHTML = lista.map((o, i) =>
      `<figure class="vcarta" data-i="${i}"><div class="moldura">${asas}<span class="moldura__palco"><img src="assets/obras/${o.id}-p.webp" alt="${o.t}, tatuagem ${NOMES[o.c].toLowerCase()} de Marcelo Lopes" draggable="false" decoding="async"></span><figcaption class="plaqueta">${o.t}</figcaption></div></figure>`).join('');
    cartas = $$('.vcarta', trilho);
    cartas.forEach(c => c.addEventListener('click', () => {
      const i = +c.dataset.i;
      if (i === atual) abrirCaixa(i); else ir(i);
    }));
    atual = Math.min(3, Math.floor((lista.length - 1) / 2)); posicionar(true);
  }
  function posicionar(silencio) {
    const larg = vit.clientWidth, alt = vit.clientHeight * .88 * .8; // largura de uma carta
    const passo = Math.min(alt * .96, larg / 5.2);
    cartas.forEach((c, i) => {
      const o = i - atual, a = Math.abs(o);
      const vis = a <= 3;
      c.style.transform = `translate(-50%,-50%) translateX(${o * passo}px) translateZ(${-a * 120}px) rotateY(${-Math.sign(o) * Math.min(a, 2) * 14}deg) scale(${1 - Math.min(a, 3) * .12})`;
      c.style.zIndex = 10 - a;
      c.style.opacity = vis ? (a >= 3 ? .35 : 1) : 0;
      c.style.filter = a ? `brightness(${1 - Math.min(a, 3) * .2}) saturate(${1 - a * .15})` : 'none';
      c.style.pointerEvents = vis ? 'auto' : 'none';
      c.classList.toggle('is-centro', !o);
    });
    const o = lista[atual];
    cont.textContent = `${String(atual + 1).padStart(2, '0')}/${String(lista.length).padStart(2, '0')}`;
    contB.style.setProperty('--p', lista.length > 1 ? atual / (lista.length - 1) : 1);
    vCat.textContent = NOMES[o.c];
    const fala = `${o.t}. ${silencio ? 'Arraste ou use as setas para ver as outras cartas; toque na do meio para ampliar.' : 'Toque na carta para ampliar.'}`;
    if (vistoTrab || !silencio) escrever(vFala, fala, 14); else vFala.textContent = fala;
  }
  let vistoTrab = false;
  const ir = i => { atual = Math.max(0, Math.min(lista.length - 1, i)); posicionar(); };
  $('[data-ant]').addEventListener('click', () => ir(atual - 1));
  $('[data-prox]').addEventListener('click', () => ir(atual + 1));
  vit.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') ir(atual - 1); if (e.key === 'ArrowRight') ir(atual + 1); if (e.key === 'Enter') abrirCaixa(atual); });
  // arrasto
  let x0 = null, arrastou = false;
  vit.addEventListener('pointerdown', e => { if (e.target.closest('.seta')) return; x0 = e.clientX; arrastou = false; });
  vit.addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 12) arrastou = true; });
  addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { ir(atual + (dx < 0 ? 1 : -1) * (Math.abs(dx) > 220 ? 2 : 1)); }
  });
  vit.addEventListener('click', e => { if (arrastou) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);
  $$('.aba').forEach(b => b.addEventListener('click', () => {
    $$('.aba').forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.filtro;
    lista = f === 'todos' ? OBRAS : OBRAS.filter(o => o.c === f);
    montar(); escrever(vFala, `${lista.length} trabalhos em ${b.textContent.toLowerCase()}. ${lista[0].t}.`, 14);
  }));
  addEventListener('resize', () => posicionar(true));
  montar();
  new IntersectionObserver((es, ob) => es.forEach(e => { if (e.isIntersecting) { vistoTrab = true; posicionar(true); ob.disconnect(); } }), { threshold: .5 }).observe(vit);

  /* caixa ampliada */
  const caixa = $('[data-caixa]'), cImg = $('[data-caixa-img]'), cLeg = $('[data-caixa-leg]');
  let cI = 0, cLista = lista;
  function pintarCaixa() { const o = cLista[cI]; cImg.src = `assets/obras/${o.id}.webp`; cImg.alt = o.t; cLeg.textContent = o.t; }
  function abrirCaixa(i, l = lista) { cLista = l; cI = i; pintarCaixa(); caixa.showModal(); }
  $('[data-caixa-ant]').addEventListener('click', () => { cI = (cI - 1 + cLista.length) % cLista.length; pintarCaixa(); });
  $('[data-caixa-prox]').addEventListener('click', () => { cI = (cI + 1) % cLista.length; pintarCaixa(); });
  $('[data-caixa-fechar]').addEventListener('click', () => caixa.close());
  caixa.addEventListener('click', e => { if (e.target === caixa) caixa.close(); });
  caixa.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') $('[data-caixa-ant]').click(); if (e.key === 'ArrowRight') $('[data-caixa-prox]').click(); });

  /* acervo (grade completa) */
  const acervo = $('[data-acervo]'), grade = $('[data-acervo-grade]');
  $('[data-todas]').addEventListener('click', () => {
    grade.innerHTML = lista.map((o, i) => `<li><button type="button" data-i="${i}"><img src="assets/obras/${o.id}-p.webp" alt="${o.t}" decoding="async" draggable="false"></button><p>${o.t}</p></li>`).join('');
    $$('button', grade).forEach(b => b.addEventListener('click', () => abrirCaixa(+b.dataset.i, lista)));
    acervo.showModal(); acervo.scrollTop = 0;
  });
  $('[data-acervo-fechar]').addEventListener('click', () => acervo.close());

  /* ---------- artista: seleção de personagem ---------- */
  const pc = $$('.carta'), pNome = $('[data-p-nome]'), pFala = $('[data-p-fala]');
  let pi = 1, vistoArt = false;
  function pPos(falar) {
    const palco = $('.selecao__palco'), w = palco.clientWidth, h = palco.clientHeight;
    const cw = h * .8, desl = Math.min(w / 2 - cw * .3, cw * .78);
    pc.forEach((c, i) => {
      let o = i - pi; if (o > 1) o -= 3; if (o < -1) o += 3;
      c.style.transform = `translate(-50%,-50%) translateX(${o * desl}px) scale(${o ? .72 : 1}) rotate(${o * 5}deg)`;
      c.classList.toggle('is-centro', !o); c.classList.toggle('is-lado', !!o);
    });
    pNome.textContent = pc[pi].dataset.nome;
    if (falar) escrever(pFala, pc[pi].dataset.fala, 15); else pFala.textContent = pc[pi].dataset.fala;
  }
  const pIr = i => { pi = (i + 3) % 3; pPos(true); };
  $('[data-p-ant]').addEventListener('click', () => pIr(pi - 1));
  $('[data-p-prox]').addEventListener('click', () => pIr(pi + 1));
  pc.forEach((c, i) => c.addEventListener('click', () => { if (i !== pi) pIr(i); }));
  addEventListener('resize', () => pPos(false));
  pPos(false); pFala.textContent = '';
  new IntersectionObserver((es, ob) => es.forEach(e => { if (e.isIntersecting && !vistoArt) { vistoArt = true; pPos(true); ob.disconnect(); } }), { threshold: .45 }).observe($('[data-selecao]'));

  /* ---------- processo ---------- */
  const missao = $('[data-missao]');
  new IntersectionObserver((es, ob) => es.forEach(e => { if (e.isIntersecting) { missao.classList.add('is-on'); $('[data-missao-barra]').parentElement.style.setProperty('--p', 1); $('[data-missao-barra]').style.setProperty('--p', 1); ob.disconnect(); } }), { threshold: .25 }).observe(missao);

  /* ---------- ficha → WhatsApp ---------- */
  const ficha = $('[data-ficha]'), fCont = $('[data-ficha-cont]'), nota = $('[data-ficha-nota]');
  const obrig = $$('[data-campo]', ficha).filter(c => !$('[data-opcional]', c));
  const conta = () => {
    let n = 0;
    $$('[data-campo]', ficha).forEach(c => {
      const ok = $('input,textarea', c).value.trim().length > 1;
      c.classList.toggle('is-ok', ok); if (ok) c.classList.remove('is-erro');
      if (ok && obrig.includes(c)) n++;
    });
    fCont.textContent = n; return n;
  };
  ficha.addEventListener('input', conta);
  ficha.addEventListener('submit', e => {
    e.preventDefault();
    if (conta() < 4) {
      obrig.forEach(c => { if (!c.classList.contains('is-ok')) c.classList.add('is-erro'); });
      nota.textContent = 'Faltam campos: complete os que estão marcados.';
      $('.is-erro input, .is-erro textarea', ficha)?.focus(); return;
    }
    const v = n => ficha.elements[n].value.trim();
    let msg = `Olá, Marcelo! Vim pelo site e quero um orçamento.\n\nNome: ${v('nome')}\nCidade: ${v('cidade')}\nIdeia: ${v('ideia')}\nLocal e tamanho: ${v('local')}`;
    if (v('ref')) msg += `\nReferência: ${v('ref')}`;
    open(`https://wa.me/${window.WA}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    nota.textContent = 'Abrindo o WhatsApp com a mensagem pronta.';
  });
})();
