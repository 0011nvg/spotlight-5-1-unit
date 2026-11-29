'use strict';

for (const quiz of document.querySelectorAll('[data-quiz]')) {
  const questions = quiz.querySelectorAll('fieldset');
  const result = quiz.querySelector('.quiz-result');

  quiz.addEventListener('click', event => {
    const answer = event.target.closest('.choices button');
    if (!answer || answer.getAttribute('aria-disabled') === 'true') return;

    const question = answer.closest('fieldset');
    const feedback = question.querySelector('.feedback');
    const options = question.querySelectorAll('.choices button');
    const isCorrect = answer.hasAttribute('data-correct');

    for (const option of options) {
      delete option.dataset.state;
      if (isCorrect) option.setAttribute('aria-disabled', 'true');
    }

    const state = isCorrect ? 'correct' : 'retry';
    answer.dataset.state = state;
    feedback.dataset.state = state;
    feedback.lang = 'ru';
    feedback.textContent = isCorrect ? 'Верно!' : `Попробуй ещё раз. ${question.dataset.hint}`;

    if (isCorrect && quiz.querySelectorAll('button[data-state="correct"]').length === questions.length) {
      result.textContent = `Все ответы найдены · ${questions.length} из ${questions.length}`;
    }
  });
}
