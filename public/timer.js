;(function(){
  const STORAGE_KEY = 'escapeDeadlineEpochMs';
  const STARTED_KEY = 'escapeStartedAt';
  const ONE_SECOND = 1000;

  function formatRemaining(ms){
    if (ms < 0) ms = 0;
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  function ensureUi(){
    let el = document.getElementById('escape-timer');
    if (!el){
      el = document.createElement('div');
      el.id = 'escape-timer';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<span class="label">Time left:</span> <span class="time">60:00</span>';
      document.body.appendChild(el);
    }
    return el;
  }

  let intervalId = null;

  function tick(){
    const el = ensureUi();
    const timeEl = el.querySelector('.time');
    const deadline = Number(localStorage.getItem(STORAGE_KEY) || 0);
    if (!deadline){
      timeEl.textContent = 'not started';
      return;
    }
    const remaining = deadline - Date.now();
    timeEl.textContent = formatRemaining(remaining);
    if (remaining <= 0){
      stop();
      timeEl.textContent = '00:00';
      el.classList.add('expired');
    }
  }

  function start(minutes){
    const durationMs = Math.max(1, Number(minutes || 60)) * 60 * 1000;
    const deadline = Date.now() + durationMs;
    localStorage.setItem(STORAGE_KEY, String(deadline));
    localStorage.setItem(STARTED_KEY, String(Date.now()));
    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(tick, ONE_SECOND);
    tick();
  }

  function stop(){
    if (intervalId){
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function getRemaining(){
    const deadline = Number(localStorage.getItem(STORAGE_KEY) || 0);
    const remainingMs = Math.max(0, deadline - Date.now());
    return { ms: remainingMs, formatted: formatRemaining(remainingMs) };
  }

  function clear(){
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STARTED_KEY);
    stop();
    tick();
  }

  // Initialize on page load
  document.addEventListener('DOMContentLoaded', () => {
    ensureUi();
    // Resume timer if started previously
    const hasDeadline = Boolean(Number(localStorage.getItem(STORAGE_KEY) || 0));
    if (hasDeadline && !intervalId){
      intervalId = setInterval(tick, ONE_SECOND);
    }
    tick();
  });

  window.EscapeTimer = {
    start,
    stop,
    getRemaining,
    clear,
    stopAndGetRemaining: function(){
      const r = getRemaining();
      clear();
      return r;
    }
  };
})();


