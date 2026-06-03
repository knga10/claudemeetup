/**
 * form.js — Claude Community Speaker Form
 * Handles validation, Airtable submission, and UI feedback.
 */

/* ── Word counter ──────────────────────────── */

const abstractTA = document.getElementById('talkAbstract');
const charCount  = document.getElementById('charCount');

abstractTA.addEventListener('input', () => {
  const words = abstractTA.value.trim() === ''
    ? 0
    : abstractTA.value.trim().split(/\s+/).length;
  charCount.textContent = `${words} / 200 words`;
  charCount.classList.toggle('warn', words > 200);
});

/* ── Tool multi-select ─────────────────────── */

const selectedTools = new Set();

document.querySelectorAll('.tool-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const tool = chip.dataset.tool;
    if (selectedTools.has(tool)) {
      selectedTools.delete(tool);
      chip.classList.remove('selected');
    } else {
      selectedTools.add(tool);
      chip.classList.add('selected');
    }
  });
});

/* ── Airtable submission ───────────────────── */

async function submitToAirtable(fields) {
  const { baseId, tableName, pat } = AIRTABLE_CONFIG;

  if (!baseId || baseId.startsWith('appXXX') ||
      !tableName || !pat || pat.startsWith('patXXX')) {
    throw new Error(
      'Airtable is not configured. Update config.js with your Base ID, table name, and PAT.'
    );
  }

  const res = await fetch(
    `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${pat}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({ fields }),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Airtable returned ${res.status}`);
  }

  return res.json();
}

/* ── Form submit ───────────────────────────── */

document.getElementById('speakerForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const errorBanner = document.getElementById('errorBanner');
  errorBanner.classList.remove('show');

  const f = e.target;

  // Required field validation
  const requiredFields = [f.fullName, f.email, f.talkTitle, f.talkTopic, f.talkAbstract, f.talkLength];
  let valid = true;

  requiredFields.forEach(el => {
    const empty = el.value.trim() === '';
    el.classList.toggle('error', empty);
    if (empty) valid = false;
  });

  if (!valid) {
    const first = requiredFields.find(el => el.value.trim() === '');
    first?.focus();
    showError('Please fill in all required fields.');
    return;
  }

  // Word count check
  const wordCount = f.talkAbstract.value.trim().split(/\s+/).length;
  if (wordCount > 200) {
    showError('Please keep your abstract under 200 words.');
    f.talkAbstract.focus();
    return;
  }

  // Build slots string
  const slots = getSelectedSlots();
  const slotsText = slots.length > 0
    ? [...slots]
        .sort((a, b) => a.date - b.date)
        .map(s =>
          s.date.toLocaleDateString('en-AU', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          }) + (s.time ? ` at ${s.time}` : '')
        )
        .join('\n')
    : 'No dates selected';

  // Set loading state
  const btn = document.getElementById('submitBtn');
  btn.disabled    = true;
  btn.textContent = 'Submitting…';

  try {
    await submitToAirtable({
      'Full Name':               f.fullName.value.trim(),
      'Email':                   f.email.value.trim(),
      'LinkedIn':                f.linkedin.value.trim(),
      'Website':                 f.website.value.trim(),
      'Industry':                f.industry.value.trim(),
      'Claude Tools':            [...selectedTools].join(', '),
      'Talk Title':              f.talkTitle.value.trim(),
      'Topic':                   f.talkTopic.value.trim(),
      'Abstract':                f.talkAbstract.value.trim(),
      'Presentation Length':     f.talkLength.value,
      'Previous Talk Link':      f.prevTalk.value.trim(),
      'Preferred Dates & Times': slotsText,
      'Submitted At':            new Date().toISOString(),
    });

    // Success
    document.getElementById('speakerForm').style.display = 'none';
    document.getElementById('successBanner').classList.add('show');
    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (err) {
    showError(`Submission failed: ${err.message}`);
    btn.disabled    = false;
    btn.textContent = 'Submit expression of interest →';
  }
});

/* ── Helpers ───────────────────────────────── */

function showError(msg) {
  const banner = document.getElementById('errorBanner');
  banner.textContent = msg;
  banner.classList.add('show');
  banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Clear error highlight on input
document.querySelectorAll('input, select, textarea').forEach(el => {
  el.addEventListener('input', () => el.classList.remove('error'));
});
