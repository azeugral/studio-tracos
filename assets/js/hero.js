/* Hero: janela redonda com as tattoos (troca em tinta) + fumaça dourada e azul atrás das asas. */
(function () {
  var R = document.documentElement, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, cel = matchMedia('(max-width:760px)').matches;
  var RUIDO = 'float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}' +
    'float fbm(vec2 p){float v=0.,b=.5;mat2 M=mat2(.8,.6,-.6,.8);for(int i=0;i<OIT;i++){v+=b*n(p);p=M*p*2.02+7.1;b*=.5;}return v;}';
  function prog(gl, fs) {
    var o = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(o, s);
    });
    gl.bindAttribLocation(o, 0, 'p'); gl.linkProgram(o); if (!gl.getProgramParameter(o, gl.LINK_STATUS)) return null;
    gl.useProgram(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return o;
  }

  /* fumaça: ciclo fechado; sobe pelos lados, como ar empurrado pelas asas */
  var CICLO = 24;
  var FUMO = 'precision highp float;\n#define OIT 4\nuniform vec2 r;uniform float a;' + RUIDO +
    'void main(){float h=mix(r.y*.72,r.x*1.05,step(r.x,r.y));vec2 uv=(gl_FragCoord.xy-vec2(.5,.56)*r)/h;' +
    'vec2 o1=vec2(cos(a),sin(a))*.42,o2=vec2(sin(a),cos(a))*.34;' +
    'vec2 w=uv*mat2(.86,.5,-.5,.86)*vec2(1.05,1.45)+3.;' +
    'vec2 q=vec2(fbm(w+o1),fbm(w+vec2(5.2,1.3)-o2));' +
    'vec2 s=vec2(fbm(w+2.2*q+vec2(1.7,9.2)+o2),fbm(w+2.2*q+vec2(8.3,2.8)-o1));' +
    'float f=fbm(w*1.1+2.8*s);float v=smoothstep(.28,.82,f*.85+.35*length(q)*.6);' +
    'vec3 c=mix(vec3(.030,.040,.058),vec3(.15,.215,.30),v*v*.95);' +
    'float g=smoothstep(.40,.68,s.x*.58+q.y*.44)*smoothstep(.02,.45,v);' +
    'c=mix(c,mix(vec3(.30,.15,.05),vec3(.93,.62,.30),smoothstep(.12,.9,g*(v+.15)*1.15)),g*.66);' +
    'c+=vec3(.93,.64,.34)*.16*exp(-dot(uv,uv)*5.5);' +
    'float y=gl_FragCoord.y/r.y;c*=mix(.34,1.,smoothstep(.04,.46,y));vec2 e=gl_FragCoord.xy/r-.5;c*=1.-.8*dot(e,e);' +
    'c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(c,1.);}';
  window.FUMO = { CICLO: CICLO, criar: function (t, grava) {
    var gl = t.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!grava }); if (!gl) return null;
    var o = prog(gl, FUMO); if (!o) return null; var r = gl.getUniformLocation(o, 'r'), a = gl.getUniformLocation(o, 'a');
    return function (s) { gl.viewport(0, 0, t.width, t.height); gl.uniform2f(r, t.width, t.height); gl.uniform1f(a, s / CICLO * 6.2831853); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  } };

  var palco = document.querySelector('[data-palco]'); if (!palco) return;

  /* janela: a próxima peça entra como tinta se espalhando na pele */
  var PECAS = ['indigena', 'dragao', 'jesus', 'leoa', 'cavaleiro'], TEMPO = 5.2, TROCA = 1.7;
  var JAN = 'precision highp float;\n#define OIT 3\nuniform vec2 r;uniform float m,za,zb,k;uniform sampler2D A,B;' + RUIDO +
    'vec3 T(sampler2D t,vec2 u,float z){return texture2D(t,(u-.5)/z+.5).rgb;}' +
    'void main(){vec2 u=gl_FragCoord.xy/r;u.y=1.-u.y;vec2 c=u-.5;float f=fbm(u*3.4+k*7.3),d=length(c)*.95+(f-.45)*.75;' +
    'float p=m*1.62-.42;float e=smoothstep(p,p-.10,d);float b=smoothstep(.17,0.,abs(d-p-.03))*step(.001,m)*step(m,.999);' +
    'vec2 j=c*b*.05*(f-.4);vec3 x=mix(T(A,u+j,za),T(B,u-j,zb),e);x*=1.-.72*b*(.6+.6*f);' +
    'x*=1.-.5*smoothstep(.36,.5,length(c));gl_FragColor=vec4(x,1.);}';
  var tela = palco.querySelector('canvas'), gl = !calmo && tela.getContext('webgl', { antialias: false, alpha: false });
  var suf = cel ? '-m' : '', tex = [], des = null, ini = 0, vivo = true;
  function carrega(i) {
    if (tex[i]) return; tex[i] = { ok: false }; var im = new Image(); im.src = 'assets/hero/' + PECAS[i] + suf + '.webp';
    im.decode().then(function () {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); tex[i].t = t; tex[i].ok = true;
    }).catch(function () { tex[i] = null; });
  }
  var atual = 0, prox = 1, t0 = 0, mist = 0, base = 0;
  if (gl) {
    var o = prog(gl, JAN); if (o) {
      var U = {}; ['r', 'm', 'za', 'zb', 'k', 'A', 'B'].forEach(function (x) { U[x] = gl.getUniformLocation(o, x); });
      gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
      var mede = function () { var l = Math.round(tela.clientWidth * Math.min(devicePixelRatio || 1, cel ? 2 : 1.75)); if (l && l !== tela.width) { tela.width = tela.height = l; } };
      addEventListener('resize', mede); mede(); carrega(0);
      des = function (s) {
        if (!tex[0] || !tex[0].ok) return;
        if (!t0) { t0 = s; base = s; R.classList.add('janela-ok'); setTimeout(function () { carrega(1); }, 900); }
        var d = s - t0, m = 0;
        if (d > TEMPO - TROCA) { if (tex[prox] && tex[prox].ok) m = Math.min(1, (d - TEMPO + TROCA) / TROCA); else { carrega(prox); t0 = s - TEMPO + TROCA; } }
        var mm = m * m * (3 - 2 * m);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[atual].t);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (tex[prox] && tex[prox].ok ? tex[prox] : tex[atual]).t);
        gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(U.r, tela.width, tela.height); gl.uniform1f(U.m, mm); gl.uniform1f(U.k, atual);
        gl.uniform1f(U.za, 1.02 + .012 * (s - base)); gl.uniform1f(U.zb, 1.02 + .012 * Math.max(0, d - TEMPO + TROCA));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (m >= 1) { base = t0 + TEMPO - TROCA; t0 = s - TROCA; base = s - TROCA; atual = prox; prox = (prox + 1) % PECAS.length; carrega(prox); }
      };
    }
  }

  /* fundo: ao vivo no computador, vídeo no celular */
  var fundo = document.querySelector('[data-fumo]'), fv = document.querySelector('[data-fumo-v]'), F = null, cont = 0;
  if (cel && !calmo) { R.classList.add('fumo-v'); fv.src = 'assets/hero/fundo.mp4'; var p = fv.play(); if (p && p.catch) p.catch(function () {}); }
  else {
    var ajusta = function () { var w = fundo.clientWidth, h = fundo.clientHeight, e = Math.min(.5, 760 / Math.max(w, 1)); fundo.width = Math.round(w * e); fundo.height = Math.round(h * e); if (F && calmo) F(4); };
    ajusta(); F = window.FUMO.criar(fundo); addEventListener('resize', ajusta); if (F) F(4);
  }
  function laco(t) { if (!vivo) return; var s = t / 1000; if (des) des(s); if (F && (cont++ & 1)) F((s + 4) % CICLO); requestAnimationFrame(laco); }
  var fim = 0;
  if (!calmo) {
    requestAnimationFrame(laco);
    new IntersectionObserver(function (e) {
      var v = e[0].isIntersecting; if (v === vivo) return; vivo = v; R.classList.toggle('hero-fora', !v); var s = performance.now() / 1000;
      if (v) { if (t0) { t0 += s - fim; base += s - fim; } requestAnimationFrame(laco); if (cel) { var q = fv.play(); if (q && q.catch) q.catch(function () {}); } } else { fim = s; if (cel) fv.pause(); }
    }).observe(palco);
  }
})();
