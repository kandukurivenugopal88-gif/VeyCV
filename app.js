const form = document.getElementById('resume-form');
const dialog = document.getElementById('download-dialog');
let countdownTimer = null;
let countdownValue = 15;

const fieldValue = (selector) => document.querySelector(selector).value.trim();
const setText = (selector, value, fallback) => {
  document.querySelector(selector).textContent = value || fallback;
};

function addEntry(type) {
  const template = document.getElementById(`${type}-template`);
  const list = document.getElementById(`${type}-list`);
  if (!template || !list) return;
  list.appendChild(template.content.cloneNode(true));
  updatePreview();
}

function readEntries(type) {
  return Array.from(document.querySelectorAll(`#${type}-list .repeat-card`))
    .map((card) => Object.fromEntries(
      Array.from(card.querySelectorAll('[data-key]')).map((input) => [input.dataset.key, input.value.trim()])
    ));
}

function appendItem(parent, { title, subtitle, dates, description, details, url }) {
  const item = document.createElement('div');
  item.className = 'doc-item';

  const heading = document.createElement('div');
  heading.className = 'doc-item-heading';
  const headingText = document.createElement('strong');
  headingText.textContent = title;
  heading.appendChild(headingText);
  if (dates) {
    const dateText = document.createElement('span');
    dateText.textContent = dates;
    heading.appendChild(dateText);
  }
  item.appendChild(heading);

  if (url) {
    const link = document.createElement('a');
    link.className = 'doc-item-link';
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = displayUrl(url);
    item.appendChild(link);
  }

  if (subtitle) {
    const sub = document.createElement('p');
    sub.className = 'doc-item-subtitle';
    sub.textContent = subtitle;
    item.appendChild(sub);
  }
  if (details) {
    const detail = document.createElement('p');
    detail.className = 'doc-item-subtitle';
    detail.textContent = details;
    item.appendChild(detail);
  }
  if (description) {
    const lines = description.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1 || description.includes('\n')) {
      const bullets = document.createElement('ul');
      bullets.className = 'doc-bullets';
      lines.forEach((line) => {
        const bullet = document.createElement('li');
        bullet.textContent = line.replace(/^[-•]\s*/, '');
        bullets.appendChild(bullet);
      });
      item.appendChild(bullets);
    } else {
      const body = document.createElement('p');
      body.className = 'doc-item-subtitle';
      body.textContent = description;
      item.appendChild(body);
    }
  }
  parent.appendChild(item);
}

function parseHttpUrl(input) {
  const value = input.value.trim();
  if (!value || !input.validity.valid) return null;
  const url = new URL(value);
  return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
}

function displayUrl(url) {
  const path = url.pathname === '/' ? '' : url.pathname;
  return `${url.hostname}${path}${url.search}${url.hash}`;
}

function updatePreview() {
  const name = fieldValue('#name');
  const headline = fieldValue('#headline');
  setText('[data-preview="name"]', name, 'Your Name');
  setText('[data-preview="headline"]', headline, 'Your professional headline');

  const phone = fieldValue('#phone').replace(/^\+?91[\s-]*/, '').trim();
  const emailUsername = fieldValue('#email');
  const emailDomain = document.getElementById('email-domain').value;
  const email = emailUsername
    ? (emailUsername.includes('@') ? emailUsername : `${emailUsername}${emailDomain}`)
    : '';
  const dateOfBirth = fieldValue('#date-of-birth');
  const portfolioUrl = parseHttpUrl(document.getElementById('portfolio'));
  let formattedDateOfBirth = '';
  if (dateOfBirth) {
    const [year, month, day] = dateOfBirth.split('-').map(Number);
    formattedDateOfBirth = new Intl.DateTimeFormat(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(new Date(year, month - 1, day));
  }
  const contact = [
    email,
    phone ? `+91 ${phone}` : '',
    formattedDateOfBirth ? `DOB: ${formattedDateOfBirth}` : '',
    fieldValue('#location')
  ].filter(Boolean).join(' · ');
  setText('[data-preview="contact"]', contact, portfolioUrl ? '' : 'email@example.com · City, Country');
  const portfolioLink = document.getElementById('preview-portfolio');
  const portfolioSeparator = document.getElementById('preview-portfolio-separator');
  portfolioLink.hidden = !portfolioUrl;
  portfolioSeparator.hidden = !portfolioUrl || !contact;
  if (portfolioUrl) {
    const path = portfolioUrl.pathname === '/' ? '' : portfolioUrl.pathname;
    portfolioLink.href = portfolioUrl.href;
    portfolioLink.textContent = `${portfolioUrl.hostname}${path}${portfolioUrl.search}${portfolioUrl.hash}`;
  } else {
    portfolioLink.removeAttribute('href');
    portfolioLink.textContent = '';
  }
  setText('[data-preview="summary"]', fieldValue('#summary'),
    'Your professional summary will appear here. Share what you’re studying, what you’re good at, and the kind of opportunity you’re looking for.');

  const experience = document.getElementById('preview-experience');
  experience.replaceChildren();
  const jobs = readEntries('experience').filter((entry) => Object.values(entry).some(Boolean));
  if (!jobs.length) {
    const empty = document.createElement('p');
    empty.className = 'doc-empty';
    empty.textContent = 'Add experience to show it here.';
    experience.appendChild(empty);
  } else {
    jobs.forEach((job) => appendItem(experience, {
      title: job.title || job.organization || 'Experience',
      subtitle: job.organization && job.title ? job.organization : '',
      dates: job.dates,
      description: job.description
    }));
  }

  const education = document.getElementById('preview-education');
  education.replaceChildren();
  const schools = readEntries('education').filter((entry) => Object.values(entry).some(Boolean));
  if (!schools.length) {
    const empty = document.createElement('p');
    empty.className = 'doc-empty';
    empty.textContent = 'Add your education to show it here.';
    education.appendChild(empty);
  } else {
    schools.forEach((school) => appendItem(education, {
      title: school.degree || school.institution || 'Education',
      subtitle: school.institution && school.degree ? school.institution : '',
      dates: school.dates,
      details: school.details
    }));
  }

  const skillContainer = document.getElementById('preview-skills');
  const skills = fieldValue('#skills').split(',').map((skill) => skill.trim()).filter(Boolean);
  skillContainer.textContent = skills.length ? skills.join('  ·  ') : 'Your skills will appear here.';
  skillContainer.classList.toggle('doc-empty', !skills.length);

  const projects = document.getElementById('preview-projects');
  projects.replaceChildren();
  const projectCards = Array.from(document.querySelectorAll('#projects-list .repeat-card'));
  readEntries('projects').forEach((project, index) => {
    if (!Object.values(project).some(Boolean)) return;
    const projectUrl = parseHttpUrl(projectCards[index].querySelector('[data-key="url"]'));
    appendItem(projects, {
      title: project.name || 'Project',
      description: project.description,
      url: projectUrl
    });
  });

  const preview = document.getElementById('resume-preview');
  preview.style.fontFamily = document.getElementById('font-family').value;
  preview.style.setProperty('--doc-font-size', `${document.getElementById('font-size').value}pt`);
  preview.style.setProperty('--doc-accent', document.getElementById('accent-color').value);
  preview.dataset.template = document.getElementById('template').value;
}

function polishSummary() {
  const summary = document.getElementById('summary');
  const status = document.getElementById('ai-status');
  const original = summary.value.trim();
  if (!original) {
    status.textContent = 'Add a few details about yourself first, then I can help shape them.';
    summary.focus();
    return;
  }

  let polished = original.replace(/\s+/g, ' ').replace(/\s*([.!?])\s*/g, '$1 ');
  polished = polished.trim().replace(/[.!? ]*$/, '.');
  const firstCharacter = polished.charAt(0);
  polished = firstCharacter.toUpperCase() + polished.slice(1);
  if (polished.length > 1) {
    polished = polished.replace(/\bi\b/g, 'I');
  }
  summary.value = polished.slice(0, 700);
  status.textContent = 'Writing cleaned up on this device. Review it and make sure it sounds like you.';
  updatePreview();
}

function printResume() {
  if (!fieldValue('#name')) {
    dialog.close();
    document.getElementById('name').focus();
    return;
  }
  stopCountdown();
  dialog.close();
  window.print();
}

function startCountdown() {
  stopCountdown();
  countdownValue = 15;
  document.getElementById('countdown').textContent = countdownValue;
  document.getElementById('countdown-copy').textContent = 'Your resume will open automatically in 15 seconds.';
  document.getElementById('countdown-ring').style.borderColor = '#d4efed';
  countdownTimer = window.setInterval(() => {
    countdownValue -= 1;
    document.getElementById('countdown').textContent = countdownValue;
    document.getElementById('countdown-copy').textContent = countdownValue > 0
      ? `Your resume will open automatically in ${countdownValue} ${countdownValue === 1 ? 'second' : 'seconds'}.`
      : 'Opening your print view…';
    if (countdownValue <= 0) printResume();
  }, 1000);
}

function stopCountdown() {
  if (countdownTimer !== null) {
    window.clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

document.querySelectorAll('[data-add]').forEach((button) => {
  button.addEventListener('click', () => addEntry(button.dataset.add));
});

const menuToggle = document.getElementById('menu-toggle');
const mainNav = document.getElementById('main-nav');

function closeMobileNav() {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation');
  mainNav.classList.remove('is-open');
}

menuToggle.addEventListener('click', () => {
  const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isExpanded));
  menuToggle.setAttribute('aria-label', isExpanded ? 'Open navigation' : 'Close navigation');
  mainNav.classList.toggle('is-open', !isExpanded);
});
mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMobileNav));

document.addEventListener('click', (event) => {
  if (event.target instanceof HTMLElement && event.target.matches('.remove-entry')) {
    event.target.closest('.repeat-card').remove();
    updatePreview();
  }
});

form.addEventListener('input', updatePreview);
document.getElementById('email').addEventListener('input', (event) => {
  const email = event.currentTarget;
  const match = email.value.match(/^(.+)(@(gmail|yahoo|outlook|hotmail|icloud)\.com)$/i);
  if (match) {
    email.value = match[1];
    document.getElementById('email-domain').value = match[2].toLowerCase();
  }
});
document.getElementById('email-domain').addEventListener('change', updatePreview);
form.addEventListener('focusout', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== 'url') return;
  const value = input.value.trim();
  if (value && !/^[a-z][a-z\d+.-]*:/i.test(value)) {
    input.value = `https://${value}`;
  }
  updatePreview();
});
document.getElementById('font-family').addEventListener('change', updatePreview);
document.getElementById('font-size').addEventListener('input', (event) => {
  document.getElementById('font-size-label').textContent = event.target.value;
  updatePreview();
});
document.getElementById('accent-color').addEventListener('input', updatePreview);
document.getElementById('template').addEventListener('change', updatePreview);
document.getElementById('polish-summary').addEventListener('click', polishSummary);
document.getElementById('preview-print').addEventListener('click', () => {
  if (!fieldValue('#name')) {
    document.getElementById('name').focus();
    return;
  }
  window.print();
});
document.getElementById('download-now').addEventListener('click', printResume);
document.getElementById('close-dialog').addEventListener('click', () => {
  stopCountdown();
  dialog.close();
});
dialog.addEventListener('cancel', stopCountdown);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  updatePreview();
  dialog.showModal();
  startCountdown();
});

updatePreview();
