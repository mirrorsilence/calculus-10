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
  const secant = mode === 'secant';
  const title = element('h3', secant ? 'От секущей к касательной' : 'Приращение на графике');
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const label = element('label', 'Шаг $\\Delta x$ для $f(x)=x^2$ при $x_0=1$');
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: '-1.5', max: '1.25', step: '.05', value: '1', id });
  label.htmlFor = id;
  const metrics = element('output', '', 'metrics');
  metrics.htmlFor = id;
  metrics.setAttribute('aria-live', 'off');
  const animate = button('Сблизить точки', () => {
    cancelAnimationFrame(frame);
    const from = Number(slider.value);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      slider.value = '0';
      draw();
      return;
    }
    const start = performance.now();
    function step(time) {
      const progress = Math.min(1, (time - start) / 750);
      slider.value = String(from * (1 - progress) ** 2);
      draw();
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  });
  let frame = 0;
  const observer = new ResizeObserver(draw);
  container.replaceChildren(title, canvas, label, slider, metrics);
  if (secant) container.append(animate);
  observer.observe(canvas);
  slider.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    draw();
  });

  function draw() {
    const h = Number(slider.value);
    const delta = (1 + h) ** 2 - 1;
    metrics.textContent = `Δx = ${h.toFixed(2)} · Δy = ${delta.toFixed(2)}${secant ? (h ? ` · наклон секущей = ${(2 + h).toFixed(2)}` : ' · наклон касательной = 2') : ''}`;
    slider.setAttribute('aria-valuetext', metrics.textContent);
    const plot = canvasContext(canvas);
    if (!plot) return;
    const { context: ctx, width, height } = plot;
    const X = x => (x + 2.9) * width / 5.8;
    const Y = y => (6.4 - y) * height / 7.4;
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
    line(Array.from({length: 101}, (_, i) => {
      const x = i * .058 - 2.9;
      return [x,x*x];
    }), '#6de8df', 3);
    if (secant) line([[-2.9,1 - 3.9*(2+h)],[2.9,1 + 1.9*(2+h)]], '#ffd294', 2, h ? [6,5] : []);
    else line([[1,1],[1+h,1],[1+h,1+delta]], '#ffd294', 2, [6,5]);
    for (const [x,y] of [[1,1],[1+h,1+delta]]) {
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

const graph = byId('graph');
if (graph) {
  const nodes = new Map();
  let selected = topic(state.active) || course[0];
  let previewed;
  let ignoreHover = false;
  let disposeLab = () => {};
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  graph.append(canvas);
  for (const item of course) {
    const node = button(item.title, () => {
      selected = item;
      ignoreHover = true;
      renderSummary();
      if (matchMedia('(max-width:760px)').matches) show(byId('summary-title'));
    }, item.wide ? 'node wide' : 'node');
    node.dataset.topic = item.id;
    node.append(element('small'));
    node.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !ignoreHover) renderSummary(item);
    });
    node.addEventListener('focus', () => renderSummary(item));
    nodes.set(item.id, node);
    graph.append(node);
  }
  graph.addEventListener('pointerleave', () => {
    ignoreHover = false;
    if (previewed !== selected) renderSummary();
  });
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
        ctx.strokeStyle = state.records[item.id]?.done ? '#235aa3' : '#7a828b';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }
  }

  function renderSummary(item = selected) {
    previewed = item;
    const record = state.records[item.id];
    const title = element('h3', item.title);
    title.id = 'summary-title';
    title.tabIndex = -1;
    const next = item.next.map(id => topic(id).title).join(' · ');
    byId('summary').replaceChildren(element('p', item.stage, 'eyebrow'), title,
      element('p', item.summary), element('p', next ? `Дальше · ${next}` : 'Здесь сходятся учебные ветки.', 'muted'),
      element('p', record?.alternative ? 'Другая ветка объяснения открыта.' : '', 'branch-status'),
      button(record ? 'Открыть тему' : 'Начать здесь', () => openLesson(item), 'primary'));
    for (const [id, node] of nodes) node.setAttribute('aria-pressed', String(id === item.id));
  }

  function refresh() {
    let count = 0;
    for (const item of course) {
      const record = state.records[item.id];
      const node = nodes.get(item.id);
      if (record?.done) count++;
      node.dataset.done = String(Boolean(record?.done));
      node.lastChild.textContent = record?.done ? '✓ Пройдено' : record?.attempts?.length ? 'Есть попытки' : item.stage;
    }
    byId('progress').textContent = `Пройдено ${count} из ${course.length}`;
    const history = byId('trail');
    history.replaceChildren(...state.trail.map(({ id, action }) => element('li', `${topic(id)?.title || id} · ${action}`)));
    if (!history.children.length) history.append(element('li', 'Здесь появятся выбранные темы и ветки.'));
    renderSummary();
    drawConnections();
  }

  function log(item, action) {
    state.trail.push({ id: item.id, action });
    save();
    refresh();
  }

  function openLesson(item) {
    disposeLab();
    selected = item;
    state.active = item.id;
    const record = state.records[item.id] ||= { attempts: [] };
    const lesson = byId('lesson');
    const title = element('h2', item.title);
    title.id = 'lesson-title';
    title.tabIndex = -1;
    const explanation = element('p', item.concept);
    const alternate = element('div', '', 'feedback');
    const altButton = button('Открыть другую ветку объяснения', () => {
      alternate.replaceChildren(element('h3', 'Другое объяснение'), element('p', item.alternative));
      if (!record.alternative) {
        record.alternative = true;
        log(item, 'другое объяснение');
      }
    });
    alternate.setAttribute('aria-live', 'polite');
    const quiz = element('section');
    const reflection = element('section');
    const outcome = element('section');
    lesson.hidden = false;
    lesson.replaceChildren(element('p', item.stage, 'eyebrow'), title, explanation, altButton, alternate);
    disposeLab = () => {};
    if (item.lab) {
      const lab = element('div', '', 'lab');
      lesson.append(lab);
      disposeLab = makeLab(lab, item.lab, 'lesson-step');
    }
    lesson.append(quiz, reflection, outcome);
    log(item, 'открыта тема');
    if (record.alternative) altButton.click();
    if (record.correct) showReflection();
    if (record.done) showOutcome();
    show(title);

    function renderQuiz(retry = false) {
      choices(quiz, retry ? item.practice : item.question, retry ? item.options : item.answers, (index, feedback) => {
        record.attempts.push({ retry, index });
        if (index === 0) {
          record.correct = true;
          log(item, 'задача решена');
          showReflection();
        } else {
          const hint = (retry ? item.options : item.answers)[index][1];
          log(item, hint);
          feedback.append(document.createElement('br'), button('Разобрать ошибку и попробовать другую задачу', () => {
            altButton.click();
            renderQuiz(true);
            quiz.querySelector('button').focus();
          }));
        }
      });
    }

    function showReflection() {
      if (reflection.children.length) return;
      const heading = element('h3', 'Рефлексия по Фейнману');
      const label = element('label', item.reflection);
      label.htmlFor = 'reflection-text';
      const input = element('textarea');
      input.id = 'reflection-text';
      input.required = true;
      input.value = record.reflection || '';
      const checklist = element('label', '', 'check');
      const check = element('input');
      check.type = 'checkbox';
      check.required = true;
      check.checked = Boolean(record.done);
      checklist.append(check, 'Я объяснил идею своими словами и проверил объяснение на примере.');
      const form = element('form');
      const submit = element('button', 'Сохранить объяснение и завершить тему', 'primary');
      form.append(label, input, checklist, submit);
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
      for (const id of item.next) actions.append(button(topic(id).title, () => openLesson(topic(id))));
      actions.append(button('Посмотреть маршрут на карте', () => {
        byId('history').open = true;
        show(byId('map-title'));
      }, 'primary'));
      outcome.append(actions);
    }
    renderQuiz(record.attempts.some(attempt => attempt.index !== 0) && !record.correct);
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
      const why = gaps.length ? `Стоит повторить: ${gaps.map(id => topic(id).title).join(', ')}.` : 'Базовые вопросы пройдены. Попробуй применить производную к уравнению прямой.';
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
  refresh();
}

const trainer = byId('trainer');
if (trainer) {
  const label = element('label', 'Тема ');
  const select = element('select');
  for (const item of course) select.add(new Option(item.title, item.id));
  const exercise = element('div');
  label.append(select);
  trainer.append(label, exercise);
  function renderExercise() {
    const item = topic(select.value);
    choices(exercise, item.practice, item.options, () => {});
  }
  select.addEventListener('change', renderExercise);
  renderExercise();
}
