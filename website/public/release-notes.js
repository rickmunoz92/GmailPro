'use strict';

(() => {
  const upcomingSection = document.querySelector('[aria-labelledby="upcoming-releases"]');
  const upcoming = upcomingSection?.querySelector('.release-list');
  const released = document.querySelector('[aria-labelledby="store-releases"] > .release-list');
  if (!upcoming || !released) return;

  const releaseDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const reviewWindow = 24 * 60 * 60 * 1000;
  const notes = [...upcoming.children, ...released.children].map(entry => ({
    entry, ...readTiming(entry)
  }));
  let timer;

  function readTiming(entry) {
    const time = entry.querySelector('.release-meta time[datetime]');
    const date = time?.dateTime ?? '';
    if (time?.hasAttribute('data-review-submitted') && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(date)) {
      const submitted = Date.parse(date);
      if (Number.isFinite(submitted) && new Date(submitted).toISOString() === date.replace('Z', '.000Z')) {
        return { date, reviewUntil: submitted + reviewWindow };
      }
    }
    // Reject dates that JavaScript rolls into a different month.
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toJSON()?.slice(0, 10) === date) return { date };
    return { date: '' };
  }

  function placeNotes(list, entries) {
    entries.forEach(({ entry }, index) => {
      const current = list.children.item(index);
      if (entry !== current) list.insertBefore(entry, current);
    });
  }

  function update() {
    clearTimeout(timer);
    const now = new Date();
    const { year, month, day } = Object.fromEntries(
      releaseDay.formatToParts(now).map(({ type, value }) => [type, value])
    );
    const today = `${year}-${month}-${day}`;

    const waiting = [], history = [], undated = [];
    let delay = Infinity;
    for (const note of notes) {
      if (!note.date) {
        undated.push(note);
      } else {
        const remaining = note.reviewUntil === undefined
          ? (note.date > today ? 60_000 - now.getTime() % 60_000 : 0)
          : note.reviewUntil - now.getTime();
        if (remaining > 0) {
          waiting.push(note);
          delay = Math.min(delay, remaining);
        } else {
          history.push(note);
        }
      }
    }
    const focused = document.activeElement;
    placeNotes(upcoming, [...waiting.sort((a, b) => a.date.localeCompare(b.date)), ...undated]);
    placeNotes(released, history.sort((a, b) => b.date.localeCompare(a.date)));
    const hideUpcoming = upcoming.childElementCount === 0;
    if (upcomingSection.hidden !== hideUpcoming) upcomingSection.hidden = hideUpcoming;
    if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
    if (Number.isFinite(delay) && !document.hidden) timer = setTimeout(update, delay);
  }

  update();
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
})();
