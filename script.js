/* Axcenta runtime configuration. Add live values before production launch.
   mailTo: the inbox that receives enquiries. The contact form opens the visitor's own email app
   with To, Subject and Body already filled in (free, no server, no account needed).
   web3FormsAccessKey (optional, free tier): if set, the form sends in the background instead. */
const SITE_CONFIG = {
  mailTo: 'info@axcenta.com', // TODO: confirm the real enquiries inbox before going live
  web3FormsAccessKey: '', formEndpoint: '', bookingUrl: '', email: '', phone: ''
};
if (!SITE_CONFIG.email) SITE_CONFIG.email = SITE_CONFIG.mailTo;
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle'); const nav = document.querySelector('#site-nav');
  if (toggle && nav) toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); });
  document.querySelectorAll('[data-booking]').forEach((button) => button.addEventListener('click', (event) => {
    if (SITE_CONFIG.bookingUrl) { event.preventDefault(); window.open(SITE_CONFIG.bookingUrl, '_blank', 'noopener,noreferrer'); }
    else if (location.pathname.endsWith('contact.html')) { event.preventDefault(); document.querySelector('#contact-form')?.scrollIntoView({behavior:'smooth'}); document.querySelector('#first-name')?.focus(); }
  }));
  const interest = new URLSearchParams(location.search).get('interest'); const note = document.querySelector('#contact-form textarea[name="message"]');
  if (interest === 'axceon-mbss' && note && !note.value.trim()) note.value = 'I’d like to explore Axceon MBSS (Managed Business Success Solutions) for our business. Our main challenge right now is: ';
  document.querySelectorAll('#contact-form input, #contact-form textarea').forEach((field) => {
    const updateMarker = () => field.closest('label')?.classList.toggle('is-filled', field.value.trim() !== '');
    field.addEventListener('input', updateMarker); field.addEventListener('change', updateMarker); updateMarker();
  });
  const scheduleDate = document.querySelector('#preferred-date'); const scheduleTime = document.querySelector('#preferred-time');
  if (scheduleDate) { const now = new Date(); scheduleDate.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  /* Direct contact buttons stay hidden until a real phone or email is set in SITE_CONFIG. */
  document.querySelectorAll('[data-contact-link]').forEach((link) => {
    const kind = link.dataset.contactLink; const value = SITE_CONFIG[kind];
    if (!value) return;
    link.href = kind === 'email' ? `mailto:${value}` : `tel:${value.replace(/\s+/g, '')}`; link.hidden = false;
    link.closest('[data-direct-contact]')?.removeAttribute('hidden');
  });
  const form = document.querySelector('#contact-form'); const message = document.querySelector('#form-message');
  const fallback = document.querySelector('#mail-fallback');
  const val = (name) => (form?.elements[name]?.value || '').trim();
  const buildMail = () => {
    const company = val('company'); const when = [val('preferred_date'), val('preferred_time')].filter(Boolean).join(' at ');
    const subject = `${interest === 'axceon-mbss' ? 'Axceon MBSS enquiry' : 'Discovery call request'} – ${company}`;
    const body = [
      'Hello Axcenta team,', '',
      'What I would like to fix first:', val('message'), '',
      `Name: ${val('full_name')}`, `Company: ${company}`,
      val('email') ? `Email: ${val('email')}` : null, val('phone') ? `Phone / WhatsApp: ${val('phone')}` : null,
      when ? `Preferred call time: ${when}` : null, '',
      'Sent from the contact form on axcenta.com'
    ].filter((line) => line !== null).join('\n');
    const to = SITE_CONFIG.mailTo; const q = encodeURIComponent;
    return { to, subject, body,
      mailto: `mailto:${to}?subject=${q(subject)}&body=${q(body)}`,
      gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}&su=${q(subject)}&body=${q(body)}`,
      outlook: `https://outlook.office.com/mail/deeplink/compose?to=${q(to)}&subject=${q(subject)}&body=${q(body)}` };
  };
  if (form && message) form.addEventListener('submit', async (event) => { event.preventDefault();
    const email = form.elements.email; const phone = form.elements.phone; const contactError = document.querySelector('#contact-method-error');
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!val('email') && !val('phone')) { if (contactError) { contactError.hidden = false; contactError.textContent = 'Please provide either a work email or a phone / WhatsApp number.'; } email?.focus(); return; }
    if (contactError) contactError.hidden = true;
    const schedule = form.elements.preferred_schedule; if (schedule) schedule.value = val('preferred_date') ? `${val('preferred_date')}${val('preferred_time') ? 'T' + val('preferred_time') : ''}` : '';
    const submit = form.querySelector('[type="submit"]'); const label = submit.textContent;
    if (SITE_CONFIG.formEndpoint || SITE_CONFIG.web3FormsAccessKey) {
      submit.disabled = true; submit.textContent = 'Sending…';
      try { const data = new FormData(form); if (SITE_CONFIG.web3FormsAccessKey) { data.append('access_key', SITE_CONFIG.web3FormsAccessKey); data.append('subject', buildMail().subject); }
        const response = await fetch(SITE_CONFIG.formEndpoint || 'https://api.web3forms.com/submit', {method:'POST',body:data,headers:{Accept:'application/json'}});
        if (!response.ok) throw new Error('Submission failed');
        message.textContent = 'Thank you. Your message has been received, and a senior consultant will reply within one business day.'; message.hidden = false; form.reset(); form.querySelectorAll('label').forEach((l) => l.classList.remove('is-filled')); }
      catch (_) { showMailFallback(true); }
      finally { submit.disabled = false; submit.textContent = label; }
      return;
    }
    if (!SITE_CONFIG.mailTo) { message.textContent = 'The enquiry inbox is not configured yet.'; message.hidden = false; return; }
    showMailFallback(false); window.location.href = buildMail().mailto;
  });
  function showMailFallback(failed) {
    if (!fallback) return; const m = buildMail();
    fallback.querySelector('[data-mail-intro]').textContent = failed
      ? 'We couldn’t send your message from this page. Please email it to us instead—it’s already written for you.'
      : 'Your email app should now open with your message ready. Just press Send.';
    fallback.querySelector('[data-mail-gmail]').href = m.gmail; fallback.querySelector('[data-mail-outlook]').href = m.outlook;
    fallback.querySelectorAll('[data-mail-to]').forEach((el) => { el.textContent = m.to; if (el.tagName === 'A') el.href = `mailto:${m.to}`; });
    fallback.hidden = false; message.hidden = true; fallback.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  }
  document.querySelector('[data-mail-copy]')?.addEventListener('click', async (event) => {
    const m = buildMail(); const btn = event.currentTarget;
    try { await navigator.clipboard.writeText(`To: ${m.to}\nSubject: ${m.subject}\n\n${m.body}`); btn.textContent = 'Copied ✓'; }
    catch (_) { btn.textContent = 'Copy failed—select the address above'; }
    setTimeout(() => { btn.textContent = 'Copy message'; }, 2500);
  });
  const canvas = document.querySelector('#wave-canvas'); if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d'); let w=0,h=0,t=0,raf; const resize=()=>{w=canvas.width=innerWidth;h=canvas.height=innerHeight}; const draw=()=>{ctx.clearRect(0,0,w,h);ctx.strokeStyle='rgba(38,122,59,.08)';for(let y=-20;y<h+40;y+=28){ctx.beginPath();for(let x=-20;x<w+40;x+=32){const py=y+Math.sin(x*.012+t+y*.01)*8;x===-20?ctx.moveTo(x,py):ctx.lineTo(x,py)}ctx.stroke()}t+=.006;raf=requestAnimationFrame(draw)}; addEventListener('resize',resize,{passive:true});resize();document.addEventListener('visibilitychange',()=>document.hidden?cancelAnimationFrame(raf):draw());draw();
});
/* Team photos: fall back to initials if a photo cannot load. */
document.querySelectorAll('.team-grid .photo img, .avatar img').forEach((img) => {
  const fail = () => img.classList.add('failed');
  if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener('error', fail);
});
