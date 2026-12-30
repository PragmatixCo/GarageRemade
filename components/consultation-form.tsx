'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { business, services } from '@/lib/content';
import { currentCampaign } from './campaign';

type Props = { requestId: string; selected: string; canSubmit: boolean; initialNotice: string };

export function ConsultationForm({ requestId, selected, canSubmit, initialNotice }: Props) {
  const request = useRef<{ id: string; input: string | null }>({ id: requestId, input: null });
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState(initialNotice);
  const [sent, setSent] = useState(false);
  const [offerDraft, setOfferDraft] = useState(false);
  const [draftAvailable, setDraftAvailable] = useState(false);

  useEffect(() => {
    if (!canSubmit) setDraftAvailable(true);
  }, [canSubmit]);

  function openEmailDraft(inputs: FormData) {
    const service = services.find(({ slug }) => slug === inputs.get('service'))?.title ?? 'Not sure yet';
    const body = `Name: ${inputs.get('name')}\nEmail: ${inputs.get('email')}\nPhone: ${inputs.get('phone') || 'Not supplied'}\nMunicipality: ${inputs.get('municipality')}\nService: ${service}\n\n${inputs.get('details')}`;
    location.href = `mailto:${business.email}?subject=${encodeURIComponent('GarageRemade consultation request')}&body=${encodeURIComponent(body)}`;
    setMessage('Send the draft from your email app, or call us if it doesn’t open.');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    if (!canSubmit) {
      openEmailDraft(formData);
      return;
    }
    const inputs = new URLSearchParams();
    for (const [key, value] of formData) if (key !== 'id' && typeof value === 'string') inputs.append(key, value);
    for (const [key, value] of Object.entries(currentCampaign())) inputs.set(key, value);
    const input = inputs.toString();
    if (request.current.input !== null && request.current.input !== input) request.current.id = crypto.randomUUID();
    request.current.input = input;
    inputs.set('id', request.current.id);
    saving.current = true;
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/consultation', { method: 'POST', body: inputs, headers: { Accept: 'application/json' } });
      const result = await response.json();
      if (!response.ok) {
        // A rejection with a known response can be corrected and sent as a fresh request.
        if ([400, 403, 409, 413, 415, 429].includes(response.status)) request.current = { id: crypto.randomUUID(), input: null };
        setOfferDraft(response.status >= 500);
        setMessage(result.message ?? 'Please try again, email us or call us.');
        return;
      }
      setSent(true);
      setOfferDraft(false);
      form.reset();
      setMessage('Your request was received. We’ll use your contact details to follow up.');
    } catch {
      setOfferDraft(true);
      setMessage('We couldn’t confirm receipt. Try again, or contact us by phone or email.');
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  if (!canSubmit && !draftAvailable) return null;

  return (
    <form className="gr-card gr-stack contact-form" action="/api/consultation" method="post" onSubmit={submit} aria-describedby="contact-privacy" onInput={() => !sent && setMessage('')}>
      <input type="hidden" name="id" value={requestId} />
      <fieldset disabled={pending || sent} className="gr-stack contact-fields">
        <legend>Tell us about your project</legend>
        <div className="gr-field"><label htmlFor="name">Name</label><input id="name" name="name" required maxLength={100} autoComplete="name" /></div>
        <div className="contact-row">
          <div className="gr-field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required maxLength={254} autoComplete="email" /></div>
          <div className="gr-field"><label htmlFor="phone">Phone <span className="gr-meta">(optional)</span></label><input id="phone" name="phone" type="tel" maxLength={30} autoComplete="tel" /></div>
        </div>
        <div className="contact-row">
          <div className="gr-field"><label htmlFor="municipality">Municipality</label><input id="municipality" name="municipality" required maxLength={100} autoComplete="address-level2" /></div>
          <div className="gr-field"><label htmlFor="service">What interests you?</label><select id="service" name="service" defaultValue={selected}><option value="not-sure">I’m still deciding</option>{services.map(({ slug, title }) => <option value={slug} key={slug}>{title}</option>)}</select></div>
        </div>
        <div className="gr-field"><label htmlFor="details">What would you like to improve?</label><textarea id="details" name="details" required rows={4} maxLength={1500} /></div>
        <div hidden><label htmlFor="website">Leave this field blank</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
        <div className="gr-row">
          <button className="gr-button" type="submit">{pending ? 'Sending…' : canSubmit ? 'Request a consultation' : 'Open email draft'}</button>
          {offerDraft && <button className="gr-button gr-button--secondary" type="button" onClick={(event) => {
            const form = event.currentTarget.form;
            if (form?.reportValidity()) openEmailDraft(new FormData(form));
          }}>Open email draft</button>}
        </div>
      </fieldset>
      <p id="contact-privacy" className="gr-meta">We’ll use your details to respond to your request. <a href="/privacy">Read the privacy notice</a>.</p>
      <p className="form-feedback" role="status" aria-live="polite">{message}</p>
    </form>
  );
}
