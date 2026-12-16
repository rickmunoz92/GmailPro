'use strict';

(() => {
  const upcomingSection = document.querySelector('[aria-labelledby="upcoming-releases"]');
  const upcoming = upcomingSection?.querySelector('.release-list');
  const released = document.querySelector('[aria-labelledby="store-releases"] > .release-list');
  if (!upcoming || !released) return;

  const releaseDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const displayDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver', year: 'numeric', month: 'long', day: 'numeric'
  });
  const summary = document.querySelector('[data-store-summary]');
  const checkedTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
  const reviewWindow = 24 * 60 * 60 * 1000;
  const notes = [...upcoming.children, ...released.children].map(entry => ({
    entry, ...readTiming(entry), statusLabel: entry.querySelector('[data-store-status]')
  }));
  const tracked = notes.filter(note => note.statusLabel && note.reviewUntil && /^v\d+(\.\d+){0,3}$/.test(note.entry.id));
  const labels = {
    PENDING_REVIEW: 'Submitted for review',
    STAGED: 'Approved, awaiting publication',
    PUBLISHED_TO_TESTERS: 'Available to testers only',
    PUBLISHED: 'Publication confirmed',
    REJECTED: 'Review declined',
    CANCELLED: 'Submission canceled',
    INACTIVE: 'Review no longer active'
  };
  let lastChecked = -Infinity;
  let nextStatusRead = 0;
  let timer;

  function readTiming(entry) {
    const time = entry.querySelector('.release-meta time[datetime]');
    const date = time?.dateTime ?? '';
    if (time?.hasAttribute('data-review-submitted') && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(date)) {
      const submitted = Date.parse(date);
      if (Number.isFinite(submitted) && new Date(submitted).toISOString() === date.replace('Z', '.000Z')) {
        return { date, time, submissionLabel: time.textContent, reviewUntil: submitted + reviewWindow };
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
      if (note.finished) {
        history.push(note);
      } else if (tracked.includes(note)) {
        // A review can take longer than a day. Only the Store can confirm its outcome.
        waiting.push(note);
      } else if (!note.date) {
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
    placeNotes(released, history.sort((a, b) => (b.publishedAt ?? b.date).localeCompare(a.publishedAt ?? a.date)));
    const hideUpcoming = upcoming.childElementCount === 0;
    if (upcomingSection.hidden !== hideUpcoming) upcomingSection.hidden = hideUpcoming;
    if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
    if (!document.hidden) {
      if (summary || tracked.some(note => !note.finished)) delay = Math.min(delay, Math.max(1, nextStatusRead - now.getTime()));
      if (Number.isFinite(delay)) timer = setTimeout(onVisible, delay);
    }
  }

  async function refreshStoreStatus() {
    if ((!tracked.length && !summary) || document.hidden || Date.now() < nextStatusRead) return;
    nextStatusRead = Date.now() + 5 * 60 * 1000;
    try {
      const response = await fetch('/api/store-status', { signal: AbortSignal.timeout(5000) });
      if (!response.ok) return;
      const snapshot = await response.json();
      const checkedAt = Date.parse(snapshot.checkedAt);
      if (!Number.isFinite(checkedAt) || checkedAt <= lastChecked) return;
      lastChecked = checkedAt;
      if (summary && Array.isArray(snapshot.publicVersions)) {
        const published = snapshot.publicVersions.filter(version =>
          /^\d+(\.\d+){0,3}$/.test(version) && snapshot.versions?.[version]?.state === 'PUBLISHED');
        summary.hidden = !published.length;
        summary.textContent = published.length
          ? `Chrome Web Store version ${published.join(', ')} · Last checked ${checkedTime.format(checkedAt)}` : '';
      }
      for (const note of tracked) {
        const status = snapshot.versions?.[note.entry.id.slice(1)];
        if (!status || !Object.hasOwn(labels, status.state) || note.publishedAt) continue;
        const observed = Date.parse(status.observedAt);
        if (!Number.isFinite(observed) || observed > checkedAt || checkedAt < Date.parse(note.date)) continue;
        note.finished = !['PENDING_REVIEW', 'STAGED', 'PUBLISHED_TO_TESTERS'].includes(status.state);
        if (status.state === 'PUBLISHED') note.publishedAt = status.observedAt;
        const pending = status.state === 'PENDING_REVIEW';
        note.statusLabel.textContent = labels[status.state];
        note.time.dateTime = pending ? note.date : status.observedAt;
        note.time.textContent = pending ? note.submissionLabel : displayDay.format(observed);
      }
      update();
    } catch { /* Use the last confirmed status and static submission dates. */ }
  }

  function onVisible() {
    refreshStoreStatus();
    update();
  }

  onVisible();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('pageshow', onVisible);
})();
