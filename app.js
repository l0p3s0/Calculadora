/* =========================
   Calculadora Científica
   Motor matemático + UI
   ========================= */

(function(){
  const $ = sel => document.querySelector(sel);
  const historyEl = $('#history');
  const currentEl = $('#current'); 
  const modeLabel = $('#modeLabel');
  const modeFoot = $('#modeFoot');
  const memFoot = $('#memFoot');

  const state = {
    buffer: '0',
    history: '',
    memory: 0,
    ans: 0,
    deg: true, // true = GRADOS, false = RADIANES
  };

  const constants = {
    'π': Math.PI,
    'pi': Math.PI,
    'e': Math.E,
  };

  // --- Utilidades de ángulo ---
  const toRad = x => state.deg ? (x * Math.PI / 180) : x;
  const fromRad = x => state.deg ? (x * 180 / Math.PI) : x;

  // --- Funciones disponibles ---
  const fns = {
    sin: x => Math.sin(toRad(x)),
    cos: x => Math.cos(toRad(x)),
    tan: x => Math.tan(toRad(x)),
    asin: x => fromRad(Math.asin(x)),
    acos: x => fromRad(Math.acos(x)),
    atan: x => fromRad(Math.atan(x)),
    sinh: x => Math.sinh(x),
    cosh: x => Math.cosh(x),
    tanh: x => Math.tanh(x),
    ln: x => Math.log(x),
    log: x => Math.log10(x),
    sqrt: x => Math.sqrt(x),
    cbrt: x => Math.cbrt(x),
    abs: x => Math.abs(x),
    exp: x => Math.exp(x),
    pow: (a,b) => Math.pow(a,b),
    root: (n,x) => Math.pow(x, 1/n), // n√x
  };

  // Factorial entero no negativo (limitado)
  function factorial(n){
    if(!Number.isFinite(n) || n < 0) return NaN;
    if(Math.floor(n) !== n) return NaN;
    if(n > 170) return Infinity; // evitar overflow de double
    let r = 1;
    for(let i=2;i<=n;i++) r *= i;
    return r;
  }

  // --- Tokenización ---
  // (Se mantiene igual que tu versión)
  // ...

  // --- Shunting-yard a RPN ---
  // (Se mantiene igual que tu versión)
  // ...

  // --- Evaluación de RPN ---
  // (Se mantiene igual que tu versión)
  // ...

  function safeEvaluate(expr){
    expr = expr.replace(/\bAns\b/gi, String(state.ans));
    expr = expr.replace(/×/g,'*').replace(/÷/g,'/');
    const tokens = tokenize(expr);
    const rpn = toRPN(tokens);
    const val = evalRPN(rpn);
    if(typeof val !== 'number' || !Number.isFinite(val)) throw new Error('Operación inválida');
    return val;
  }

  // --- UI helpers ---
  function setCurrent(text){ state.buffer = text; currentEl.textContent = text || '0'; }
  function setHistory(text){ state.history = text; historyEl.textContent = text; }
  function refreshFoot(){ modeFoot.textContent = state.deg ? 'Grados' : 'Radianes'; memFoot.textContent = formatNumber(state.memory); }

  function insert(text){
    // ✅ Corregido: si el buffer es "0" o "Error"
    if(state.buffer === '0' || state.buffer === 'Error'){
      // Si es número, punto, función, constante o paréntesis → reemplazar
      if(/^[0-9.]$/.test(text) || /^[A-Za-zπe]/.test(text) || text === '('){
        setCurrent(text);
        return;
      }
    }
    // Caso normal: concatenar
    setCurrent(state.buffer + text);
  }

  function insertFn(name){
    if(name === 'pow'){
      insert('pow(');
    } else if(name === 'root'){
      insert('root(');
    } else {
      insert(name + '(');
    }
  }

  function backspace(){
    if(state.buffer.length <= 1){ setCurrent('0'); return; }
    setCurrent(state.buffer.slice(0,-1));
  }

  function clear(){ setCurrent('0'); }
  function allclear(){ setCurrent('0'); setHistory(''); state.ans = 0; }

  function swapSign(){
    if(state.buffer === '0'){ setCurrent('-'); return; }
    if(state.buffer.startsWith('-')) setCurrent(state.buffer.slice(1));
    else setCurrent('-' + state.buffer);
  }

  function evaluate(){
    const expr = state.buffer;
    try{
      const res = safeEvaluate(expr);
      setHistory(expr + ' =');
      setCurrent(formatNumber(res));
      state.ans = res;
    }catch(e){
      setHistory(expr);
      setCurrent('Error');
      setTimeout(()=> setCurrent('0'), 1200);
    }
    refreshFoot();
  }

  function formatNumber(n){
    if(!Number.isFinite(n)) return String(n);
    if((Math.abs(n) >= 1e10) || (Math.abs(n) > 0 && Math.abs(n) < 1e-6)){
      return n.toExponential(8).replace(/e\+?(-?\d+)/,'e$1');
    }
    const s = +n.toFixed(12);
    return String(s);
  }

  // --- Memoria ---
  function memClear(){ state.memory = 0; refreshFoot(); }
  function memRecall(){ insert(String(state.memory)); }
  function memPlus(){
    try{ state.memory += safeEvaluate(state.buffer); } catch(e){/*noop*/ }
    refreshFoot();
  }
  function memMinus(){
    try{ state.memory -= safeEvaluate(state.buffer); } catch(e){/*noop*/ }
    refreshFoot();
  }

  // --- Entradas especiales ---
  function insertEE(){
    const m = state.buffer.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?=[^0-9eE.]*$)/);
    if(m){
      const end = state.buffer.slice(m.index + m[0].length);
      const start = state.buffer.slice(0, m.index);
      const base = m[0];
      if(/[eE]/.test(base)) return;
      setCurrent(start + base + 'e' + end);
    } else {
      insert('1e');
    }
  }

  // --- Eventos de UI ---
  document.getElementById('pad').addEventListener('click', (e)=>{
    const b = e.target.closest('button');
    if(!b) return;
    const ins = b.getAttribute('data-insert');
    const act = b.getAttribute('data-act');
    const fn  = b.getAttribute('data-fn');

    if(ins !== null){
      insert(ins);
      return;
    }
    if(fn !== null){
      insertFn(fn);
      return;
    }
    if(act){
      if(act==='equals') evaluate();
      else if(act==='backspace') backspace();
      else if(act==='clear') clear();
      else if(act==='clearEntry') clear();
      else if(act==='allclear') allclear();
      else if(act==='swapSign') swapSign();
      else if(act==='mc') memClear();
      else if(act==='mr') memRecall();
      else if(act==='mplus') memPlus();
      else if(act==='mminus') memMinus();
      else if(act==='ans') insert('Ans');
      else if(act==='ee') insertEE();
    }
  });

  // Toggle Deg/Rad
  modeToggle.addEventListener('click', ()=>{
    state.deg = !state.deg;
    modeLabel.textContent = state.deg ? 'DEG' : 'RAD';
    modeFoot.textContent = state.deg ? 'Grados' : 'Radianes';
    modeToggle.classList.toggle('active', !state.deg);
  });

  // Teclado
  window.addEventListener('keydown', (e)=>{
    const k = e.key;
    if(/[0-9]/.test(k)) insert(k);
    else if(k === '.') insert('.');
    else if(k === '+') insert('+');
    else if(k === '-') insert('-');
    else if(k === '*') insert('*');
    else if(k === '/') insert('/');
    else if(k === '^') insert('^');
    else if(k === '%') insert('%');
    else if(k === '!') insert('!');
    else if(k === '(') insert('(');
    else if(k === ')') insert(')');
    else if(k === 'Enter' || k === '='){ e.preventDefault(); evaluate(); }
    else if(k === 'Backspace'){ backspace(); }
    else if(k === 'Escape'){ allclear(); }
  });

  // Inicial
  setCurrent('0');
  setHistory('');
  refreshFoot();
})();
