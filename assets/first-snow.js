'use strict';

function showFeedback(element, state, message) {
  element.dataset.state = state;
  element.lang = 'ru';
  element.textContent = message;
}

for (const pick of document.querySelectorAll('[data-pick]')) {
  const choices = pick.querySelectorAll('button');
  for (const button of choices) {
    button.addEventListener('click', () => {
      for (const choice of choices) choice.setAttribute('aria-pressed', String(choice === button));
    });
  }
}

for (const quiz of document.querySelectorAll('[data-quiz]')) {
  const questions = quiz.querySelectorAll('fieldset');
  const result = quiz.querySelector('.quiz-result');
  let correct = 0;

  quiz.addEventListener('click', event => {
    const answer = event.target.closest('.choices button');
    if (!answer || answer.getAttribute('aria-disabled') === 'true') return;

    const question = answer.closest('fieldset');
    const feedback = question.querySelector('.feedback');
    const isCorrect = answer.hasAttribute('data-correct');
    for (const option of question.querySelectorAll('button')) {
      delete option.dataset.state;
      if (isCorrect) option.setAttribute('aria-disabled', 'true');
    }

    if (!isCorrect) {
      answer.dataset.state = 'retry';
      showFeedback(feedback, 'retry', `Попробуй ещё раз. ${question.dataset.hint}`);
      return;
    }

    answer.dataset.state = 'correct';
    const fact = question.querySelector('[data-fact]');
    if (fact) fact.hidden = false;
    showFeedback(feedback, 'correct', fact ? 'Верно! Факт открыт ниже.' : 'Верно!');
    correct += 1;
    if (correct === questions.length) {
      result.textContent = `Все ответы найдены · ${correct} из ${questions.length}`;
    }
  });
}

const pack = document.querySelector('[data-pack]');
const packItems = [...pack.querySelectorAll('[aria-pressed]')];
const packFeedback = pack.querySelector('.feedback');
for (const item of packItems) {
  item.addEventListener('click', () => {
    item.setAttribute('aria-pressed', String(item.getAttribute('aria-pressed') === 'false'));
    packFeedback.textContent = '';
  });
}
pack.querySelector('[data-check]').addEventListener('click', () => {
  const selected = packItems.filter(item => item.getAttribute('aria-pressed') === 'true');
  const correct = selected.filter(item => item.hasAttribute('data-warm')).length;
  if (selected.length !== 4) {
    showFeedback(packFeedback, 'retry', `Выбери ровно четыре вещи. Сейчас в чемодане ${selected.length}.`);
  } else if (correct !== 4) {
    showFeedback(packFeedback, 'retry', `Тёплых вещей ${correct} из 4. Замени то, что пригодится на пляже или в жару.`);
  } else {
    showFeedback(packFeedback, 'correct', 'Чемодан собран! Назови три вещи по-английски.');
  }
});
pack.querySelector('[data-reset]').addEventListener('click', () => {
  for (const item of packItems) item.setAttribute('aria-pressed', 'false');
  packFeedback.textContent = '';
});

const match = document.querySelector('[data-match]');
const terms = [...match.querySelectorAll('[data-term]')];
const meanings = [...match.querySelectorAll('[data-meaning]')];
const matchFeedback = match.querySelector('.feedback');
let selectedTerm = null;
let pairs = 0;

for (const term of terms) {
  term.addEventListener('click', () => {
    if (term.getAttribute('aria-disabled') === 'true') return;
    selectedTerm?.setAttribute('aria-pressed', 'false');
    selectedTerm = term;
    term.setAttribute('aria-pressed', 'true');
    showFeedback(matchFeedback, 'info', 'Теперь выбери перевод.');
  });
}
for (const meaning of meanings) {
  meaning.addEventListener('click', () => {
    if (meaning.getAttribute('aria-disabled') === 'true') return;
    if (!selectedTerm) {
      showFeedback(matchFeedback, 'retry', 'Сначала выбери английское слово или фразу.');
      return;
    }
    if (selectedTerm.dataset.term !== meaning.dataset.meaning) {
      showFeedback(matchFeedback, 'retry', 'Эти слова не пара. Попробуй другой перевод.');
      return;
    }
    selectedTerm.setAttribute('aria-pressed', 'false');
    for (const button of [selectedTerm, meaning]) {
      button.setAttribute('aria-disabled', 'true');
      button.dataset.state = 'correct';
    }
    selectedTerm = null;
    pairs += 1;
    showFeedback(matchFeedback, 'correct', `Пары найдены · ${pairs} из ${terms.length}`);
  });
}
match.querySelector('[data-reset]').addEventListener('click', () => {
  selectedTerm = null;
  pairs = 0;
  for (const term of terms) term.setAttribute('aria-pressed', 'false');
  for (const button of [...terms, ...meanings]) {
    button.removeAttribute('aria-disabled');
    delete button.dataset.state;
  }
  matchFeedback.textContent = '';
});

const recipe = document.querySelector('[data-recipe]');
const recipeOptions = [...recipe.querySelectorAll('[data-step]')];
const recipeList = recipe.querySelector('.recipe-order');
const recipeFeedback = recipe.querySelector('.feedback');
const recipeOrder = [];

function renderRecipe() {
  recipeList.replaceChildren(...recipeOrder.map(option => {
    const step = document.createElement('li');
    step.textContent = option.textContent;
    return step;
  }));
  for (const option of recipeOptions) {
    option.setAttribute('aria-disabled', String(recipeOrder.includes(option)));
  }
  recipeFeedback.textContent = '';
}

for (const option of recipeOptions) {
  option.addEventListener('click', () => {
    if (recipeOrder.includes(option)) return;
    recipeOrder.push(option);
    renderRecipe();
  });
}
recipe.querySelector('[data-undo]').addEventListener('click', () => {
  recipeOrder.pop();
  renderRecipe();
});
recipe.querySelector('[data-reset]').addEventListener('click', () => {
  recipeOrder.length = 0;
  renderRecipe();
});
recipe.querySelector('[data-check]').addEventListener('click', () => {
  if (recipeOrder.length !== recipeOptions.length) {
    showFeedback(recipeFeedback, 'retry', 'Добавь все четыре шага.');
  } else if (!recipeOrder.every((option, index) => Number(option.dataset.step) === index + 1)) {
    showFeedback(recipeFeedback, 'retry', 'Начни с молока. Маршмеллоу добавь в самом конце.');
  } else {
    showFeedback(recipeFeedback, 'correct', 'Горячий шоколад готов! Прочитай рецепт вслух.');
  }
});

const flight = document.querySelector('[data-flight]');
const destination = flight.querySelector('[data-destination]');
const activity = flight.querySelector('[data-action]');
const food = flight.querySelector('[data-food]');

function updateTicket() {
  const option = destination.selectedOptions[0];
  for (const activityOption of activity.options) {
    const unavailable = activityOption.dataset.climate !== option.dataset.climate;
    activityOption.hidden = unavailable;
    activityOption.disabled = unavailable;
  }
  if (!activity.selectedOptions.length || activity.selectedOptions[0].disabled) {
    activity.value = [...activity.options].find(item => !item.disabled).value;
  }
  flight.querySelector('[data-line="destination"]').textContent = option.value;
  flight.querySelector('[data-line="weather"]').textContent = option.dataset.weather;
  flight.querySelector('[data-line="action"]').textContent = activity.value;
  flight.querySelector('[data-line="food"]').textContent = food.value;
}

flight.addEventListener('change', updateTicket);
updateTicket();
