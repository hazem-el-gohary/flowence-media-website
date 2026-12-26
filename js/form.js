/* ==========================================================
   BOOKING: calendar + form, sent to Formspree
========================================================== */
(function () {
  var ENDPOINT = 'https://formspree.io/f/xvzwgdnn';
  var SLOTS = ['9:00am', '10:00am', '11:00am', '1:00pm', '2:00pm', '3:00pm', '4:00pm', '5:00pm'];
  var CLOSED_DAYS = [0];                 // 0 = Sunday
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var form = document.getElementById('bookingForm');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var grid = $('calGrid'), times = $('calTimes'), slots = $('calSlots'), confirm = $('calConfirm'), status = $('formStatus');
  var zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var month = new Date(now.getFullYear(), now.getMonth(), 1);
  var day = null, slot = null;

  function say(text, isError) {
    status.textContent = text;
    status.classList.toggle('is-error', !!isError);
  }
  function hourOf(label) {
    var m = /(\d+):\d+(am|pm)/.exec(label);
    return m[1] % 12 + (m[2] === 'pm' ? 12 : 0);
  }
  function isGone(label) {               // times already passed today
    return +day === +today && hourOf(label) <= new Date().getHours();
  }

  function drawMonth() {
    var y = month.getFullYear(), m = month.getMonth();
    $('calMonth').textContent = MONTHS[m] + ' ' + y;
    $('calPrev').disabled = month <= today;
    grid.textContent = '';
    var count = new Date(y, m + 1, 0).getDate();
    for (var d = 1; d <= count; d++) {
      var date = new Date(y, m, d);
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = d;
      b.setAttribute('aria-label', DAYS[date.getDay()] + ', ' + MONTHS[m] + ' ' + d);
      if (d === 1) b.style.gridColumnStart = date.getDay() + 1;
      b.disabled = date < today || CLOSED_DAYS.indexOf(date.getDay()) > -1;
      b.classList.toggle('is-today', +date === +today);
      if (day && +date === +day) { b.classList.add('is-selected'); b.setAttribute('aria-pressed', 'true'); }
      b.addEventListener('click', pickDay.bind(null, date, b));
      grid.appendChild(b);
    }
  }

  function select(list, chosen) {
    list.querySelectorAll('button').forEach(function (x) {
      x.classList.toggle('is-selected', x === chosen);
      x.setAttribute('aria-pressed', x === chosen);
    });
  }

  function pickDay(date, button) {
    day = date;
    slot = null;
    say('');
    select(grid, button);
    $('calTimesLabel').textContent = DAYS[day.getDay()] + ', ' + MONTHS[day.getMonth()] + ' ' + day.getDate() + (zone ? '. Your time zone: ' + zone.replace(/_/g, ' ') : '');
    slots.textContent = '';
    SLOTS.forEach(function (label) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.disabled = isGone(label);
      b.addEventListener('click', function () { slot = label; say(''); select(slots, b); });
      slots.appendChild(b);
    });
    times.hidden = false;
  }

  $('calPrev').addEventListener('click', function () { month.setMonth(month.getMonth() - 1); drawMonth(); });
  $('calNext').addEventListener('click', function () { month.setMonth(month.getMonth() + 1); drawMonth(); });

  /* ---------- fields ---------- */
  var RULES = {
    'bf-name': 'Enter your name',
    'bf-email': 'Enter an email like you@example.com',
    'bf-phone': 'Enter your phone number',
    'bf-brand': 'Enter your brand name',
    'bf-url': 'Enter your website or a social link'
  };
  function setError(input, text) {
    var box = input.parentNode, note = box.querySelector('.field-error');
    box.classList.toggle('has-error', !!text);
    if (!text) { if (note) note.remove(); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); return; }
    if (!note) {
      note = document.createElement('p');
      note.className = 'field-error';
      note.id = input.id + '-error';
      box.appendChild(note);
    }
    note.textContent = text;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', note.id);
  }
  Object.keys(RULES).forEach(function (id) {
    $(id).addEventListener('input', function () { setError($(id), ''); });
  });
  $('bf-social').addEventListener('input', function () { setError($('bf-url'), ''); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(RULES).forEach(function (id) {
      var input = $(id), value = input.value.trim();
      if (id === 'bf-url') value = value || $('bf-social').value.trim();      // one of the two links is enough
      var ok = value && (id !== 'bf-email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
      setError(input, ok ? '' : RULES[id]);
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) { say('Please complete your details first.', true); firstBad.focus(); return; }
    if (!day) { say('Pick a day for your call.', true); return; }
    if (!slot) { say('Pick a time for your call.', true); return; }

    var name = $('bf-name').value.trim(), email = $('bf-email').value.trim();
    var date = MONTHS[day.getMonth()] + ' ' + day.getDate() + ', ' + day.getFullYear();
    var time = slot;
    confirm.disabled = true;
    confirm.textContent = 'Sending…';
    say('');

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        name: name,
        email: email,
        phone: $('bf-phone').value.trim(),
        brand: $('bf-brand').value.trim(),
        website: $('bf-url').value.trim(),
        social: $('bf-social').value.trim(),
        date: date,
        time: time,
        timezone: zone,
        _subject: 'New Strategy Call Booking — ' + name,
        _replyto: email
      })
    }).then(function (res) {
      if (!res.ok) throw new Error('Formspree ' + res.status);
      form.reset();
      day = slot = null;
      times.hidden = true;
      drawMonth();
      say('Booked for ' + date + ' at ' + time + '. We will email the details to ' + email + '.');
    }).catch(function () {
      // never lose a client: offer the same details as a ready-written email
      say('That did not send. Please try again, or ', true);
      var link = document.createElement('a');
      link.href = 'mailto:info@flowence-media.com?subject=' + encodeURIComponent('Strategy call booking — ' + name) + '&body=' + encodeURIComponent(
        ['Name: ' + name, 'Email: ' + email, 'Phone: ' + $('bf-phone').value.trim(), 'Brand: ' + $('bf-brand').value.trim(),
          'Website: ' + $('bf-url').value.trim(), 'Social: ' + $('bf-social').value.trim(), 'Date: ' + date, 'Time: ' + time + ' (' + zone + ')'].join('\n'));
      link.textContent = 'send it by email instead';
      link.style.textDecoration = 'underline';
      $('formStatus').appendChild(link);
    }).then(function () {
      confirm.disabled = false;
      confirm.textContent = 'Confirm booking';
    });
  });

  drawMonth();
})();
