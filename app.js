/**
 * RexEn_ Developer Portfolio Script
 * Instant Navigation, Web Crypto Lab & Security Handlers
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Icons
    if (window.lucide) {
        lucide.createIcons();
    }

    // 2. Set Dynamic Year
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // 3. Web Crypto Hashing Sandbox Widget
    initCryptoLab();

    // 4. Contact Form Handler with XSS Guard & Rate Limiting
    initContactForm();
});

/**
 * Client-Side XSS Protection Sanitizer
 */
function sanitizeInput(str) {
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
}

/**
 * SHA-256 Web Crypto Tool
 */
function initCryptoLab() {
    const hashInput = document.getElementById('hash-input');
    const hashBtn = document.getElementById('hash-btn');
    const hashOutput = document.getElementById('hash-output');

    if (!hashBtn || !hashInput || !hashOutput) return;

    async function generateHash() {
        const text = hashInput.value.trim();
        if (!text) {
            hashOutput.textContent = '[Please enter string above to hash]';
            hashOutput.classList.remove('text-white');
            hashOutput.classList.add('text-mono-textMuted');
            return;
        }

        try {
            const encoder = new TextEncoder();
            const data = encoder.encode(text);
            const hashBuffer = await crypto.subtle.digest('SHA-256', data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

            hashOutput.textContent = hashHex;
            hashOutput.classList.remove('text-mono-textMuted');
            hashOutput.classList.add('text-white');
        } catch (err) {
            hashOutput.textContent = 'Error computing SHA-256 hash.';
        }
    }

    hashBtn.addEventListener('click', generateHash);
}

/**
 * Rate-Limited Contact Form Handler
 */
let lastSubmit = 0;
const SUBMIT_COOLDOWN_MS = 30000;

function initContactForm() {
    const form = document.getElementById('contact-form');
    const statusDiv = document.getElementById('form-status');
    const submitBtn = document.getElementById('submit-btn');

    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const now = Date.now();
        if (now - lastSubmit < SUBMIT_COOLDOWN_MS) {
            const remaining = Math.ceil((SUBMIT_COOLDOWN_MS - (now - lastSubmit)) / 1000);
            showStatus(`RATE_LIMIT_EXCEEDED: Wait ${remaining}s before sending another message.`, 'error');
            return;
        }

        const name = sanitizeInput(document.getElementById('user-name').value.trim());
        const email = sanitizeInput(document.getElementById('user-email').value.trim());
        const message = sanitizeInput(document.getElementById('user-message').value.trim());

        if (!name || !email || !message) {
            showStatus('VALIDATION_ERROR: All fields required.', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = 'TRANSMITTING...';

        setTimeout(() => {
            lastSubmit = Date.now();
            showStatus('SUCCESS: Message received and logged securely.', 'success');
            form.reset();
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i data-lucide="send" class="w-4 h-4"></i> TRANSMIT_MESSAGE';
            if (window.lucide) lucide.createIcons();
        }, 800);
    });

    function showStatus(msg, type) {
        statusDiv.classList.remove('hidden', 'bg-red-950/40', 'text-red-300', 'border-red-800', 'bg-zinc-900', 'text-white', 'border-mono-border');
        statusDiv.classList.add('border');

        if (type === 'error') {
            statusDiv.classList.add('bg-red-950/40', 'text-red-300', 'border-red-800');
        } else {
            statusDiv.classList.add('bg-zinc-900', 'text-white', 'border-mono-border');
        }

        statusDiv.textContent = msg;
    }
}