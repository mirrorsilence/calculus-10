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
