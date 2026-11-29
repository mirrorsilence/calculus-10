'use strict';

const demonstrations = {
  inverse: {
    title: 'Наклоны при отражении',
    control: 'Точка на положительной ветви параболы',
    from: 0.5, to: 2,
    describe: x => 'В точке $x=' + decimal(x) + '$ наклон параболы $2x=' + decimal(2 * x) + '$. В соответствующей точке $y=x^2=' + decimal(x ** 2) + '$ наклон корня равен $1/(2x)\\approx' + decimal(1 / (2 * x)) + '$.',
    bars: x => [['Наклон параболы', 2 * x, 4], ['Наклон корня', 1 / (2 * x), 4]]
  },
  motion: {
    title: 'Скорость по движению точки',
    control: 'Время в секундах',
    from: 0, to: 3,
    describe: t => 'При $t=' + decimal(t) + '$ с точка находится на отметке $s=' + decimal(t ** 2) + '$ м. Скорость $v=2t=' + decimal(2 * t) + '$ м/с.',
    bars: t => [['Координата · м', t ** 2, 9], ['Скорость · м/с', 2 * t, 6]]
  },
  rules: {
    title: 'Как меняется площадь квадрата',
    control: 'Добавка к стороне квадрата',
    from: 0, to: 1.5,
    describe: h => 'Сторона растёт от $2$ до $2+h$. Две полосы дают $4h$, угол даёт $h^2$. При $h=' + decimal(h) + '$ площадь выросла на $' + decimal(4 * h + h ** 2) + '$.',
    square: true
  },
  chain: {
    title: 'Два изменения подряд',
    control: 'Входное значение x',
    from: 0, to: 2,
    describe: x => 'При $x=' + decimal(x) + '$ сначала получаем $u=2x=' + decimal(2 * x) + '$, затем $y=u^2=' + decimal(4 * x ** 2) + '$. Скорости перемножаются: $2\\cdot 2u=' + decimal(8 * x) + '$.',
    bars: x => [['Вход x', x, 2], ['Внутренняя функция u', 2 * x, 4], ['Результат y', 4 * x ** 2, 16]]
  }
};

function decimal(number) {
  return Number(number.toFixed(2)).toString().replace('.', '{,}');
}

function makeDemo(container, id) {
  const demo = demonstrations[id];
  const title = element('h3', demo.title);
  const visual = element('div', '', 'demo-visual');
  visual.setAttribute('aria-hidden', 'true');
  const description = element('output', '', 'demo-caption');
  const control = element('label', demo.control);
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: demo.from, max: demo.to, step: '.01', value: demo.from });
  control.append(slider);
  let frame = 0;
  let previous = -1;
  const play = button('Запустить', () => {
    if (frame) {
      stop();
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      slider.value = demo.to;
      draw();
      return;
    }
    if (Number(slider.value) === demo.to) slider.value = demo.from;
    const from = Number(slider.value);
    const start = performance.now();
    play.textContent = 'Пауза';
    function step(now) {
      const progress = Math.min(1, (now - start) / 2600);
      slider.value = from + (demo.to - from) * progress;
      draw();
      if (progress < 1) frame = requestAnimationFrame(step);
      else stop();
    }
    frame = requestAnimationFrame(step);
  });
  const bars = [];
  if (demo.square) {
    visual.classList.add('square-demo');
    for (let i = 0; i < 4; i++) visual.append(element('span'));
  } else {
    for (const [name] of demo.bars(demo.from)) {
      const row = element('div', '', 'demo-row');
      const rail = element('div', '', 'demo-rail');
      const fill = element('span');
      rail.append(fill);
      row.append(element('span', name), rail);
      visual.append(row);
      bars.push(fill);
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = 'Запустить';
  }
  function draw() {
    const value = Number(slider.value);
    if (demo.square) visual.style.setProperty('--addition', (value / 2) + 'fr');
    else demo.bars(value).forEach(([, current, max], index) => {
      bars[index].style.width = (current / max * 100) + '%';
    });
    // Keep the animation fluid while updating the typeset caption at readable intervals.
    const tick = Math.round(value * 20) / 20;
    if (tick !== previous) setMathText(description, demo.describe(tick));
    previous = tick;
  }
  slider.addEventListener('input', () => { stop(); previous = -1; draw(); });
  container.append(title, visual, control, description, play);
  draw();
  return stop;
}
