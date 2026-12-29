window.lucide?.createIcons();
for (const button of document.querySelectorAll('.fit-login-eye')) {
  button.addEventListener('click', () => {
    const field = document.getElementById(button.getAttribute('aria-controls'));
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(show));
    button.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    const icon = document.createElement('i');
    icon.dataset.lucide = show ? 'eye-off' : 'eye';
    button.replaceChildren(icon);
    window.lucide?.createIcons();
  });
}
const account = document.querySelector('.fit-account');
if (account) {
  document.addEventListener('click', event => {
    if (!account.contains(event.target)) account.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && account.open) {
      account.open = false;
      account.querySelector('summary').focus();
    }
  });
}
