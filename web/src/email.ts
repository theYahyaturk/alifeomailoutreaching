import { Env, Lead, Template } from './types';

export function renderTemplate(template: Template, lead: Partial<Lead>): { subject: string; html: string; text: string } {
  const vars: Record<string, string> = {
    business_name: lead.business_name || 'Team',
    category: lead.category || 'home decor',
    address: lead.address || '',
    city: (lead.address || '').split(',').slice(-2, -1)[0]?.trim() || lead.address || 'your city',
    website: lead.website || '',
  };

  const replaceVars = (str: string) =>
    str.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? '');

  const subject = replaceVars(template.subject);
  const bodyHtml = replaceVars(template.html_body);

  const bannerBlock = template.banner_image_url
    ? `<p><img src="${template.banner_image_url}" alt="Alifeo" style="max-width:520px;width:100%;height:auto;border-radius:6px;" /></p>`
    : '';

  // Clean 1-to-1 personal email HTML (no marketing <table> wrapper) so Gmail lands in Primary instead of Promotions
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#222222;">
${bodyHtml}
${bannerBlock}
</div>`;

  const text = bodyHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<li>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { subject, html, text };
}

export async function personalizeWithGemini(
  apiKey: string,
  lead: Partial<Lead>,
  baseSubject: string,
  baseBodyHtml: string,
  customPrompt?: string
): Promise<{ subject: string; html_body: string }> {
  const prompt = customPrompt
    ? `${customPrompt}

Context:
- Brand: Alifeo (in-house brass & metal home decor manufacturer from Moradabad, the Brass City of India)
- Sender: suppler@alifeo.com
- Target Business: ${lead.business_name || '{{business_name}}'} (${lead.category || '{{category}}'}, ${lead.address || '{{address}}'})
- Rules for Gmail Primary Inbox: Write like a short, natural 1-to-1 personal email (3-4 short paragraphs, NO bullet lists, NO marketing buzzwords like "wholesale pricing", "lookbook", "discount", "no middlemen", and NO "reply no thanks" footer).
Return ONLY valid JSON with keys "subject" and "html_body" (simple <p> tags only, no markdown fences).`
    : `Rewrite this as a short, natural 1-to-1 personal B2B email (3-4 short <p> paragraphs) so it lands in Gmail Primary Inbox instead of Promotions.
Rules:
- Keep Alifeo's core intro (in-house brass & metal decor manufacturer from Moradabad, Brass City of India, custom pieces & direct manufacturing).
- NO bullet lists (<ul>/<li>), NO promotional words ("wholesale pricing", "lookbook", "discount", "no middlemen"), and NO "reply no thanks" footer.
- End with a simple conversational question like "Would it be okay if I share a few product photos?"
Recipient: ${lead.business_name} | Category: ${lead.category || 'home decor'} | Location: ${lead.address || 'N/A'}
Base Subject: ${baseSubject}
Base HTML Body: ${baseBodyHtml}
Return ONLY valid JSON with keys "subject" and "html_body" (simple <p> tags only, no markdown fences).`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as any;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    subject: parsed.subject || baseSubject,
    html_body: parsed.html_body || baseBodyHtml,
  };
}

export async function sendEmailViaResend(
  env: Env,
  params: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    fromName?: string;
    fromEmail?: string;
    replyTo?: string;
    inReplyToThreadId?: string;
  }
): Promise<{ success: boolean; resendId?: string; error?: string }> {
  const fromEmail = params.fromEmail || 'suppler@alifeo.com';
  const fromName = params.fromName || 'Alifeo Decor';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [params.to],
      reply_to: params.replyTo || fromEmail,
      subject: params.subject,
      html: params.html,
      ...(params.text ? { text: params.text } : {}),
    }),
  });

  const resData = (await res.json()) as any;
  if (!res.ok) {
    return { success: false, error: resData.message || JSON.stringify(resData) };
  }

  // Sync outbound email to mail.alifeo.com (MAIL_DB) so it appears in Sent folder
  if (env.MAIL_DB) {
    try {
      const emailId = `suppler_${crypto.randomUUID()}`;
      const threadId = params.inReplyToThreadId || resData.id || emailId;
      const now = new Date().toISOString();
      const plainSnippet = params.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);

      await env.MAIL_DB.prepare(`
        INSERT INTO emails (
          id, message_id, thread_id, direction, folder,
          sender, sender_name, recipient, subject, snippet,
          text_body, html_body, is_read, is_starred, has_attachments, created_at
        ) VALUES (?, ?, ?, 'outbound', 'sent', ?, ?, ?, ?, ?, ?, ?, 1, 0, 0, ?)
      `)
        .bind(
          emailId,
          resData.id || null,
          threadId,
          fromEmail,
          fromName,
          params.to,
          params.subject,
          plainSnippet,
          plainSnippet,
          params.html,
          now
        )
        .run();
    } catch (err) {
      console.warn('[MAIL_DB] Outbound sync warning:', err);
    }
  }

  return { success: true, resendId: resData.id };
}
