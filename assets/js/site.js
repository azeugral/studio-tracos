(()=>{
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const topo=$('[data-topo]'),flu=$('.flutua');
const onScroll=()=>{const y=scrollY;topo.classList.toggle('rolou',y>40);const m=$('#marcar').getBoundingClientRect();flu.classList.toggle('ver',y>innerHeight*.8&&m.top>innerHeight)};
addEventListener('scroll',onScroll,{passive:true});onScroll();
const mb=$('[data-menu]'),menu=$('#menu');
mb.addEventListener('click',()=>{const a=menu.classList.toggle('aberto');mb.setAttribute('aria-expanded',a)});
$$('#menu a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('aberto');mb.setAttribute('aria-expanded',false)}));
// filtros + ver mais
const obras=$$('.obra'),mais=$('[data-mais]');let filtro='todos',todas=false;
function aplica(){let n=0;obras.forEach(o=>{const ok=filtro==='todos'||o.dataset.cat===filtro;const v=ok&&(todas||n<24);if(ok)n++;o.hidden=!v});
 const total=obras.filter(o=>filtro==='todos'||o.dataset.cat===filtro).length;mais.parentElement.hidden=todas||total<=24}
$$('.filtro').forEach(b=>b.addEventListener('click',()=>{$$('.filtro').forEach(x=>x.setAttribute('aria-pressed',x===b));filtro=b.dataset.filtro;todas=false;aplica()}));
mais.addEventListener('click',()=>{todas=true;aplica()});aplica();
// lightbox
const cx=$('[data-caixa]'),ci=$('[data-caixa-img]');let atual=0;
const vis=()=>obras.filter(o=>!o.hidden).map(o=>$('button',o));
function abre(i){const l=vis();atual=(i+l.length)%l.length;const b=l[atual];ci.src=b.dataset.grande;ci.alt=b.dataset.titulo;$('[data-caixa-tit]').textContent=b.dataset.titulo;$('[data-caixa-est]').textContent=b.dataset.estilo;cx.hidden=false;document.body.style.overflow='hidden';$('[data-fechar]').focus()}
function fecha(){cx.hidden=true;document.body.style.overflow=''}
obras.forEach(o=>$('button',o).addEventListener('click',e=>abre(vis().indexOf(e.currentTarget))));
$('[data-fechar]').addEventListener('click',fecha);$('[data-ant]').addEventListener('click',()=>abre(atual-1));$('[data-prox]').addEventListener('click',()=>abre(atual+1));
cx.addEventListener('click',e=>{if(e.target===cx)fecha()});
addEventListener('keydown',e=>{if(cx.hidden)return;if(e.key==='Escape')fecha();if(e.key==='ArrowLeft')abre(atual-1);if(e.key==='ArrowRight')abre(atual+1)});
$('[data-quero]').addEventListener('click',()=>{const b=vis()[atual];const t=$('#f-ideia');t.value='Quero uma parecida com "'+b.dataset.titulo+'" ('+b.dataset.estilo.toLowerCase()+'), que vi no site.\n'+t.value;fecha();$('#marcar').scrollIntoView({behavior:'smooth'})});
// formulário -> WhatsApp
const f=$('#form');
f.addEventListener('submit',e=>{e.preventDefault();const d=new FormData(f);const nome=(d.get('nome')||'').trim();const er=$('.erro',f);
 if(!nome){er.hidden=false;$('#f-nome').focus();return}er.hidden=true;
 const L=['Olá, Marcelo! Sou *'+nome+'* e quero um orçamento.'];
 const add=(r,v)=>{v=(v||'').toString().trim();if(v)L.push('*'+r+':* '+v)};
 add('Estilo',d.get('estilo'));add('Cobertura',d.get('cobertura'));add('Local',d.get('local'));add('Tamanho',d.get('tamanho'));add('Disponibilidade',d.get('disp'));add('Ideia',d.get('ideia'));
 L.push('','(pedido enviado pelo site)');
 window.open('https://wa.me/5527992871515?text='+encodeURIComponent(L.join('\n')),'_blank','noopener')});
// entrada ao rolar
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('ok');io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});
 $$('.cab,.artista__foto,.artista__txt,.passos li,.estudio>*,.etapas li,.form').forEach(el=>{el.classList.add('sobe');io.observe(el)})}
})();
