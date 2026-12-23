(() => {
  const element = (tag, label = '') => {
    const node = document.createElement(tag);
    node.textContent = label;
    return node;
  };
  const read = async (path, options) => {
    const response = await fetch(path, {cache: 'no-store', signal: AbortSignal.timeout(4000), ...options});
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  };
  const api = (path, token, body) => {
    const config = window.platformToolStatisticsConfig;
    if (!config?.url || !config.publishableKey) throw new Error('Подключение к базе не настроено.');
    return read(config.url.replace(/\/$/, '') + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        apikey: config.publishableKey,
        ...(token && {Authorization: 'Bearer ' + token}),
        ...(body && {'Content-Type': 'application/json'})
      },
      ...(body && {body: JSON.stringify(body)})
    });
  };
  const catalog = async () => {
    const [source, defaults, remote] = await Promise.all([
      read('/rubrics.json'),
      read('/design-tools/disciplines.json'),
      Promise.resolve().then(() => api('/rest/v1/platform_design_catalog?id=eq.1&select=settings,revision'))
        .then(rows => ({available: true, entry: rows[0]}))
        .catch(() => ({available: false}))
    ]);
    const tools = source.tools.find(section => section.id === 'meta-design-tools').materials
      .filter(tool => !tool.archived && /^\/(?!\/)/.test(tool.url))
      .map(tool => ({...tool, pageTitle: defaults.toolTitles?.[tool.id]}));
    // A newly published floor tool must appear in АР/КР even while the
    // shared catalog still has its previous revision. A deliberate remote
    // assignment (including an empty array) remains authoritative.
    const settings = remote.entry?.settings || defaults;
    const effectiveSettings = settings.assignments && !Object.hasOwn(settings.assignments, 'floor-check')
      ? {...settings, assignments: {...settings.assignments, 'floor-check': defaults.assignments?.['floor-check'] || []}}
      : settings;
    return {
      tools, settings: effectiveSettings,
      revision: remote.entry?.revision || 0, available: remote.available
    };
  };
  const name = tool => tool.pageTitle || tool.name.replace(/^\d+\s*·\s*/, '');
  const normalize = text => text.toLowerCase().replaceAll('ё', 'е').trim();
  const filter = (tools, settings, discipline, query) => tools.filter(tool => {
    const ids = settings.assignments[tool.id] || [];
    const labels = settings.disciplines.filter(item => ids.includes(item.id) && !item.archived)
      .map(item => [item.name, item.short].filter(Boolean).join(' '));
    return (!discipline || ids.includes(discipline))
      && normalize(query).split(/\s+/).every(word =>
        normalize([name(tool), tool.name, tool.description, tool.url, ...labels].filter(Boolean).join(' ')).includes(word));
  });
  const picker = (data, onChange, initial = '') => {
    const controls = element('div');
    controls.className = 'pd-controls';
    const search = element('input');
    search.type = 'search';
    search.placeholder = 'Найти инструмент';
    search.setAttribute('aria-label', search.placeholder);
    const select = element('select');
    select.setAttribute('aria-label', 'Дисциплина');
    select.add(new Option('Все дисциплины', ''));
    for (const item of data.settings.disciplines) {
      if (!item.archived) {
        select.add(new Option(item.short ? item.short + ' · ' + item.name : item.name, item.id));
      }
    }
    if (Array.from(select.options).some(option => option.value === initial)) select.value = initial;
    const update = () => onChange(filter(data.tools, data.settings, select.value, search.value), select.value);
    search.addEventListener('input', update);
    select.addEventListener('change', update);
    controls.append(search, select);
    return {controls, search, select, update};
  };
  let dataPromise;
  const load = () => dataPromise ||= catalog().catch(error => {
    dataPromise = null;
    throw error;
  });
  const mountTool = (legacy, launcher) => {
    const dialog = element('div');
    dialog.popover = 'auto';
    dialog.setAttribute('role', 'dialog');
    dialog.id = 'pd-tool-popover';
    launcher.setAttribute('aria-controls', dialog.id);
    launcher.setAttribute('popovertarget', dialog.id);
    launcher.setAttribute('aria-expanded', 'false');
    dialog.className = 'pd-drawer';
    dialog.setAttribute('aria-label', 'Другие инструменты');
    const heading = element('div');
    heading.className = 'pd-drawer-head';
    const close = element('button', 'Закрыть');
    close.type = 'button';
    close.className = 'pd-close';
    close.autofocus = true;
    close.textContent = '×';
    close.setAttribute('aria-label', 'Закрыть');
    close.onclick = () => dialog.hidePopover();
    const position = () => {
      const anchor = launcher.getBoundingClientRect();
      const width = Math.min(520, document.documentElement.clientWidth - 24);
      const left = Math.max(12, anchor.right - width);
      const top = anchor.bottom + 8;
      dialog.style.setProperty('--pd-left', left + 'px');
      dialog.style.setProperty('--pd-top', top + 'px');
      dialog.style.setProperty('--pd-width', width + 'px');
      dialog.style.setProperty('--pd-origin', Math.min(width, anchor.left + anchor.width / 2 - left) + 'px');
    };
    let outsideListeners;
    dialog.addEventListener('toggle', event => {
      const open = event.newState === 'open';
      launcher.setAttribute('aria-expanded', String(open));
      outsideListeners?.abort();
      if (!open) return;
      outsideListeners = new AbortController();
      const {signal} = outsideListeners;
      const dismiss = () => {
        if (dialog.matches(':popover-open')) dialog.hidePopover();
      };
      window.addEventListener('resize', position, {signal});
      window.addEventListener('scroll', position, {passive: true, signal});
      for (const frame of document.querySelectorAll('iframe')) {
        const listen = () => frame.contentDocument?.addEventListener('pointerdown', dismiss, {
          capture: true, signal
        });
        listen();
        frame.addEventListener('load', listen, {signal});
      }
    });
    heading.append(element('h2', 'Другие инструменты'), close);
    const content = element('div');
    content.className = 'pd-popover-content';
    dialog.append(heading, content);
    document.body.append(dialog);

    const fallback = () => {
      const links = element('ul');
      const legacyLinks = Array.from(legacy.querySelectorAll('a[href]'));
      for (const anchor of legacyLinks) {
        const item = element('li');
        const link = element('a', name({name: anchor.textContent}));
        link.href = anchor.href;
        link.target = '_blank';
        link.rel = 'noopener';
        item.append(link);
        links.append(item);
      }
      if (!links.childElementCount) {
        for (const button of legacy.querySelectorAll('button[data-tool]')) {
          const item = element('li');
          const link = element('a', button.textContent.replace(/^\d+\s+/, ''));
          link.href = '/meta/#' + button.dataset.tool;
          link.target = '_blank';
          link.rel = 'noopener';
          item.append(link);
          links.append(item);
        }
      }
      content.replaceChildren(element('p', 'Каталог временно недоступен. Доступные инструменты'), links);
    };

    let showCatalog;
    let opening = 0;
    const ready = () => load().then(data => {
      if (showCatalog) return showCatalog;
      const aliases = {'meta-parking': 'above-ground-parking'};
      const pathId = location.pathname.split('/').filter(Boolean)[1];
      const selection = new URLSearchParams(location.search).get('tool');
      const current = data.tools.find(tool => tool.id === selection)
        || data.tools.find(tool => tool.url === location.pathname + location.hash)
        || data.tools.find(tool => tool.url === location.pathname || tool.id === (aliases[pathId] || pathId));
      const results = element('ul');
      const others = {...data, tools: data.tools.filter(tool => tool !== current)};
      const summary = element('p');
      summary.className = 'pd-summary';
      summary.setAttribute('aria-live', 'polite');
      const {controls, search, select, update} = picker(others, (items, id) => {
        const discipline = data.settings.disciplines.find(item => item.id === id);
        summary.textContent = discipline?.name || 'Все дисциплины';
        results.replaceChildren(...items.map(tool => {
          const row = element('li');
          const link = element('a', name(tool));
          link.href = tool.url;
          link.target = '_blank';
          link.rel = 'noopener';
          link.title = 'Открыть в новой вкладке';
          const arrow = element('span', '↗');
          arrow.setAttribute('aria-hidden', 'true');
          link.append(arrow);
          row.append(link);
          return row;
        }));
        if (!items.length) {
          const empty = element('li', search.value.trim() ? 'По вашему запросу ничего не найдено'
            : 'В этой дисциплине пока нет других инструментов');
          empty.className = 'pd-empty';
          results.append(empty);
        }
      });
      const chips = element('div');
      chips.className = 'pd-disciplines';
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Дисциплины');
      for (const option of select.options) {
        const discipline = data.settings.disciplines.find(item => item.id === option.value);
        const chip = element('button', discipline?.short || discipline?.name || 'Все');
        chip.type = 'button';
        chip.title = discipline?.name || 'Все дисциплины';
        chip.onclick = () => {
          select.value = option.value;
          refresh();
        };
        chips.append(chip);
      }
      const refresh = () => {
        for (const [index, chip] of Array.from(chips.children).entries()) {
          chip.setAttribute('aria-pressed', String(select.options[index].selected));
        }
        update();
      };
      select.hidden = true;
      controls.append(chips);
      content.replaceChildren(controls, summary, results);

      showCatalog = () => {
        const currentTag = (data.settings.assignments[current?.id] || [])[0];
        select.value = Array.from(select.options).some(option => option.value === currentTag) ? currentTag : '';
        refresh();
      };
      return showCatalog;
    });
    dialog.addEventListener('beforetoggle', async event => {
      if (event.newState !== 'open') {
        opening++;
        return;
      }
      position();
      const request = ++opening;
      if (!showCatalog) content.replaceChildren(element('p', 'Загрузка инструментов…'));
      try {
        const render = await ready();
        if (request === opening) render();
      } catch {
        if (request === opening) fallback();
      }
    });
  };
  const orderControls = (data, grid, cards, toolbar, controls, filters, clearFilter) => {
    if (!grid) return;
    const publishedIds = new Set(data.tools.map(tool => tool.id));
    const original = cards.map(card => card.dataset.sortId);
    const handles = cards.map(card => card.querySelector('[data-drag-handle]')).filter(Boolean);
    const apply = ids => {
      const rank = new Map(ids.map((id, index) => [id, index]));
      const sorted = [...cards].sort((a, b) =>
        (rank.get(a.dataset.sortId) ?? Infinity) - (rank.get(b.dataset.sortId) ?? Infinity));
      const add = grid.querySelector('[data-new-material]');
      for (const card of sorted) grid.insertBefore(card, add);
    };
    const getOrder = () => [...grid.children].map(card => card.dataset.sortId).filter(id => publishedIds.has(id));
    const shared = Array.isArray(data.settings.toolOrder) ? data.settings.toolOrder : original;
    apply(shared);
    let savedOrder = getOrder();
    let token;

    const group = element('div');
    group.className = 'pd-disciplines';
    const makeButton = label => {
      const button = element('button', label);
      button.type = 'button';
      group.append(button);
      return button;
    };
    const edit = makeButton('Изменить порядок карточек');
    const save = makeButton('Сохранить порядок');
    const cancel = makeButton('Отмена');
    const status = element('p');
    status.setAttribute('role', 'status');
    status.hidden = true;
    const announce = message => {
      status.hidden = !message;
      status.textContent = message;
    };
    const editing = active => {
      grid.dataset.orderEditing = String(active);
      group.dataset.orderEditing = String(active);
      for (const handle of handles) {
        const card = handle.closest('[data-sort-id]');
        handle.disabled = !active || !publishedIds.has(card.dataset.sortId);
      }
      edit.hidden = active;
      save.hidden = cancel.hidden = !active;
      save.disabled = true;
      controls.inert = filters.inert = active;
      for (const tags of grid.querySelectorAll('.pd-tool-links')) tags.inert = active;
    };
    editing(false);
    edit.disabled = !data.available;
    toolbar.append(group);
    toolbar.after(status);
    grid.addEventListener('design-order-change', () => {
      save.disabled = getOrder().join('|') === savedOrder.join('|');
    });

    const login = element('dialog');
    login.className = 'pd-order-login';
    const form = element('form');
    const heading = element('h2', 'Вход администратора');
    const error = element('p');
    error.setAttribute('role', 'status');
    const addField = (label, name, type, autocomplete) => {
      const row = element('label', label);
      const input = element('input');
      Object.assign(input, {name, type, autocomplete, required: true});
      row.append(input);
      form.append(row);
    };
    form.append(heading);
    addField('Почта', 'email', 'email', 'username');
    addField('Пароль', 'password', 'password', 'current-password');
    const signIn = element('button', 'Войти');
    signIn.type = 'submit';
    const close = element('button', 'Отмена');
    close.type = 'button';
    close.onclick = () => login.close();
    form.append(error, signIn, close);
    login.append(form);
    toolbar.append(login);

    edit.onclick = () => {
      error.textContent = '';
      login.showModal();
    };
    login.addEventListener('close', () => form.reset());
    form.onsubmit = async event => {
      event.preventDefault();
      signIn.disabled = close.disabled = true;
      try {
        const session = await api('/auth/v1/token?grant_type=password', null, Object.fromEntries(new FormData(form)));
        await api('/rest/v1/rpc/platform_check_design_admin', session.access_token, {});
        if (!login.open || !grid.isConnected) return;
        token = session.access_token;
        login.close();
        clearFilter();
        editing(true);
        announce('Перетащите карточки за ручки или перемещайте их стрелками с клавиатуры.');
        grid.querySelector('[data-drag-handle]:enabled')?.focus();
      } catch {
        error.textContent = 'Проверьте почту, пароль и права администратора.';
      } finally {
        signIn.disabled = close.disabled = false;
      }
    };
    cancel.onclick = () => {
      apply(savedOrder);
      editing(false);
      announce('');
      edit.focus();
    };
    save.onclick = async () => {
      const ids = getOrder();
      save.disabled = cancel.disabled = true;
      grid.inert = true;
      try {
        const settings = {...data.settings, toolOrder: ids};
        data.revision = await api('/rest/v1/rpc/platform_save_design_catalog', token, {
          expected_revision: data.revision, new_settings: settings
        });
        data.settings.toolOrder = ids;
        savedOrder = ids;
        editing(false);
        announce('Порядок сохранён для всех пользователей.');
        edit.focus();
      } catch (error) {
        announce(error.message === '409'
          ? 'Каталог обновил другой администратор. Обновите страницу перед сохранением.'
          : 'Сохранить порядок не удалось. Повторите попытку или отмените изменения.');
        save.disabled = error.message === '409';
      } finally {
        cancel.disabled = false;
        grid.inert = false;
      }
    };
  };
  const mountCatalog = async target => {
    const data = await load();
    if (!target.isConnected) return;
    const cards = [...target.parentElement.querySelectorAll('.rubric-material-card')];
    const live = element('div');
    live.setAttribute('aria-live', 'polite');
    const {controls, search, select, update} = picker(data, (items, id) => {
      const visible = new Set(items.map(tool => tool.id));
      const published = new Set(data.tools.map(tool => tool.id));
      for (const card of cards) {
        const unlisted = !published.has(card.dataset.sortId);
        card.classList.toggle('pd-filtered', !visible.has(card.dataset.sortId) && !(unlisted && !id && !controls.querySelector('input').value.trim()));
      }
      live.textContent = cards.some(card => !card.classList.contains('pd-filtered')) ? '' : search.value.trim() ? 'По вашему запросу ничего не найдено' : 'В этой дисциплине пока нет инструментов';
      const url = new URL(location.href);
      if (id) url.searchParams.set('discipline', id);
      else url.searchParams.delete('discipline');
      if (url.href !== location.href) history.replaceState(history.state, '', url);
    }, new URLSearchParams(location.search).get('discipline'));
    for (const card of cards) {
      const tags = element('div');
      tags.className = 'pd-tool-links';
      for (const id of data.settings.assignments[card.dataset.sortId] || []) {
        const item = data.settings.disciplines.find(discipline => discipline.id === id && !discipline.archived);
        if (!item) continue;
        const tag = element('button', item.short || item.name);
        tag.type = 'button';
        tag.onclick = event => {
          event.stopPropagation();
          select.value = id;
          select.dispatchEvent(new Event('change'));
        };
        tag.onkeydown = event => event.stopPropagation();
        tags.append(tag);
      }
      if (tags.childElementCount) card.querySelector('.tool-card-top')?.after(tags);
    }
    const admin = element('a', 'Настроить дисциплины');
    admin.className = 'pd-settings';
    admin.href = '/design-tools/admin.html';
    const chips = element('div');
    chips.className = 'pd-disciplines pd-catalog-filters';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Дисциплины');
    const syncChips = () => {
      for (const [index, chip] of Array.from(chips.children).entries()) {
        chip.setAttribute('aria-pressed', String(select.options[index].selected));
      }
    };
    for (const option of select.options) {
      const item = data.settings.disciplines.find(discipline => discipline.id === option.value);
      const chip = element('button', item?.short || item?.name || 'Все');
      chip.type = 'button';
      chip.title = item?.name || 'Все дисциплины';
      chip.onclick = () => {
        select.value = option.value;
        select.dispatchEvent(new Event('change'));
      };
      chips.append(chip);
    }
    select.addEventListener('change', syncChips);
    syncChips();
    const toolbar = element('div');
    toolbar.className = 'pd-catalog-toolbar';
    toolbar.append(chips, admin);
    target.append(controls, toolbar, live);
    orderControls(data, target.parentElement.querySelector('[data-shared-card-order]'), cards, toolbar, controls, chips, () => {
      search.value = '';
      select.value = '';
      select.dispatchEvent(new Event('change'));
    });
    update();
  };
  window.platformDesignCatalog = {api, load, name, element};
  const legacy = document.querySelector('nav.pf-tabs, nav.tool-strip[aria-label="Инструменты ПЛАТФОРМЫ"]')
    || (location.pathname === '/meta/' ? document.querySelector('nav.nav[aria-label="Инструменты"]') : null);
  const launcher = document.querySelector('.pd-launch');
  if (legacy && launcher) mountTool(legacy, launcher);
  const mount = () => {
    const target = document.querySelector('[data-design-catalog]:not([data-mounted])');
    if (!target) return;
    target.dataset.mounted = 'true';
    mountCatalog(target).catch(error => console.warn('Каталог инструментов:', error));
  };
  if (document.body.dataset.platformDesignRoot === 'true') {
    new MutationObserver(mount).observe(document.body, {childList: true, subtree: true});
    mount();
  }
})();
