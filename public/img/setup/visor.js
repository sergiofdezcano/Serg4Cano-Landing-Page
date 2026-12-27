(() => {
  const root = document.querySelector('#setup');
  const find = selector => root.querySelector(selector);
  const visor = find('.visor');
  const stage = find('.plano');
  const bubble = find('.detalle');
  const buy = find('.detalle a');
  const tabs = root.querySelectorAll('.vistas button');
  const itemFor = id => document.getElementById('item-' + id);
  let pins = [];
  let active;
  let trigger;

  function close(restore = false) {
    if (!active) return;
    active.button.setAttribute('aria-expanded', 'false');
    active = null;
    bubble.hidden = true;
    if (restore) trigger.focus();
  }

  function locate() {
    if (!active) return;
    bubble.style.setProperty('--left', active.button.style.left);
    bubble.style.setProperty('--top', active.button.style.top);
    bubble.classList.toggle('arriba', parseFloat(active.button.style.top) > 50);
  }

  function openPin(pin, origin) {
    if (active === pin && origin === trigger) return close(true);
    close();
    active = pin;
    trigger = origin;
    const { point, button } = pin;
    const item = itemFor(point.ficha);
    button.setAttribute('aria-expanded', 'true');
    const specific = ['control', 'consola'].includes(point.ficha);
    find('#tipo').textContent = specific ? item.querySelector('small').textContent : point.nombre;
    find('#modelo').textContent = point.detalle || (point.ficha === 'control' ? point.nombre : item.querySelector('span').textContent);
    buy.hidden = !item.rel;
    if (!buy.hidden) buy.href = item.href;
    bubble.hidden = false;
    locate();
    bubble.focus({ preventScroll:true });
    const box = bubble.getBoundingClientRect();
    if (box.top < 8 || box.bottom > innerHeight - 8) bubble.scrollIntoView({ block:'center' });
  }

  // En móvil se separan las zonas táctiles, no los objetos de la ilustración.
  function project() {
    const image = find('.plano img:not([hidden])');
    const offset = Math.min(1, Math.max(0, (760 - stage.clientWidth) / 470));
    for (const { point, button, line } of pins) {
      const u = point.x;
      const v = 100 * (image.offsetTop + image.offsetHeight * point.y / 100) / stage.offsetHeight;
      const [dx, dy] = point.compacto || [u, v];
      const x = u + (dx - u) * offset;
      const y = v + (dy - v) * offset;
      button.style.left = x + '%';
      button.style.top = y + '%';
      line.setAttribute('x1', u + '%');
      line.setAttribute('y1', v + '%');
      line.setAttribute('x2', x + '%');
      line.setAttribute('y2', y + '%');
    }
    locate();
  }

  function view(name) {
    close();
    if (visor.dataset.view === name) return;
    visor.dataset.view = name;
    tabs.forEach(tab => tab.hidden = tab.dataset.view === name);
    stage.querySelectorAll('img').forEach(image => {
      image.hidden = image.dataset.layer !== name;
      if (!image.hidden && image.dataset.src) {
        image.src = image.dataset.src;
        delete image.dataset.src;
      }
    });
    const overlay = find('.marcas');
    const lines = find('.trazos');
    overlay.replaceChildren();
    lines.replaceChildren();
    pins = escenasSetup[name].map(point => {
      const button = document.createElement('button');
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const pin = { point, button, line };
      button.className = 'punto';
      button.id = 'punto-' + point.id;
      button.setAttribute('aria-label', point.nombre);
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', bubble.id);
      button.onclick = () => openPin(pin, button);
      overlay.append(button);
      lines.append(line);
      return pin;
    });
    project();
  }

  function revealAnchor() {
    close();
    if (location.hash === '#setup-pc') return view('pc');
    if (location.hash === '#setup') return view('puesto');
    if (!location.hash.startsWith('#item-')) return;
    const item = document.getElementById(location.hash.slice(1));
    if (!item?.closest('.inventory')) return;
    if (item.dataset.scene) view(item.dataset.scene);
    item.closest('details').open = true;
    item.focus({ preventScroll:true });
    item.scrollIntoView({ block:'center' });
  }

  for (const item of root.querySelectorAll('.inventory a')) {
    const id = item.id.slice(5);
    const url = comprasSetup[id];
    if (/^https:\/\//.test(url)) {
      item.href = url;
      item.rel = 'sponsored noopener';
      continue;
    }
    const scene = Object.keys(escenasSetup).find(name => escenasSetup[name].some(p => p.ficha === id));
    if (!scene) { // no sale en la ilustración: es texto, no un enlace que no lleva a nada
      item.removeAttribute('href');
      item.tabIndex = -1;
      continue;
    }
    item.dataset.scene = scene;
    item.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, '', item.hash);
      view(scene);
      openPin(pins.find(pin => pin.point.ficha === id), item);
    };
  }
  tabs.forEach(tab => tab.onclick = () => {
    view(tab.dataset.view);
    history.replaceState(null, '', tab.dataset.view === 'pc' ? '#setup-pc' : '#setup');
    find('.vistas button:not([hidden])').focus({ preventScroll:true });
  });
  find('.detalle button').onclick = () => close(true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(true); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.detalle,.punto')) close(); });
  document.addEventListener('focusin', e => {
    if (!bubble.contains(e.target) && e.target !== active?.button) close();
  });
  window.addEventListener('hashchange', revealAnchor);
  new ResizeObserver(project).observe(stage);
  revealAnchor();
  if (!visor.dataset.view) view('puesto');
})();
