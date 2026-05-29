/**
 * calendar.js — Claude Community Speaker Form
 * Date picker: Mon–Thu only, afternoons & evenings, next 6 months, max 10 slots.
 */

const MAX_SLOTS = 10;
const today = new Date();
today.setHours(0, 0, 0, 0);
const sixMonthsOut = new Date(today);
sixMonthsOut.setMonth(sixMonthsOut.getMonth() + 6);

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

let currentYear  = today.getFullYear();
let currentMonth = today.getMonth();
let selectedSlots = [];   // { key, date, time }
let activeDate    = null;

/* ── Exported getters used by form.js ─────── */
function getSelectedSlots() { return selectedSlots; }

/* ── Helpers ───────────────────────────────── */

function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function isEligible(d) {
  if (d < today || d > sixMonthsOut) return false;
  const dow = d.getDay(); // 1=Mon … 4=Thu
  return dow >= 1 && dow <= 4;
}

/* ── Render calendar grid ──────────────────── */

function renderCalendar() {
  document.getElementById('monthLabel').textContent =
    `${MONTHS[currentMonth]} ${currentYear}`;

  const grid = document.getElementById('calGrid');
  grid.querySelectorAll('.cal-cell').forEach(c => c.remove());

  const first  = new Date(currentYear, currentMonth, 1);
  let startDow = first.getDay();
  if (startDow === 0) startDow = 7; // Sun → 7 so Mon=1

  for (let i = 0; i < startDow - 1; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-cell empty';
    blank.setAttribute('role', 'gridcell');
    grid.appendChild(blank);
  }

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(currentYear, currentMonth, d);
    const cell = document.createElement('div');
    cell.className = 'cal-cell';
    cell.textContent = d;
    cell.setAttribute('role', 'gridcell');

    const key  = dateKey(date);
    const slot = selectedSlots.find(s => s.key === key);

    if (isEligible(date)) {
      cell.classList.add('valid');
      cell.setAttribute('tabindex', '0');
      cell.setAttribute('aria-label',
        date.toLocaleDateString('en-AU', { weekday:'long', day:'numeric', month:'long' }) +
        (slot ? ' — selected' : ''));

      if (date.getTime() === today.getTime()) cell.classList.add('today-cell');
      if (slot) cell.classList.add('selected');

      cell.addEventListener('click',    () => handleDateClick(date));
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleDateClick(date); }
      });
    } else {
      cell.classList.add('past');
      cell.setAttribute('aria-hidden', 'true');
    }

    grid.appendChild(cell);
  }

  updateCounter();
}

/* ── Date click handler ────────────────────── */

function handleDateClick(date) {
  const key      = dateKey(date);
  const existing = selectedSlots.findIndex(s => s.key === key);

  if (existing >= 0) {
    selectedSlots.splice(existing, 1);
    if (activeDate && dateKey(activeDate) === key) {
      document.getElementById('timePicker').hidden = true;
      activeDate = null;
    }
  } else {
    if (selectedSlots.length >= MAX_SLOTS) {
      alert(`You can select up to ${MAX_SLOTS} dates.`);
      return;
    }
    selectedSlots.push({ key, date: new Date(date), time: null });
  }

  activeDate = date;
  renderCalendar();
  showTimePicker(date);
  renderSlots();
}

/* ── Time picker ───────────────────────────── */

function showTimePicker(date) {
  const tp   = document.getElementById('timePicker');
  const key  = dateKey(date);
  const slot = selectedSlots.find(s => s.key === key);

  if (!slot) { tp.hidden = true; return; }

  document.getElementById('dateLabel').textContent =
    date.toLocaleDateString('en-AU', { weekday:'long', day:'numeric', month:'long' });
  tp.hidden = false;

  document.querySelectorAll('.time-chip').forEach(chip => {
    chip.classList.toggle('selected', slot.time === chip.dataset.time);
    chip.onclick = () => {
      const already = chip.classList.contains('selected');
      document.querySelectorAll('.time-chip').forEach(c => c.classList.remove('selected'));
      slot.time = already ? null : chip.dataset.time;
      if (!already) chip.classList.add('selected');
      renderSlots();
    };
  });
}

/* ── Slot tags ─────────────────────────────── */

function renderSlots() {
  const list = document.getElementById('slotList');
  list.innerHTML = '';

  if (!selectedSlots.length) {
    list.innerHTML = '<span class="slots-empty">No dates selected yet</span>';
    return;
  }

  [...selectedSlots]
    .sort((a, b) => a.date - b.date)
    .forEach(s => {
      const tag = document.createElement('div');
      tag.className = 'slot-tag';

      const lbl = document.createElement('span');
      lbl.textContent =
        s.date.toLocaleDateString('en-AU', { weekday:'short', day:'numeric', month:'short' }) +
        (s.time ? ` · ${s.time}` : '');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.innerHTML = '&#x2715;';
      btn.setAttribute('aria-label', `Remove ${lbl.textContent}`);
      btn.onclick = () => {
        selectedSlots = selectedSlots.filter(x => x.key !== s.key);
        if (activeDate && dateKey(activeDate) === s.key) {
          document.getElementById('timePicker').hidden = true;
          activeDate = null;
        }
        renderCalendar();
        renderSlots();
      };

      tag.appendChild(lbl);
      tag.appendChild(btn);
      list.appendChild(tag);
    });
}

function updateCounter() {
  const n   = selectedSlots.length;
  const txt = n > 0 ? `${n} / ${MAX_SLOTS} slots selected` : '';
  document.getElementById('slotsCounter').textContent    = txt;
  document.getElementById('slotsCounterTop').textContent = txt;
}

/* ── Nav buttons ───────────────────────────── */

document.getElementById('prevMonth').addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderCalendar();
});

document.getElementById('nextMonth').addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderCalendar();
});

/* ── Init ──────────────────────────────────── */
renderCalendar();
