'use strict';

function setMathText(target, text) {
  const fragment = document.createDocumentFragment();
  text.split('$').forEach((part, index) => {
    if (index % 2 === 0) {
      fragment.append(part);
      return;
    }
    const formula = document.createElement('span');
    formula.className = 'math';
    katex.render(part, formula, { output: 'mathml', throwOnError: false });
    fragment.append(formula);
  });
  target.replaceChildren(fragment);
}

for (const item of document.querySelectorAll('[data-math]')) {
  setMathText(item, item.textContent);
}

function derivativeTable() {
  const table = document.createElement('table');
  table.className = 'derivative-table';
  table.createCaption().textContent = 'Табличные производные';
  const heading = table.createTHead().insertRow();
  for (const title of ['Функция', 'Производная', 'Условие']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = title;
    heading.append(cell);
  }
  const body = table.createTBody();
  for (const row of [
    ['$c$', '$0$', 'Константа'],
    ['$kx+b$', '$k$', '$k$ и $b$ постоянны'],
    ['$\\sin x$', '$\\cos x$', 'Радианы'],
    ['$\\cos x$', '$-\\sin x$', 'Радианы'],
    ['$\\tan x$', '$1/\\cos^2 x$', '$\\cos x\\ne0$']
  ]) {
    const line = body.insertRow();
    for (const value of row) setMathText(line.insertCell(), value);
  }
  return table;
}

document.getElementById('derivative-table')?.prepend(derivativeTable());
