'use strict';

const byId = id => document.getElementById(id);
const topic = id => course.find(item => item.id === id);
const key = 'calculus-10-progress-v1';
let state = { active: null, records: {}, trail: [] };
try {
  const previous = JSON.parse(localStorage.getItem(key));
  if (previous?.records && Array.isArray(previous.trail)) state = previous;
} catch {}

function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
}

function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text?.includes('$')) setMathText(item, text);
  else if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function button(text, action, className) {
  const item = element('button', text, className);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function show(target) {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
}

function choices(container, prompt, answers, onAnswer) {
  const question = element('h3', prompt);
  const options = element('div', '', 'choices');
  const feedback = element('p', '', 'feedback');
  feedback.setAttribute('role', 'status');
  const order = answers.map((answer, index) => ({ answer, index }));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const { answer, index } of order) {
    options.append(button(answer[0], event => {
      for (const option of options.children) option.setAttribute('aria-pressed', String(option === event.currentTarget));
      setMathText(feedback, answer[1] || 'Верно.');
      onAnswer(index, feedback);
    }));
    options.lastChild.setAttribute('aria-pressed', 'false');
  }
  container.replaceChildren(question, options, feedback);
}

function canvasContext(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return null;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  context.scale(ratio, ratio);
  return { context, width, height };
}

function makeLab(container, mode, id) {
  const normal = mode === 'normal';
  const trig = mode === 'trig';
  const secant = mode !== 'increment';
  const title = element('h3', trig ? 'Как меняется наклон синуса' : normal ? 'Касательная и перпендикулярная нормаль' : secant ? 'От секущей к касательной' : 'Приращение на графике');
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const label = element('label', 'Шаг $\\Delta x$');
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: '-1.5', max: '1.25', step: '.05', value: '1', id });
  const base = document.createElement('input');
  Object.assign(base, { type: 'range', min: '-1', max: '1', step: '.05', value: '1', id: id + '-base' });
  const baseLabel = element('label', trig ? 'Точка $x_0$ на графике $f(x)=\\sin x$' : 'Точка $x_0$ на графике $f(x)=x^2$');
  if (trig) {
    Object.assign(base, { min: '-2', max: '2' });
    Object.assign(slider, { min: '-.85', max: '.85' });
  }
  baseLabel.htmlFor = base.id;
  label.htmlFor = id;
  const metrics = element('output', '', 'metrics');
  metrics.htmlFor = id;
  metrics.setAttribute('aria-live', 'off');
  const animate = button(normal ? 'Провести через вершину' : secant ? 'Сблизить точки' : 'Показать приращение', () => {
    cancelAnimationFrame(frame);
    const target = normal ? base : slider;
    const end = normal || !secant ? 1 : 0;
    if (Number(target.value) === end) target.value = normal ? '-1' : secant ? '1' : '0';
    const from = Number(target.value);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      target.value = String(end);
      draw();
      return;
    }
    const start = performance.now();
    function step(time) {
      const progress = Math.min(1, (time - start) / (normal ? 1700 : 1000));
      target.value = String(end + (from - end) * (1 - progress) ** 2);
      draw();
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  });
  let frame = 0;
  const observer = new ResizeObserver(draw);
  const controls = element('div', '', 'lab-controls');
  const first = element('div');
  first.append(baseLabel, base);
  const second = element('div');
  second.append(label, slider);
  controls.append(first, second);
  container.replaceChildren(title, canvas, controls, metrics);
  container.append(animate);
  if (normal) {
    slider.value = '0';
    second.hidden = true;
    container.append(element('p', 'Голубая линия — нормаль, золотая — касательная. Передвинь точку через вершину параболы.', 'muted'));
  } else container.append(element('p', secant
    ? 'Бирюзовый — график функции. Золотой пунктир — секущая. При нулевом шаге появляется касательная.'
    : 'Пунктир показывает шаг вправо или влево и вертикальное приращение.', 'muted graph-caption'));
  observer.observe(canvas);
  slider.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    draw();
  });
  base.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    draw();
  });
  const f = trig ? Math.sin : x => x ** 2;

  function draw() {
    const h = Number(slider.value);
    const a = Number(base.value);
    const y0 = f(a);
    const delta = f(a + h) - y0;
    const slope = h ? delta / h : trig ? Math.cos(a) : 2 * a;
    metrics.textContent = `x₀ = ${a.toFixed(2)} · Δx = ${h.toFixed(2)} · Δy = ${delta.toFixed(2)}${secant ? ` · наклон ${h ? 'секущей' : 'касательной'} = ${slope.toFixed(2)}` : ''}`;
    slider.setAttribute('aria-valuetext', metrics.textContent);
    const plot = canvasContext(canvas);
    if (!plot) return;
    const { context: ctx, width, height } = plot;
    const unit = Math.min(width / 5.8, height / 7.4);
    const X = x => normal ? width / 2 + x * unit : (x + 2.9) * width / 5.8;
    const Y = y => normal ? height / 2 + (2.7 - y) * unit : trig ? (2.2 - y) * height / 4.4 : (6.4 - y) * height / 7.4;
    const line = (points, color, weight = 1, dash = []) => {
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      points.forEach(([x, y], index) => index ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)));
      ctx.stroke();
    };
    ctx.fillStyle = '#09121d';
    ctx.fillRect(0, 0, width, height);
    for (let i = -2; i <= 2; i++) line([[i,-1],[i,6.4]], '#263848');
    for (let i = 0; i <= 6; i++) line([[-2.9,i],[2.9,i]], '#263848');
    line([[-2.9,0],[2.9,0]], '#647e8b');
    line([[0,-1],[0,6.4]], '#647e8b');
    ctx.fillStyle = '#c6d6e8';
    ctx.font = '12px system-ui';
    ctx.fillText('x', Math.min(width - 14, X(2.9) - 10), Math.max(13, Y(0) - 7));
    ctx.fillText('y', X(0) + 7, 15);
    line(Array.from({length: 101}, (_, i) => {
      const x = i * .058 - 2.9;
      return [x,f(x)];
    }), '#6de8df', 3);
    if (secant) line([[-2.9,y0 + (-2.9-a)*slope],[2.9,y0 + (2.9-a)*slope]], '#ffd294', 2, h ? [6,5] : []);
    else line([[a,y0],[a+h,y0],[a+h,y0+delta]], '#ffd294', 2, [6,5]);
    if (normal) line([[a + 12 * slope,y0 - 12],[a - 12 * slope,y0 + 12]], '#86b3ff', 2);
    for (const [x,y] of [[a,y0],[a+h,y0+delta]]) {
      ctx.beginPath();
      ctx.fillStyle = '#ffd294';
      ctx.arc(X(x), Y(y), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  draw();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

function appendFormulaLessons(container, keys) {
  const cleanups = [];
  for (const key of keys) {
    for (const [index, item] of formulaLessons[key].entries()) {
      const card = element('details', '', 'formula-lesson');
      const heading = element('summary');
      heading.append(element('strong', item.name), element('span', item.formula, 'formula-heading'));
      const steps = element('ol', '', 'proof-steps');
      steps.append(...item.proof.map(step => element('li', step)));
      const visual = element('div', '', 'lab formula-graph');
      card.append(heading, element('h4', 'Откуда берётся формула'), steps);
      const proofVisual = element('div', '', 'lab formula-graph');
      if (item.proofVisual) card.append(proofVisual);
      card.append(element('h4', 'Разобранный пример'), element('p', item.example), visual);
      const extraVisual = element('div', '', 'lab formula-graph');
      if (item.extra) card.append(element('h4', 'Ещё один пример'), element('p', item.extra.example), extraVisual);
      let disposers = [];
      function clearGraph() {
        disposers.forEach(dispose => dispose());
        disposers = [];
        for (const panel of [visual, proofVisual, extraVisual]) panel.replaceChildren();
      }
      cleanups.push(clearGraph);
      card.addEventListener('toggle', () => {
        if (!card.open) clearGraph();
        else if (!disposers.length && card.isConnected) {
          disposers.push(item.plot ? formulaGraph(visual, item.plot)
            : demonstrations[item.graph] ? makeDemo(visual, item.graph)
              : makeLab(visual, item.graph, 'formula-' + key + '-' + index));
          if (item.proofVisual) disposers.push(makeDemo(proofVisual, proofDemonstrations[item.proofVisual]));
          if (item.extra) disposers.push(formulaGraph(extraVisual, item.extra.plot));
        }
      });
      container.append(card);
    }
  }
  return () => cleanups.forEach(clear => clear());
}

const referenceExamples = byId('formula-explanations');
if (referenceExamples) appendFormulaLessons(referenceExamples, Object.keys(formulaLessons));

const graph = byId('graph');
if (graph) {
  const nodes = new Map();
  let selected = topic(state.active) || course[0];
  let previewId = null;
  const mini = element('div', '', 'map-preview');
  mini.id = 'map-node-preview';
  mini.setAttribute('role', 'tooltip');
  mini.hidden = true;
  document.body.append(mini);
  let disposeLab = () => {};
  let routeOnly = false;
  const visited = id => Boolean(state.records[id]);
  const resume = byId('resume');
  resume.addEventListener('click', () => openLesson(topic(state.active)));
  function setMapMode(personal) {
    routeOnly = personal;
    graph.classList.toggle('personal', personal);
    byId('map-all').setAttribute('aria-pressed', String(!personal));
    byId('map-route').setAttribute('aria-pressed', String(personal));
    drawConnections();
  }
  byId('map-all').addEventListener('click', () => setMapMode(false));
  byId('map-route').addEventListener('click', () => setMapMode(true));
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  graph.append(canvas);
  function hidePreview() {
    if (!previewId) return;
    mini.hidden = true;
    nodes.get(previewId)?.removeAttribute('aria-describedby');
    previewId = null;
    drawConnections();
  }
  function showPreview(item, node) {
    if (previewId === item.id) return;
    hidePreview();
    previewId = item.id;
    mini.replaceChildren(element('strong', item.title), element('p', item.summary),
      element('small', item.goal));
    mini.hidden = false;
    positionPreview();
    node.setAttribute('aria-describedby', mini.id);
    drawConnections();
  }
  function positionPreview() {
    const node = nodes.get(previewId);
    if (!node) return;
    const anchor = node.getBoundingClientRect();
    if (anchor.bottom < 0 || anchor.top > window.innerHeight) {
      hidePreview();
      return;
    }
    const width = mini.offsetWidth;
    const height = mini.offsetHeight;
    const left = Math.min(window.innerWidth - width - 10, Math.max(10, anchor.left + (anchor.width - width) / 2));
    mini.style.left = left + 'px';
    const top = anchor.top >= height + 18 ? anchor.top - height - 8 : anchor.bottom + 8;
    mini.style.top = Math.max(10, Math.min(window.innerHeight - height - 10, top)) + 'px';
  }
  for (const item of course) {
    const node = button(item.title, () => {
      selected = item;
      hidePreview();
      renderSummary();
      if (matchMedia('(max-width:760px)').matches) show(byId('summary-title'));
    }, item.wide ? 'node wide' : 'node');
    node.dataset.topic = item.id;
    node.append(element('small', item.stage, 'node-stage'), element('small', '', 'node-status'));
    node.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showPreview(item, node);
    });
    node.addEventListener('pointerleave', hidePreview);
    node.addEventListener('focus', () => {
      if (node.matches(':focus-visible')) showPreview(item, node);
    });
    node.addEventListener('blur', hidePreview);
    node.addEventListener('keydown', event => { if (event.key === 'Escape') hidePreview(); });
    nodes.set(item.id, node);
    graph.append(node);
  }
  window.addEventListener('scroll', positionPreview, { passive: true });
  window.addEventListener('resize', positionPreview);
  new ResizeObserver(drawConnections).observe(graph);
  function drawConnections() {
    const plot = canvasContext(canvas);
    if (!plot) return;
    const { context: ctx } = plot;
    const bounds = canvas.getBoundingClientRect();
    const horizontal = matchMedia('(min-width:1000px)').matches;
    for (const item of course) {
      const from = nodes.get(item.id).getBoundingClientRect();
      for (const id of item.next) {
        const to = nodes.get(id).getBoundingClientRect();
        const x1 = (horizontal ? from.right : from.left + from.width / 2) - bounds.left;
        const x2 = (horizontal ? to.left : to.left + to.width / 2) - bounds.left;
        const y1 = (horizontal ? from.top + from.height / 2 : from.bottom) - bounds.top;
        const y2 = (horizontal ? to.top + to.height / 2 : to.top) - bounds.top;
        // The direct rules-to-tangent path skirts the intermediate node.
        const bypass = item.id === 'rules' && id === 'tangent';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        if (horizontal) {
          const bend = x1 + (bypass ? 8 : (x2 - x1) / 2);
          const lower = graph.clientHeight - 10;
          ctx.lineTo(bend, y1);
          ctx.lineTo(bend, bypass ? lower : y2);
          if (bypass) {
            ctx.lineTo(x2 - 8, lower);
            ctx.lineTo(x2 - 8, y2);
          }
        } else {
          const side = graph.clientWidth - 7;
          ctx.lineTo(x1, y1 + 8);
          ctx.lineTo(bypass ? side : x2, y1 + 8);
          if (bypass) {
            ctx.lineTo(side, y2 - 8);
            ctx.lineTo(x2, y2 - 8);
          }
        }
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 - (horizontal ? 5 : 3), y2 - (horizontal ? 3 : 5));
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 + (horizontal ? -5 : 3), y2 + (horizontal ? 3 : -5));
        const chosen = state.edges?.includes(`${item.id}/${id}`);
        const nearby = item.id === previewId || id === previewId;
        ctx.strokeStyle = nearby ? '#ffd294' : chosen ? '#82e8fa' : routeOnly ? '#2a3948' : '#607891';
        ctx.lineWidth = nearby || chosen ? 2.5 : 1.25;
        ctx.stroke();
      }
    }
  }

  function renderSummary(item = selected) {
    const record = state.records[item.id];
    const title = element('h3', item.title);
    title.id = 'summary-title';
    title.tabIndex = -1;
    const next = item.next.map(id => topic(id).title).join(' · ');
    const actions = element('div', '', 'actions');
    actions.append(button(record ? 'Открыть тему' : 'Начать здесь', () => openLesson(item), 'primary'),
      button('Ветка разбора', () => openLesson(item, true)));
    const flow = element('ol', '', 'topic-flow');
    for (const [label, status] of [
      ['Объяснение', record ? 'Открыто' : 'Доступно'],
      ['Проверка', record?.correct ? 'Решено' : 'Ожидает'],
      ['Другое объяснение', record?.alternative ? 'Посещено' : 'Доступно'],
      ['Рефлексия', record?.done ? 'Сохранена' : 'Ожидает']
    ]) {
      const step = element('li', label);
      step.append(element('small', status));
      flow.append(step);
    }
    byId('summary').replaceChildren(element('p', item.stage, 'eyebrow'), title,
      element('p', item.goal, 'learning-goal'), element('p', next ? `Дальше · ${next}` : 'Здесь сходятся учебные ветки.', 'muted'),
      flow, actions);
    for (const [id, node] of nodes) node.setAttribute('aria-pressed', String(id === item.id));
  }

  function refresh() {
    let count = 0;
    for (const item of course) {
      const record = state.records[item.id];
      const node = nodes.get(item.id);
      if (record?.done) count++;
      node.dataset.done = String(Boolean(record?.done));
      node.dataset.visited = String(visited(item.id));
      node.lastChild.textContent = (record?.done ? '● Пройдено' : record ? '◇ В работе' : '') + (record?.alternative ? ' · ↳ Разбор' : '');
    }
    byId('progress').textContent = `Пройдено ${count} из ${course.length}`;
    const history = byId('trail');
    history.replaceChildren(...state.trail.map(({ id, action }) => element('li', `${topic(id)?.title || id} · ${action}`)));
    if (!history.children.length) history.append(element('li', 'Здесь появятся выбранные темы и ветки.'));
    resume.hidden = !topic(state.active);
    renderReport();
    renderSummary();
    drawConnections();
  }

  function renderReport() {
    const report = byId('report');
    report.hidden = !state.trail.length && !state.diagnostic;
    if (report.hidden) return;
    const title = element('h3', state.records.tangent?.done ? 'Итог маршрута' : 'Состояние маршрута');
    title.id = 'report-title';
    const grid = element('div', '', 'report-grid');
    const groups = [
      ['Объяснено и проверено', item => state.records[item.id]?.done],
      ['Нужно вернуться', item => !state.records[item.id]?.done && (visited(item.id) || state.diagnostic?.gaps.includes(item.id))],
      ['Можно исследовать', item => !visited(item.id) && !state.diagnostic?.gaps.includes(item.id)]
    ];
    for (const [name, matches] of groups) {
      const group = element('div');
      group.append(element('h4', name));
      const actions = element('div', '', 'actions');
      for (const item of course.filter(matches)) {
        const link = button(item.title, () => openLesson(item));
        actions.append(link);
        const gap = state.records[item.id]?.gap?.trim();
        if (gap) {
          const note = element('small', '', 'report-note');
          note.textContent = gap;
          actions.append(note);
        }
      }
      if (!actions.children.length) actions.append(element('p', 'Пока пусто', 'muted'));
      group.append(actions);
      grid.append(group);
    }
    report.replaceChildren(title, grid);
  }

  function log(item, action) {
    state.trail.push({ id: item.id, action });
    save();
    refresh();
  }

  function openLesson(item, startInBranch = false) {
    disposeLab();
    selected = item;
    state.active = item.id;
    const record = state.records[item.id] ||= { attempts: [] };
    const lesson = byId('lesson');
    const title = element('h2', item.title);
    title.id = 'lesson-title';
    title.tabIndex = -1;
    const explanation = element('p', item.concept);
    const theory = element('details', '', 'theory');
    theory.append(element('summary', 'Теория и формулы'), element('p', item.theory));
    if (['rules', 'elementary', 'chain'].includes(item.id)) theory.append(derivativeTable());
    if (item.id === 'elementary') theory.open = true;
    const visualSlot = element('div');
    const lab = element('div', '', 'lab explanation-graph');
    const worked = element('section', '', 'worked-example');
    const solutionSteps = element('ol', '', 'solution-steps');
    worked.append(element('h3', 'Эталонная задача'), element('p', item.worked[0]), solutionSteps);
    const remaining = item.worked.slice(1);
    const reveal = button('Показать первый шаг', () => {
      solutionSteps.append(element('li', remaining.shift()));
      reveal.textContent = remaining.length ? 'Показать следующий шаг' : 'Решение раскрыто';
      reveal.disabled = !remaining.length;
    });
    worked.append(reveal);
    const alternate = element('section', '', 'branch-panel');
    alternate.hidden = true;
    const altButton = button('Открыть другую ветку объяснения', () => enterBranch());
    function enterBranch(hint) {
      const branchTitle = element('h3', 'Другое объяснение');
      branchTitle.tabIndex = -1;
      alternate.hidden = false;
      quiz.hidden = true;
      alternate.replaceChildren(element('p', 'ВЕТКА РАЗБОРА', 'eyebrow'), branchTitle,
        element('p', hint || '', 'branch-hint'), element('p', item.alternative), lab,
        button('Перейти к повторной проверке', () => {
          visualSlot.append(lab);
          alternate.hidden = true;
          quiz.hidden = false;
          renderQuiz(true);
          show(quiz.querySelector('h3'));
        }, 'primary'));
      if (!record.alternative) {
        record.alternative = true;
        log(item, 'другое объяснение');
      }
      show(branchTitle);
    }
    const quiz = element('section');
    const reflection = element('section');
    const outcome = element('section');
    lesson.hidden = false;
    lesson.replaceChildren(element('p', item.stage, 'eyebrow'), title,
      element('p', item.goal, 'learning-goal'), explanation, visualSlot, theory, altButton, alternate);
    const formulas = element('section', '', 'formula-lessons');
    formulas.append(element('h3', 'Выводы формул и примеры'));
    const clearFormulas = appendFormulaLessons(formulas, [item.id]);
    let clearLab = () => {};
    if (item.lab || demonstrations[item.id]) {
      visualSlot.append(lab);
      clearLab = demonstrations[item.id] ? makeDemo(lab, item.id) : makeLab(lab, item.lab, 'lesson-step');
    }
    disposeLab = () => { clearLab(); clearFormulas(); };
    lesson.append(formulas, worked, quiz, reflection, outcome);
    log(item, 'открыта тема');
    if (record.correct) showReflection();
    if (record.done) showOutcome();
    show(title);

    function renderQuiz(retry = false) {
      const usePractice = retry && (!item.retry || record.attempts.filter(attempt => attempt.retry).length % 2 === 0);
      const answers = retry ? (usePractice ? item.options : item.retry.answers) : item.answers;
      choices(quiz, retry ? (usePractice ? item.practice : item.retry.question) : item.question, answers, (index, feedback) => {
        record.attempts.push({ retry, index });
        if (index === 0) {
          record.correct = true;
          log(item, 'задача решена');
          showReflection();
          feedback.append(document.createElement('br'), button('К рефлексии', () => show(reflection.querySelector('h3'))));
        } else {
          const hint = answers[index][1];
          log(item, hint);
          feedback.append(document.createElement('br'), button('Разобрать ошибку и попробовать другую задачу', () => {
            enterBranch(hint);
          }));
        }
      });
      quiz.querySelector('h3').tabIndex = -1;
    }

    function showReflection() {
      if (reflection.children.length) return;
      const heading = element('h3', 'Рефлексия по Фейнману');
      heading.tabIndex = -1;
      const label = element('label', item.reflection);
      label.htmlFor = 'reflection-text';
      const input = element('textarea');
      input.id = 'reflection-text';
      input.required = true;
      input.value = record.draft ?? record.reflection ?? '';
      input.addEventListener('input', () => {
        record.draft = input.value;
        save();
      });
      const checklist = element('label', '', 'check');
      const check = element('input');
      check.type = 'checkbox';
      check.required = true;
      check.checked = Boolean(record.done);
      checklist.append(check, 'Я объяснил идею своими словами и проверил объяснение на примере.');
      const unclear = element('label', 'Что ещё требует объяснения?');
      const note = element('textarea');
      note.id = 'reflection-gap';
      unclear.htmlFor = note.id;
      note.value = record.gap || '';
      note.addEventListener('input', () => {
        record.gap = note.value;
        save();
      });
      const form = element('form');
      const submit = element('button', 'Сохранить объяснение и завершить тему', 'primary');
      form.append(label, input, unclear, note, checklist, submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (!input.value.trim()) {
          input.focus();
          return;
        }
        record.reflection = input.value.trim();
        const wasDone = record.done;
        record.done = true;
        if (wasDone) save();
        else log(item, 'рефлексия сохранена · тема пройдена');
        showOutcome();
        show(outcome.querySelector('h3'));
      });
      reflection.append(heading, form);
    }

    function showOutcome() {
      const heading = element('h3', item.next.length ? 'Тема пройдена' : 'Маршрут дошёл до общей цели');
      heading.tabIndex = -1;
      outcome.replaceChildren(heading);
      const actions = element('div', '', 'actions');
      for (const id of item.next) actions.append(button(topic(id).title, () => {
        const edges = state.edges ||= [];
        const edge = `${item.id}/${id}`;
        if (!edges.includes(edge)) edges.push(edge);
        openLesson(topic(id));
      }));
      actions.append(button('Посмотреть маршрут на карте', () => {
        byId('history').open = true;
        setMapMode(true);
        show(byId('map-title'));
      }, 'primary'));
      outcome.append(actions);
    }
    renderQuiz(record.attempts.some(attempt => attempt.index !== 0) && !record.correct);
    if (startInBranch) enterBranch();
  }

  const guide = byId('guide');
  const guideContent = byId('guide-content');
  byId('guide-open').addEventListener('click', () => {
    guideContent.replaceChildren(element('p', 'Привет! Я помогу подобрать старт по четырём коротким вопросам. Любую тему можно открыть с карты.'));
    guideContent.append(button('Подобрать старт', () => assess(0, []), 'primary'),
      button('Выбрать на карте', () => {
        guide.close();
        setTimeout(() => show(byId('map-title')), 0);
      }));
    guide.showModal();
  });

  function assess(index, gaps) {
    const step = placement[index];
    if (!step) {
      const recommended = topic(gaps[0] || 'tangent');
      state.diagnostic = { gaps, recommended: recommended.id };
      save();
      refresh();
      const why = gaps.length ? 'Вот темы, которые стоит повторить. Можно выбрать любую из них.' : 'Базовые вопросы пройдены. Попробуй применить производную к уравнению прямой.';
      guideContent.replaceChildren(element('h3', recommended.title), element('p', why),
        button('Начать рекомендованную тему', () => {
          guide.close();
          setTimeout(() => openLesson(recommended), 0);
        }, 'primary'), button('Выбрать на карте', () => {
          selected = recommended;
          renderSummary();
          guide.close();
          setTimeout(() => show(byId('map-title')), 0);
        }));
      if (gaps.length) {
        const links = element('div', '', 'choices');
        for (const id of gaps) links.append(button(topic(id).title, () => {
          guide.close();
          setTimeout(() => openLesson(topic(id), true), 0);
        }));
        guideContent.append(links);
      }
      guideContent.querySelector('button').focus();
      return;
    }
    choices(guideContent, step.question, step.answers.map(answer => [answer, '']), answer => {
      if (answer !== 0) gaps.push(step.topic);
      assess(index + 1, gaps);
    });
    guideContent.prepend(element('p', `Вопрос ${index + 1} из ${placement.length}`, 'muted'));
    guideContent.querySelector('button').focus();
  }

  makeLab(byId('lab'), 'secant', 'hero-step');
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', event => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--pointer-x', (event.clientX - bounds.left) + 'px');
    hero.style.setProperty('--pointer-y', (event.clientY - bounds.top) + 'px');
  });
  refresh();
}

const trainer = byId('trainer');
if (trainer) {
  const label = element('label', 'Тема ');
  const select = element('select');
  for (const item of course) select.add(new Option(item.title, item.id));
  const exercise = element('div');
  const levelLabel = element('label', 'Задание ');
  const level = element('select');
  levelLabel.append(level);
  label.append(select);
  const controls = element('div', '', 'trainer-controls');
  controls.append(label, levelLabel);
  trainer.append(controls, exercise);
  function updateLevels() {
    const item = topic(select.value);
    level.replaceChildren(new Option('Разминка', 'warmup'));
    if (practiceBank[item.id]) level.add(new Option('Авторская задача с разбором', 'practice'));
    for (const [index, entry] of (sourceExercises[item.id] || []).entries()) {
      level.add(new Option(entry[5].split(' (PDF')[0], String(index)));
    }
    level.value = sourceExercises[item.id]?.length ? '0' : practiceBank[item.id] ? 'practice' : 'warmup';
    renderExercise();
  }
  function renderExercise() {
    const item = topic(select.value);
    const entry = sourceExercises[item.id]?.[level.value];
    const task = entry ? {
      question: entry[0], answers: [[entry[1], ''], [entry[2], 'Перепроверь вычисление.'], [entry[3], 'Сверь формулу и подстановку.']],
      solution: entry[4], source: entry[5]
    } : level.value === 'practice' ? practiceBank[item.id] : null;
    choices(exercise, task?.question || item.practice, task?.answers || item.options, () => {});
    if (task) {
      const solution = element('details', '', 'solution');
      solution.append(element('summary', 'Показать решение'), element('p', task.solution));
      if (task.source) exercise.prepend(element('p', task.source, 'exercise-source'));
      exercise.append(solution);
    }
  }
  select.addEventListener('change', updateLevels);
  level.addEventListener('change', renderExercise);
  updateLevels();
}
