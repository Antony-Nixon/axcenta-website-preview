/* Axcenta runtime configuration. Add live values before production launch. */
const SITE_CONFIG = { formEndpoint: '', web3FormsAccessKey: '', bookingUrl: '', email: '', phone: '' };
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle'); const nav = document.querySelector('#site-nav');
  if (toggle && nav) toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); });
  document.querySelectorAll('[data-booking]').forEach((button) => button.addEventListener('click', (event) => {
    if (SITE_CONFIG.bookingUrl) { event.preventDefault(); window.open(SITE_CONFIG.bookingUrl, '_blank', 'noopener,noreferrer'); }
    else if (location.pathname.endsWith('contact.html')) { event.preventDefault(); document.querySelector('#contact-form')?.scrollIntoView({behavior:'smooth'}); document.querySelector('#first-name')?.focus(); }
  }));
  document.querySelectorAll('#contact-form input, #contact-form textarea').forEach((field) => {
    const updateMarker = () => field.closest('label')?.classList.toggle('is-filled', field.value.trim() !== '');
    field.addEventListener('input', updateMarker); field.addEventListener('change', updateMarker); updateMarker();
  });
  const scheduleDate = document.querySelector('#preferred-date'); const scheduleTime = document.querySelector('#preferred-time');
  if (scheduleDate) { const now = new Date(); scheduleDate.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  document.querySelectorAll('[data-contact-link]').forEach((link) => {
    const kind = link.dataset.contactLink; const value = SITE_CONFIG[kind];
    if (value) { link.href = kind === 'email' ? `mailto:${value}` : `tel:${value}`; link.classList.remove('is-disabled'); }
    else link.classList.add('is-disabled');
    link.addEventListener('click', (event) => { if (!SITE_CONFIG[kind]) { event.preventDefault(); const error = document.querySelector('#contact-method-error'); if (error) { error.hidden = false; error.textContent = `Add the live ${kind} in SITE_CONFIG to enable this contact button.`; } } });
  });
  const form = document.querySelector('#contact-form'); const message = document.querySelector('#form-message');
  if (form && message) form.addEventListener('submit', async (event) => { event.preventDefault();
    const email = form.elements.email; const phone = form.elements.phone; const contactError = document.querySelector('#contact-method-error');
    const hasContact = email?.value.trim() || phone?.value.trim();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!hasContact) { if (contactError) { contactError.hidden = false; contactError.textContent = 'Please provide either a work email or a phone / WhatsApp number.'; } (email || phone)?.focus(); return; }
    if (contactError) contactError.hidden = true;
    const schedule = form.elements.preferred_schedule; if (schedule && scheduleDate?.value && scheduleTime?.value) schedule.value = `${scheduleDate.value}T${scheduleTime.value}`;
    const submit = form.querySelector('[type="submit"]'); submit.disabled = true; submit.textContent = 'Sending…';
    try { if (SITE_CONFIG.formEndpoint || SITE_CONFIG.web3FormsAccessKey) { const data = new FormData(form); if (SITE_CONFIG.web3FormsAccessKey) data.append('access_key', SITE_CONFIG.web3FormsAccessKey); const response = await fetch(SITE_CONFIG.formEndpoint || 'https://api.web3forms.com/submit', {method:'POST',body:data,headers:{Accept:'application/json'}}); if (!response.ok) throw new Error('Submission failed'); message.textContent = 'Thank you. Your message has been received, and our team will be in touch shortly.'; } else message.textContent = 'Thanks for sharing your goals. Add the live form endpoint in SITE_CONFIG to enable delivery, then we can follow up with your tailored next steps.'; message.hidden = false; form.reset(); form.querySelectorAll('label').forEach((label) => label.classList.remove('is-filled')); }
    catch (_) { message.textContent = 'We could not send your message right now. Please check the form configuration and try again.'; message.hidden = false; }
    finally { submit.disabled = false; submit.textContent = 'Request My Free Roadmap'; }
  });
  const canvas = document.querySelector('#wave-canvas'); if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d'); let w=0,h=0,t=0,raf; const resize=()=>{w=canvas.width=innerWidth;h=canvas.height=innerHeight}; const draw=()=>{ctx.clearRect(0,0,w,h);ctx.strokeStyle='rgba(38,122,59,.08)';for(let y=-20;y<h+40;y+=28){ctx.beginPath();for(let x=-20;x<w+40;x+=32){const py=y+Math.sin(x*.012+t+y*.01)*8;x===-20?ctx.moveTo(x,py):ctx.lineTo(x,py)}ctx.stroke()}t+=.006;raf=requestAnimationFrame(draw)}; addEventListener('resize',resize,{passive:true});resize();document.addEventListener('visibilitychange',()=>document.hidden?cancelAnimationFrame(raf):draw());draw();
});
