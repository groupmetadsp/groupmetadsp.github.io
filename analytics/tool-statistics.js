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
    return response.json();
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
  login.addEventListener('submit', async event => {
    event.preventDefault();
    const button = login.querySelector('button');
    button.disabled = true;
    status.textContent = 'Проверяем доступ…';
    try {
      const credentials = Object.fromEntries(new FormData(login));
      const session = await api('/auth/v1/token?grant_type=password', credentials);
      const [result, rubrics] = await Promise.all([
        api('/rest/v1/rpc/platform_tool_report', {}, session.access_token),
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
      login.hidden = true;
      $('dashboard').hidden = false;
      status.textContent = '';
    } catch (error) {
      status.textContent = error.status === 403 ? 'Доступ открыт только администраторам.' :
        error.status === 400 || error.status === 401 ? 'Проверьте почту и пароль.' : 'Не удалось загрузить статистику. Попробуйте ещё раз.';
    } finally {
      login.elements.password.value = '';
      button.disabled = false;
    }
  });
  $('logout').onclick = () => {
    report = null;
    activeTool = null;
    for (const id of ['rows', 'detail-rows', 'coverage', 'chart', 'detail-title']) $(id).replaceChildren();
    $('dashboard').hidden = true;
    login.reset();
    login.hidden = false;
    login.elements.email.focus();
  };
  for (const id of ['period', 'group', 'sort']) $(id).onchange = render;
  $('chart-kind').onchange = chart;
})();
