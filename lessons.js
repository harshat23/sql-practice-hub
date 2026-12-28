// The "Mark as complete" button on a lesson.
(function () {
  const b = document.getElementById('lesson-done');
  const id = b.dataset.lesson;
  const show = () => {
    const done = !!Hub.read().lessons[id];
    b.textContent = done ? 'Completed. Mark as not complete' : 'Mark lesson as complete';
    b.classList.toggle('primary', !done);
  };
  b.addEventListener('click', () => {
    Hub.read().lessons[id] ? Hub.undo('lessons', id) : Hub.complete('lessons', id);
    show();
  });
  show();
  // Keep the current lesson visible in the side list.
  const side = document.querySelector('.side'), here = side.querySelector('[aria-current]');
  side.scrollTop = here.offsetTop - side.clientHeight / 2;
})();
