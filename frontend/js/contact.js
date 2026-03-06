// ============================================================
// Contact form — validation and submission
// ============================================================

const CONTACT_API = 'http://localhost:8000/contact';

const form       = document.getElementById('contactForm');
const submitBtn  = document.getElementById('contactSubmit');
const formError  = document.getElementById('formError');
const successEl  = document.getElementById('contactSuccess');

const nameInput    = document.getElementById('contactName');
const emailInput   = document.getElementById('contactEmail');
const messageInput = document.getElementById('contactMessage');

const nameError    = document.getElementById('nameError');
const emailError   = document.getElementById('emailError');
const messageError = document.getElementById('messageError');

if (!form) return; // guard: section not present on page

// ---- validation helpers ----

function validateEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function clearErrors() {
  [nameError, emailError, messageError, formError].forEach(el => {
    if (el) el.textContent = '';
  });
  [nameInput, emailInput, messageInput].forEach(el => {
    if (el) el.style.borderBottomColor = '';
  });
}

function showFieldError(input, errorEl, message) {
  if (errorEl) errorEl.textContent = message;
  if (input)   input.style.borderBottomColor = '#E05B5B';
}

function validate() {
  let valid = true;

  if (!nameInput.value.trim()) {
    showFieldError(nameInput, nameError, 'Name is required.');
    valid = false;
  }

  if (!emailInput.value.trim()) {
    showFieldError(emailInput, emailError, 'Email is required.');
    valid = false;
  } else if (!validateEmail(emailInput.value)) {
    showFieldError(emailInput, emailError, 'Enter a valid email address.');
    valid = false;
  }

  if (!messageInput.value.trim()) {
    showFieldError(messageInput, messageError, 'Message is required.');
    valid = false;
  }

  return valid;
}

// ---- submission ----

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  if (!validate()) return;

  submitBtn.textContent = 'Sending...';
  submitBtn.classList.add('btn--loading');
  if (formError) formError.textContent = '';

  let succeeded = false;

  try {
    const response = await fetch(CONTACT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:    nameInput.value.trim(),
        email:   emailInput.value.trim(),
        message: messageInput.value.trim(),
      }),
    });

    if (response.ok) {
      succeeded = true;
      form.hidden = true;
      if (successEl) successEl.hidden = false;
    } else if (response.status === 422) {
      if (formError) formError.textContent = 'Please check your inputs and try again.';
    } else if (response.status === 429) {
      if (formError) formError.textContent = 'Too many messages sent. Please try again later.';
    } else {
      if (formError) formError.textContent = 'Something went wrong. Please try again.';
    }
  } catch {
    if (formError) formError.textContent = 'Could not reach the server. Please try again later.';
  } finally {
    if (!succeeded) {
      submitBtn.textContent = 'Send message';
      submitBtn.classList.remove('btn--loading');
    }
  }
});

// Clear field errors on input
[nameInput, emailInput, messageInput].forEach((input, i) => {
  if (!input) return;
  const errEl = [nameError, emailError, messageError][i];
  input.addEventListener('input', () => {
    if (errEl) errEl.textContent = '';
    input.style.borderBottomColor = '';
  });
});
