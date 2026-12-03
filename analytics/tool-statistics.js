(() => {
  const config = window.platformToolStatisticsConfig;
  const $ = id => document.getElementById(id);
  const status = $('status');
  const login = $('login');
  const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC' });
  const noData = 'Нет данных';
  let catalog;
  let report;
  let activeTool;
  let session;
  const emailKey = 'platform-statistics-email';
  const rememberEmail = $('remember-email');
  const refresh = $('refresh');
  const refreshError = $('refresh-error');
  const updateTime = new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'short', timeStyle: 'medium', timeZone: 'Asia/Novosibirsk'
  });

  function restoreEmail() {
    try {
      const email = localStorage.getItem(emailKey);
      if (!email) return;
      login.elements.email.value = email;
      rememberEmail.checked = true;
    } catch {
      // Login still works if browser storage is unavailable.
    }
  }

  function saveEmail(email) {
    try {
      if (rememberEmail.checked) localStorage.setItem(emailKey, email);
      else localStorage.removeItem(emailKey);
    } catch {
      // The remembered email is optional.
    }
  }

  function showUpdateTime() {
    $('updated').textContent = 'Обновлено ' + updateTime.format(new Date());
    $('since').hidden = !report.reset_at;
    if (report.reset_at) $('since').textContent = 'Статистика с ' + updateTime.format(new Date(report.reset_at));
  }

  async function refreshSession() {
    if (session.expires_at && session.expires_at <= Date.now() / 1000 + 30) {
      session = await api('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
    }
  }

  async function loadReport() {
    await refreshSession();
    return api('/rest/v1/rpc/platform_tool_report', {}, session.access_token);
  }

  function dayAt(offset) {
    const value = new Date(report.today + 'T00:00:00Z');
    value.setUTCDate(value.getUTCDate() + offset);
    return value.toISOString().slice(0, 10);
  }

  const format = value => value == null ? noData : number.format(value);
  const localDay = timestamp => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Novosibirsk' }).format(new Date(timestamp));

  async function api(path, body, token) {
    const response = await fetch(new URL(path, config.url), {
      method: 'POST',
      headers: { apikey: config.publishableKey, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw Object.assign(new Error('API error'), { status: response.status });
    return response.status === 204 ? null : response.json();
  }

  function metrics(tool) {
    const data = tool.stats?.periods[$('period').value];
    return {
      visits: data?.visits,
      visitors: data?.visitors,
      results: tool.stats?.results_since ? data.results : null,
      average: tool.stats?.results_since && data.actors ? data.results / data.actors : null,
      conversion: tool.stats?.results_since && data.visitors ? 100 * data.converted / data.visitors : null
    };
  }

  function cell(row, value) {
    row.insertCell().textContent = value;
  }

  function render() {
    const group = $('group').value;
    const sort = $('sort').value;
    const tools = catalog.filter(tool => !group || tool.group === group).map(tool => ({
      ...tool,
      stats: report.tools.find(item => item.tool_id === tool.id)
    }));
    tools.sort((a, b) => (metrics(b)[sort] ?? -1) - (metrics(a)[sort] ?? -1) || a.name.localeCompare(b.name, 'ru'));
    $('rows').replaceChildren();
    $('empty').hidden = tools.length > 0;
    for (const tool of tools) {
      const row = $('rows').insertRow();
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tool-name';
      button.textContent = tool.name;
      button.onclick = () => openDetail(tool);
      row.insertCell().append(button);
      const { visits, visitors, results, average, conversion } = metrics(tool);
      for (const value of [visits, visitors, results, average]) cell(row, format(value));
      cell(row, conversion == null ? noData : format(conversion) + '%');
    }
  }

  function chart() {
    const panel = $('chart');
    panel.replaceChildren();
    const kind = $('chart-kind').value;
    const stats = activeTool.stats;
    const since = kind === 'visits' ? stats?.visits_since : stats?.results_since;
    if (!since) {
      panel.textContent = noData;
      return;
    }
    const days = Array.from({ length: 30 }, (_, index) => dayAt(index - 29)).filter(day => day >= localDay(since));
    const values = days.map(day => stats.daily[day]?.[kind] ?? 0);
    const peak = Math.max(1, ...values);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 600 100');
    svg.setAttribute('aria-hidden', 'true');
    values.forEach((value, index) => {
      const bar = document.createElementNS(svg.namespaceURI, 'rect');
      const height = Math.max(1, value / peak * 96);
      for (const [key, item] of Object.entries({ x: index * 20, y: 100 - height, width: 15, height, fill: '#c3e39f' })) bar.setAttribute(key, item);
      const title = document.createElementNS(svg.namespaceURI, 'title');
      title.textContent = date.format(new Date(days[index])) + ' — ' + format(value);
      bar.append(title);
      svg.append(bar);
    });
    const dates = document.createElement('p');
    dates.className = 'muted';
    if (days.length) dates.textContent = date.format(new Date(days[0])) + ' — ' + date.format(new Date(days.at(-1)));
    const daily = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Значения по дням';
    const list = document.createElement('ol');
    days.forEach((day, index) => {
      const item = document.createElement('li');
      item.textContent = date.format(new Date(day)) + ' — ' + format(values[index]);
      list.append(item);
    });
    daily.append(summary, list);
    panel.append(svg, dates, daily);
  }

  function openDetail(tool) {
    activeTool = tool;
    const stats = tool.stats;
    $('detail-title').textContent = tool.name;
    $('coverage').textContent = stats?.visits_since ? 'Начало учёта посещений — ' + date.format(new Date(localDay(stats.visits_since))) : 'Учёт посещений не подключён.';
    if (stats?.results_since) $('coverage').textContent += ' · Расчёты с ' + date.format(new Date(localDay(stats.results_since)));
    $('detail-rows').replaceChildren();
    for (const [kind, name, since] of [['visits', 'Посещения', stats?.visits_since], ['results', 'Расчёты / запросы', stats?.results_since]]) {
      const completed = since ? Array.from({ length: 30 }, (_, index) => dayAt(index - 30)).filter(day => day >= localDay(since)) : [];
      const mean = completed.length ? completed.reduce((sum, day) => sum + (stats.daily[day]?.[kind] ?? 0), 0) / completed.length : null;
      const row = $('detail-rows').insertRow();
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = name;
      row.append(label);
      for (const value of [since ? stats.periods.today[kind] : null, mean, since ? stats.periods.month[kind] : null, since ? stats.periods.all[kind] : null]) cell(row, format(value));
    }
    $('chart-kind').value = 'visits';
    chart();
    $('detail').showModal();
  }

  if (!config?.url || !config?.publishableKey) {
    status.textContent = 'Сбор статистики ещё не подключён.';
    return;
  }
  login.hidden = false;
  restoreEmail();
  login.addEventListener('submit', async event => {
    event.preventDefault();
    const button = login.querySelector('button');
    button.disabled = true;
    status.textContent = 'Проверяем доступ…';
    try {
      const credentials = { email: login.elements.email.value.trim(), password: login.elements.password.value };
      session = await api('/auth/v1/token?grant_type=password', credentials);
      const [result, rubrics] = await Promise.all([
        loadReport(),
        fetch('/rubrics.json').then(response => {
          if (!response.ok) throw new Error('Catalog unavailable');
          return response.json();
        })
      ]);
      report = result;
      catalog = rubrics.tools.flatMap(group => group.materials.filter(item => !item.archived).map(item => ({ ...item, group: group.id })));
      $('group').length = 1;
      for (const group of rubrics.tools) $('group').add(new Option(group.name, group.id));
      render();
      saveEmail(credentials.email);
      showUpdateTime();
      login.hidden = true;
      $('dashboard').hidden = false;
      status.textContent = '';
    } catch (error) {
      session = null;
      status.textContent = error.status === 403 ? 'Доступ открыт только администраторам.' :
        error.status === 400 || error.status === 401 ? 'Проверьте почту и пароль.' : 'Не удалось загрузить статистику. Попробуйте ещё раз.';
    } finally {
      login.elements.password.value = '';
      button.disabled = false;
    }
  });
  refresh.onclick = async () => {
    if (!session || refresh.disabled) return;
    const logout = $('logout');
    refresh.disabled = logout.disabled = $('reset').disabled = true;
    refresh.textContent = 'Обновляем…';
    refreshError.hidden = true;
    try {
      report = await loadReport();
      render();
      showUpdateTime();
    } catch (error) {
      refreshError.textContent = [400, 401, 403].includes(error.status)
        ? 'Не удалось подтвердить доступ. Выйдите и войдите снова.'
        : 'Не удалось обновить статистику. Показаны последние загруженные данные.';
      refreshError.hidden = false;
    } finally {
      refresh.textContent = '↻ Обновить';
      refresh.disabled = logout.disabled = $('reset').disabled = false;
    }
  };
  const resetDialog = $('reset-dialog');
  const resetWord = $('reset-word');
  const resetConfirm = $('reset-confirm');
  const resetButton = $('reset');
  const resetNext = $('reset-next');
  resetButton.onclick = () => {
    resetNext.hidden = false;
    $('reset-check').hidden = resetConfirm.hidden = true;
    resetConfirm.disabled = true;
    resetWord.value = '';
    resetDialog.showModal();
  };
  $('reset-cancel').onclick = () => resetDialog.close();
  resetNext.onclick = () => {
    resetNext.hidden = true;
    $('reset-check').hidden = resetConfirm.hidden = false;
    resetWord.focus();
  };
  resetWord.oninput = () => {
    resetConfirm.disabled = resetWord.value.trim() !== 'СБРОСИТЬ';
  };
  resetConfirm.onclick = async () => {
    if (!session || resetButton.disabled || !resetDialog.open || resetNext.hidden === false ||
        resetWord.value.trim() !== 'СБРОСИТЬ') return;
    resetDialog.close();
    const logout = $('logout');
    resetButton.disabled = refresh.disabled = logout.disabled = true;
    resetButton.textContent = 'Сбрасываем…';
    refreshError.hidden = true;
    let resetDone = false;
    try {
      await refreshSession();
      await api('/rest/v1/rpc/platform_tool_reset', {}, session.access_token);
      resetDone = true;
      report = await loadReport();
      render();
      showUpdateTime();
    } catch {
      refreshError.textContent = resetDone
        ? 'Сброс выполнен. Не удалось загрузить свежие данные. Нажми «Обновить».'
        : 'Не удалось подтвердить сброс. Нажми «Обновить», чтобы проверить данные.';
      refreshError.hidden = false;
    } finally {
      resetButton.textContent = 'Сбросить статистику';
      resetButton.disabled = refresh.disabled = logout.disabled = false;
    }
  };
  $('logout').onclick = () => {
    session = null;
    refreshError.hidden = true;
    $('updated').textContent = '';
    $('since').hidden = true;
    report = null;
    activeTool = null;
    for (const id of ['rows', 'detail-rows', 'coverage', 'chart', 'detail-title']) $(id).replaceChildren();
    $('dashboard').hidden = true;
    login.reset();
    restoreEmail();
    login.hidden = false;
    login.elements.email.focus();
  };
  for (const id of ['period', 'group', 'sort']) $(id).onchange = render;
  $('chart-kind').onchange = chart;
})();
