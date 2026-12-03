(async () => {
  const {api, load, name, element} = window.platformDesignCatalog;
  const status = document.querySelector('#status');
  const login = document.querySelector('#login');
  const editor = document.querySelector('#editor');
  const discipline = document.querySelector('#discipline');
  const assignment = document.querySelector('#assignment');
  const publish = document.querySelector('#publish');
  const access = document.querySelector('#access-code');
  await new Promise(resolve => {
    access.addEventListener('submit', event => {
      event.preventDefault();
      if (access.elements.code.value !== '1111') {
        status.textContent = 'Неверный код доступа.';
        access.elements.code.select();
        return;
      }
      access.reset();
      access.hidden = true;
      status.textContent = 'Загрузка каталога…';
      resolve();
    });
  });
  let data;
  try {
    data = await load();
  } catch {
    status.textContent = 'Каталог не загрузился.';
    return;
  }
  if (!data.available) {
    status.textContent = 'Хранилище дисциплин недоступно. Проверьте подключение и миграцию базы.';
    return;
  }
  const {settings, tools} = data;
  let token;
  const fields = discipline.elements;
  const assign = assignment.elements;
  const showDiscipline = () => {
    const item = settings.disciplines.find(entry => entry.id === fields.id.value);
    fields.title.value = item?.name || '';
    fields.short.value = item?.short || '';
    fields.position.value = item ? settings.disciplines.indexOf(item) + 1 : settings.disciplines.length + 1;
    fields.archived.checked = !!item?.archived;
    fields.archived.disabled = !item;
  };
  const fillDisciplines = id => {
    fields.id.replaceChildren(new Option('Добавить дисциплину', ''));
    for (const item of settings.disciplines) {
      fields.id.add(new Option(item.name + (item.archived ? ' · архив' : ''), item.id));
    }
    fields.id.value = id;
    fields.position.max = settings.disciplines.length + 1;
    showDiscipline();
  };
  const updatePrimary = preferred => {
    const checked = [...assignment.querySelectorAll('input:checked')].map(input => input.value);
    assign.primary.replaceChildren(...settings.disciplines.filter(item => checked.includes(item.id))
      .map(item => new Option(item.name, item.id)));
    if (checked.includes(preferred)) assign.primary.value = preferred;
  };
  const showAssignment = () => {
    const group = assignment.querySelector('fieldset');
    const tags = settings.assignments[assign.tool.value] || [];
    group.replaceChildren(element('legend', 'Дисциплины инструмента'));
    for (const item of settings.disciplines.filter(entry => !entry.archived)) {
      const input = element('input');
      input.type = 'checkbox';
      input.value = item.id;
      input.checked = tags.includes(item.id);
      input.onchange = () => updatePrimary(assign.primary.value);
      const label = element('label');
      label.append(input, item.name);
      group.append(label);
    }
    updatePrimary(tags[0]);
  };
  fields.id.onchange = showDiscipline;
  assign.tool.onchange = showAssignment;
  discipline.onsubmit = event => {
    event.preventDefault();
    const id = fields.id.value || crypto.randomUUID();
    const title = fields.title.value.trim();
    if (!title || settings.disciplines.some(item => item.id !== id && item.name.toLowerCase() === title.toLowerCase())) {
      status.textContent = 'Укажите уникальное название дисциплины.';
      return;
    }
    if (fields.archived.checked && Object.values(settings.assignments).some(tags => tags[0] === id)) {
      status.textContent = 'Сначала назначьте другую основную дисциплину инструментам, где эта дисциплина основная.';
      return;
    }
    const item = {id, name: title, short: fields.short.value.trim(), archived: fields.archived.checked};
    settings.disciplines = settings.disciplines.filter(entry => entry.id !== id);
    settings.disciplines.splice(Number(fields.position.value) - 1, 0, item);
    fillDisciplines(id);
    showAssignment();
    status.textContent = 'Изменение в черновике. Нажмите «Сохранить на сайте».';
  };
  assignment.onsubmit = event => {
    event.preventDefault();
    const tags = [...assignment.querySelectorAll('input:checked')].map(input => input.value);
    const previous = settings.assignments[assign.tool.value] || [];
    const archived = previous.filter(id => settings.disciplines.some(item => item.id === id && item.archived));
    settings.assignments[assign.tool.value] = [assign.primary.value, ...tags.filter(id => id !== assign.primary.value), ...archived];
    status.textContent = 'Назначения в черновике. Нажмите «Сохранить на сайте».';
  };
  login.hidden = false;
  status.textContent = 'Войдите с учётной записью администратора инструментов.';
  login.onsubmit = async event => {
    event.preventDefault();
    const button = login.querySelector('button');
    button.disabled = true;
    try {
      const credentials = Object.fromEntries(new FormData(login));
      const session = await api('/auth/v1/token?grant_type=password', null, credentials);
      token = session.access_token;
      await api('/rest/v1/rpc/platform_check_design_admin', token, {});
      login.reset();
      login.hidden = true;
      editor.hidden = false;
      fillDisciplines('');
      assign.tool.replaceChildren(...tools.map(tool => new Option(name(tool), tool.id)));
      showAssignment();
      status.textContent = 'Вы вошли как администратор.';
    } catch {
      status.textContent = 'Вход не выполнен. Проверьте данные и права администратора.';
    } finally {
      button.disabled = false;
    }
  };
  publish.onclick = async () => {
    publish.disabled = true;
    editor.inert = true;
    try {
      data.revision = await api('/rest/v1/rpc/platform_save_design_catalog', token, {
        expected_revision: data.revision, new_settings: settings
      });
      status.textContent = 'Изменения опубликованы. Каталог подхватит их при следующем открытии страницы.';
    } catch (error) {
      status.textContent = error.message === '409'
        ? 'Каталог уже обновил другой администратор. Перезагрузите страницу и повторите правку.'
        : 'Сохранение не выполнено. Проверьте подключение и права.';
    } finally {
      editor.inert = false;
      publish.disabled = false;
    }
  };
})();
