'use strict';

const demonstrations = {
  inverse: {
    title: 'Наклоны при отражении',
    control: 'Точка на положительной ветви параболы',
    from: 0.5, to: 2,
    axes: ['x', 'y', 4, 4], legend: 'Бирюзовый — парабола, золотой — корень. Пунктир — ось отражения.',
    curves: [x => [x, x ** 2], x => [x ** 2, x]], diagonal: true,
    describe: x => 'В точке $x=' + decimal(x) + '$ наклон параболы $2x=' + decimal(2 * x) + '$. В соответствующей точке $y=x^2=' + decimal(x ** 2) + '$ наклон корня равен $1/(2x)\\approx' + decimal(1 / (2 * x)) + '$.',
    bars: x => [['Наклон параболы', 2 * x, 4], ['Наклон корня', 1 / (2 * x), 4]]
  },
  motion: {
    title: 'Скорость по движению точки',
    control: 'Время в секундах',
    from: 0, to: 3,
    axes: ['t, с', 's, м', 3, 9], legend: 'Точка показывает координату. Золотая касательная показывает мгновенную скорость.',
    curves: [t => [t, t ** 2]], tangent: t => [[0, -(t ** 2)], [3, 6 * t - t ** 2]],
    describe: t => 'При $t=' + decimal(t) + '$ с точка находится на отметке $s=' + decimal(t ** 2) + '$ м. Скорость $v=2t=' + decimal(2 * t) + '$ м/с.',
    bars: t => [['Координата · м', t ** 2, 9], ['Скорость · м/с', 2 * t, 6]]
  },
  rules: {
    title: 'Один наклон, разные высоты',
    control: 'Общий аргумент двух прямых',
    from: 0, to: 2,
    axes: ['x', 'y', 2, 12], legend: 'Бирюзовый — первая прямая, золотой — та же прямая после вертикального сдвига.',
    curves: [x => [x, 3 * x], x => [x, 3 * x + 5]],
    describe: x => 'При $x=' + decimal(x) + '$ высоты на графиках равны $' + decimal(3 * x) + '$ и $' + decimal(3 * x + 5) + '$. Наклон обеих прямых равен $3$.'
  },
  chain: {
    title: 'Два изменения подряд',
    control: 'Входное значение x',
    from: 0, to: 3.14,
    axes: ['x', 'y', 3.14, 1.2], yMin: -1.2,
    legend: 'Бирюзовый — обычный синус, золотой — синус с удвоенным аргументом.',
    curves: [x => [x, Math.sin(x)], x => [x, Math.sin(2 * x)]],
    describe: x => 'При $x=' + decimal(x) + '$ сначала получаем $u=2x=' + decimal(2 * x) + '$, затем $y=\\sin u\\approx' + decimal(Math.sin(2 * x)) + '$. Наклон золотого графика $2\\cos u\\approx' + decimal(2 * Math.cos(2 * x)) + '$.'
  }
};

function decimal(number) {
  return Number(number.toFixed(2)).toString().replace('.', '{,}');
}

function makeDemo(container, input) {
  const demo = typeof input === 'string' ? demonstrations[input] : input;
  const title = element('h3', demo.title);
  const visual = element('canvas');
  visual.setAttribute('aria-hidden', 'true');
  const legend = element('p', demo.legend, 'muted graph-caption');
  const description = element('output', '', 'demo-caption');
  const control = element('label', demo.control);
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: demo.from, max: demo.to, step: '.01', value: demo.from });
  control.append(slider);
  let frame = 0;
  let previous;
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
  const observer = new ResizeObserver(draw);
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = 'Запустить';
  }
  function draw() {
    const value = Number(slider.value);
    if (demo.paint) demo.paint(visual, value);
    else drawDemoGraph(visual, demo, value);
    // Keep the animation fluid while updating the typeset caption at readable intervals.
    const tick = Math.round(value * 20);
    if (tick !== previous || !frame) setMathText(description, demo.describe(value));
    previous = tick;
  }
  slider.addEventListener('input', () => { stop(); draw(); });
  container.append(title, visual, legend, control, description, play);
  observer.observe(visual);
  draw();
  return () => {
    stop();
    observer.disconnect();
  };
}

function drawDemoGraph(canvas, demo, value) {
  const plot = canvasContext(canvas);
  if (!plot) return;
  const { context: ctx, width, height } = plot;
  const [xLabel, yLabel, xMax, yMax] = demo.axes;
  const xMin = demo.xMin ?? 0;
  const yMin = demo.yMin ?? 0;
  const margin = 25;
  const areaWidth = demo.diagonal ? Math.min(width - 2 * margin, height - 2 * margin) : width - 2 * margin;
  const left = demo.diagonal ? (width - areaWidth) / 2 : margin;
  const x = a => left + (a - xMin) / (xMax - xMin) * areaWidth;
  const y = b => height - margin - (b - yMin) / (yMax - yMin) * (height - 2 * margin);
  const line = (points, color, size = 1, dash = []) => {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    points.forEach(([a, b], index) => index ? ctx.lineTo(x(a), y(b)) : ctx.moveTo(x(a), y(b)));
    ctx.stroke();
  };
  ctx.fillStyle = '#091423';
  ctx.fillRect(0, 0, width, height);
  for (let tick = 1; tick <= 4; tick++) {
    const a = xMin + (xMax - xMin) * tick / 4;
    const b = yMin + (yMax - yMin) * tick / 4;
    line([[a, yMin], [a, yMax]], '#263b50');
    line([[xMin, b], [xMax, b]], '#263b50');
  }
  if (yMin <= 0 && yMax >= 0) line([[xMin, 0], [xMax, 0]], '#7891aa');
  line([[0, yMin], [0, yMax]], '#7891aa');
  ctx.fillStyle = '#c6d6e8';
  ctx.font = '12px system-ui';
  ctx.fillText(yLabel, x(0) + 5, 16);
  ctx.fillText(xLabel, x(xMax) - 24, Math.max(14, Math.min(height - 4, y(0) + 17)));
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, margin, areaWidth, height - 2 * margin);
  ctx.clip();
  if (demo.diagonal) line([[0, 0], [xMax, yMax]], '#7891aa', 1, [4, 5]);
  if (demo.tangent) line(demo.tangent(value), '#ffd294', 2, [6, 4]);
  const colors = ['#83e8e4', '#ffd294'];
  demo.curves.forEach((curve, index) => {
    const limit = demo.diagonal ? 2 : xMax;
    line(Array.from({length: 81}, (_, i) => curve(xMin + (limit - xMin) * i / 80)), colors[index], 2.5);
    const [a, b] = curve(value);
    ctx.beginPath();
    ctx.fillStyle = colors[index];
    ctx.arc(x(a), y(b), 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function formulaGraph(container, [f, derivative, label, limit = 2]) {
  const values = Array.from({ length: 81 }, (_, i) => f(-limit + 2 * limit * i / 80));
  const span = Math.max(1, Math.max(...values) - Math.min(...values));
  return makeDemo(container, {
    title: 'Наклон на графике',
    control: 'Передвинь точку',
    legend: 'Бирюзовая кривая — функция. Золотой пунктир — касательная в отмеченной точке.',
    from: -limit, to: limit, xMin: -limit,
    yMin: Math.min(0, ...values) - .15 * span,
    axes: ['x', 'y', limit, Math.max(0, ...values) + .15 * span],
    curves: [a => [a, f(a)]],
    tangent: a => [-limit, limit].map(x => [x, f(a) + derivative(a) * (x - a)]),
    describe: a => label + ' · $x_0\\approx' + decimal(a) + '$ · высота $\\approx' + decimal(f(a)) +
      '$ · наклон $\\approx' + decimal(derivative(a)) + '$.'
  });
}

function proofCanvas(canvas, paint) {
  const plot = canvasContext(canvas);
  if (!plot) return;
  const { context: ctx, width, height } = plot;
  ctx.fillStyle = '#091423';
  ctx.fillRect(0, 0, width, height);
  paint(ctx, width, height);
}

const proofDemonstrations = {
  circle: {
    title: 'Сравни три площади',
    control: 'Угол h в радианах', from: .05, to: .9,
    legend: 'Бирюзовый треугольник внутри сектора, сам сектор внутри золотого треугольника.',
    describe: h => '$\\sin h\\approx' + decimal(Math.sin(h)) + '$, $h\\approx' + decimal(h) +
      '$, $\\tan h\\approx' + decimal(Math.tan(h)) + '$. Это удвоенные площади трёх фигур.',
    paint(canvas, h) {
      proofCanvas(canvas, (ctx, width, height) => {
        const r = Math.min(width / 2.05, height / 2.15);
        const x = width / 2 - r * .55;
        const y = height * .83;
        const a = [x+r, y];
        const b = [x+r*Math.cos(h), y-r*Math.sin(h)];
        const c = [x+r, y-r*Math.tan(h)];
        function triangle(point, fill) {
          ctx.beginPath();
          ctx.moveTo(x,y);
          ctx.lineTo(...a);
          ctx.lineTo(...point);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        }
        triangle(c, '#8d673c');
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.arc(x,y,r,-h,0);
        ctx.closePath();
        ctx.fillStyle = '#4d759b';
        ctx.fill();
        triangle(b, '#69d0ce');
        ctx.beginPath();
        ctx.arc(x,y,r,-Math.PI/2,0);
        ctx.strokeStyle = '#a9bdd4';
        ctx.stroke();
        ctx.fillStyle = '#e4eef9';
        ctx.font = '13px system-ui';
        ctx.fillText('O', x-13,y+13);
        ctx.fillText('A', a[0]+5,a[1]+15);
        ctx.fillText('B', b[0]-10,b[1]-8);
        ctx.fillText('C', c[0]+6,c[1]+4);
      });
    }
  },
  rectangle: {
    title: 'Из чего складывается приращение площади',
    control: 'Шаг h', from: .05, to: 1,
    legend: 'Тёмный прямоугольник — исходная площадь. Две светлые полосы — изменения сторон. Золотой угол — произведение приращений.',
    describe: h => 'Стороны были $2$ и $1{,}5$. Полосы дают $1{,}5h$ и $h$, угол даёт $h^2/2$. При $h\\approx' +
      decimal(h) + '$ вклад угла после деления на $h$ равен $h/2\\approx' + decimal(h / 2) + '$.',
    paint(canvas, h) {
      proofCanvas(canvas, (ctx, width, height) => {
        const unit = Math.min((width-36)/3, (height-36)/2);
        const x = (width-3*unit)/2;
        const y = (height+2*unit)/2;
        const u = 2*unit;
        const v = 1.5*unit;
        const du = h*unit;
        const dv = h*unit/2;
        for (const [color, a, b, w, t] of [
          ['#254967',x,y-v,u,v], ['#69d0ce',x+u,y-v,du,v],
          ['#89b6e4',x,y-v-dv,u,dv], ['#ffd294',x+u,y-v-dv,du,dv]
        ]) {
          ctx.fillStyle = color;
          ctx.fillRect(a,b,w,t);
          ctx.strokeStyle = '#101b29';
          ctx.strokeRect(a,b,w,t);
        }
      });
    }
  }
};
