import { Env, Lead, Template } from './types';
import { getTokenFromRequest, signToken, verifyToken } from './auth';
import { personalizeWithGemini, renderTemplate, sendEmailViaResend } from './email';
import { renderAppHtml } from './ui';

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const BLOCKED_SUBSTRINGS = [
  'noreply',
  'no-reply',
  'donotreply',
  'sentry.io',
  'wixpress.com',
  'example.com',
  'domain.com',
  'yourdomain',
  'email.com',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
];

function isValidEmail(email: string): boolean {
  if (!email || !EMAIL_RE.test(email)) return false;
  const lower = email.toLowerCase();
  return !BLOCKED_SUBSTRINGS.some((bad) => lower.includes(bad));
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...headers,
    },
  });
}

async function getSettingsMap(db: D1Database): Promise<Record<string, string>> {
  const { results } = await db.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
  const map: Record<string, string> = {};
  for (const r of results || []) {
    map[r.key] = r.value;
  }
  return map;
}

async function getDefaultTemplate(db: D1Database): Promise<Template> {
  const row = await db.prepare('SELECT * FROM templates ORDER BY is_default DESC, updated_at DESC LIMIT 1').first<Template>();
  if (row) return row;
  return {
    id: 'default_alifeo_brass',
    name: 'Alifeo Brass City B2B Pitch',
    subject: 'In-house Brass & Metal Decor Manufacturing from Moradabad — {{business_name}}',
    html_body: '<p>Hi {{business_name}} Team,</p><p>We are Alifeo, an in-house brass decor manufacturer from Moradabad (Brass City of India).</p>',
    banner_image_url: '',
    is_default: 1,
    updated_at: new Date().toISOString(),
  };
}

async function sendToLead(env: Env, lead: Lead, settings: Record<string, string>, template: Template): Promise<{ success: boolean; error?: string }> {
  let subject = template.subject;
  let htmlBody = template.html_body;

  if (settings.ai_personalize === 'true' && env.GEMINI_API_KEY) {
    try {
      const personalized = await personalizeWithGemini(env.GEMINI_API_KEY, lead, subject, htmlBody);
      subject = personalized.subject;
      htmlBody = personalized.html_body;
    } catch (aiErr) {
      console.warn('[Gemini] Falling back to base template:', aiErr);
    }
  }

  const rendered = renderTemplate({ ...template, subject, html_body: htmlBody }, lead);
  const res = await sendEmailViaResend(env, {
    to: lead.email,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    fromName: settings.from_name || 'Alifeo Decor',
    fromEmail: settings.from_email || 'suppler@alifeo.com',
  });

  const now = new Date().toISOString();
  if (res.success) {
    await env.DB.prepare("UPDATE leads SET status = 'sent', resend_id = ?, error_msg = '', sent_at = ? WHERE id = ?")
      .bind(res.resendId || '', now, lead.id)
      .run();
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('last_sent_at', ?)")
      .bind(now)
      .run();
    return { success: true };
  } else {
    await env.DB.prepare("UPDATE leads SET status = 'failed', error_msg = ? WHERE id = ?")
      .bind(res.error || 'Unknown error', lead.id)
      .run();
    return { success: false, error: res.error };
  }
}

async function runDripCycle(env: Env, force = false): Promise<{ ran: boolean; reason?: string; sentTo?: string; error?: string }> {
  const settings = await getSettingsMap(env.DB);
  if (!force && settings.drip_enabled !== 'true') {
    return { ran: false, reason: 'Drip is paused' };
  }

  const dailyLimit = Number(settings.daily_limit || 35);
  const gapMinutes = Number(settings.gap_minutes || 15);
  const todayPrefix = new Date().toISOString().slice(0, 10);

  const sentTodayRow = await env.DB.prepare("SELECT COUNT(*) as cnt FROM leads WHERE status = 'sent' AND sent_at LIKE ?")
    .bind(`${todayPrefix}%`)
    .first<{ cnt: number }>();
  const sentToday = sentTodayRow?.cnt || 0;

  if (!force && sentToday >= dailyLimit) {
    return { ran: false, reason: `Daily limit reached (${sentToday}/${dailyLimit})` };
  }

  if (!force && settings.last_sent_at) {
    const elapsedMs = Date.now() - new Date(settings.last_sent_at).getTime();
    if (elapsedMs < gapMinutes * 60 * 1000) {
      const waitMins = Math.ceil((gapMinutes * 60 * 1000 - elapsedMs) / 60000);
      return { ran: false, reason: `Waiting ${waitMins}m for gap (${gapMinutes}m)` };
    }
  }

  const nextLead = await env.DB.prepare("SELECT * FROM leads WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1").first<Lead>();
  if (!nextLead) {
    return { ran: false, reason: 'No queued leads remaining' };
  }

  const template = await getDefaultTemplate(env.DB);
  const result = await sendToLead(env, nextLead, settings, template);
  return {
    ran: true,
    sentTo: nextLead.email,
    error: result.error,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/' && request.method === 'GET') {
      return new Response(renderAppHtml(), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (path === '/api/login' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { password?: string };
      if (!body.password || body.password !== env.ADMIN_PASSWORD) {
        return json({ error: 'Invalid password' }, 401);
      }
      const token = await signToken({ role: 'admin' }, env.JWT_SECRET);
      return json(
        { ok: true },
        200,
        {
          'Set-Cookie': `alifeo_suppler_token=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${86400 * 7}`,
        }
      );
    }

    if (path === '/api/logout' && request.method === 'POST') {
      return json(
        { ok: true },
        200,
        {
          'Set-Cookie': 'alifeo_suppler_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
        }
      );
    }

    // Auth check for all other /api/* routes
    if (path.startsWith('/api/')) {
      const token = getTokenFromRequest(request);
      const user = token ? await verifyToken(token, env.JWT_SECRET) : null;
      if (!user) {
        return json({ error: 'Unauthorized' }, 401);
      }
    }

    if (path === '/api/me' && request.method === 'GET') {
      return json({ ok: true, role: 'admin', geminiEnabled: Boolean(env.GEMINI_API_KEY) });
    }

    if (path === '/api/stats' && request.method === 'GET') {
      const todayPrefix = new Date().toISOString().slice(0, 10);
      const counts = await env.DB.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'queued' THEN 1 ELSE 0 END) as queued,
          SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
          SUM(CASE WHEN status = 'sent' AND sent_at LIKE ? THEN 1 ELSE 0 END) as sentToday
        FROM leads
      `)
        .bind(`${todayPrefix}%`)
        .first<any>();

      let inboxCount = 0;
      if (env.MAIL_DB) {
        try {
          const inboxRow = await env.MAIL_DB.prepare(
            "SELECT COUNT(*) as cnt FROM emails WHERE direction = 'inbound' AND LOWER(recipient) LIKE '%suppler@alifeo.com%'"
          ).first<{ cnt: number }>();
          inboxCount = inboxRow?.cnt || 0;
        } catch {
          inboxCount = 0;
        }
      }

      const settings = await getSettingsMap(env.DB);
      return json({
        total: counts?.total || 0,
        queued: counts?.queued || 0,
        sent: counts?.sent || 0,
        failed: counts?.failed || 0,
        sentToday: counts?.sentToday || 0,
        inboxCount,
        settings,
      });
    }

    if (path === '/api/leads' && request.method === 'GET') {
      const status = url.searchParams.get('status') || '';
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();

      let sql = 'SELECT * FROM leads';
      const binds: string[] = [];
      const conditions: string[] = [];

      if (status && status !== 'all') {
        conditions.push('status = ?');
        binds.push(status);
      }
      if (q) {
        conditions.push('(LOWER(business_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(category) LIKE ? OR LOWER(address) LIKE ?)');
        const like = `%${q}%`;
        binds.push(like, like, like, like);
      }
      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }
      sql += ' ORDER BY created_at DESC LIMIT 500';

      const { results } = await env.DB.prepare(sql).bind(...binds).all<Lead>();
      return json({ leads: results || [] });
    }

    if (path === '/api/leads/upload' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { leads?: any[]; batchName?: string };
      const rows = Array.isArray(body.leads) ? body.leads : [];
      const batchName = body.batchName || `upload_${new Date().toISOString().slice(0, 10)}`;
      const now = new Date().toISOString();

      let inserted = 0;
      let skipped = 0;
      const seen = new Set<string>();

      for (const r of rows) {
        const rawEmail = String(r.emails || r.email || '');
        const candidates = rawEmail
          .split(/[,;\s]+/)
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean);
        const validEmail = candidates.find((e) => isValidEmail(e) && !seen.has(e));
        if (!validEmail) {
          skipped++;
          continue;
        }
        seen.add(validEmail);

        const id = `lead_${crypto.randomUUID()}`;
        const res = await env.DB.prepare(`
          INSERT OR IGNORE INTO leads (
            id, business_name, email, category, address, website, phone, status, batch_name, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?)
        `)
          .bind(
            id,
            String(r.business_name || r.title || r.name || 'Business').trim(),
            validEmail,
            String(r.category || '').trim(),
            String(r.address || '').trim(),
            String(r.website || '').trim(),
            String(r.phone || '').trim(),
            batchName,
            now
          )
          .run();

        if (res.meta?.changes && res.meta.changes > 0) {
          inserted++;
        } else {
          skipped++;
        }
      }

      return json({ ok: true, inserted, skipped, totalReceived: rows.length });
    }

    if (path.startsWith('/api/leads/') && path.endsWith('/send') && request.method === 'POST') {
      const id = path.split('/')[3];
      const lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(id).first<Lead>();
      if (!lead) return json({ error: 'Lead not found' }, 404);
      const settings = await getSettingsMap(env.DB);
      const template = await getDefaultTemplate(env.DB);
      const res = await sendToLead(env, lead, settings, template);
      return json(res, res.success ? 200 : 500);
    }

    if (path.startsWith('/api/leads/') && request.method === 'DELETE') {
      const id = path.split('/')[3];
      await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    if (path === '/api/templates' && request.method === 'GET') {
      const template = await getDefaultTemplate(env.DB);
      return json({ template });
    }

    if (path === '/api/templates' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Partial<Template>;
      if (!body.subject || !body.html_body) {
        return json({ error: 'Subject and HTML body are required' }, 400);
      }
      const now = new Date().toISOString();
      await env.DB.prepare(`
        INSERT INTO templates (id, name, subject, html_body, banner_image_url, is_default, updated_at)
        VALUES ('default_alifeo_brass', ?, ?, ?, ?, 1, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          subject = excluded.subject,
          html_body = excluded.html_body,
          banner_image_url = excluded.banner_image_url,
          updated_at = excluded.updated_at
      `)
        .bind(
          body.name || 'Alifeo Brass City B2B Pitch',
          body.subject,
          body.html_body,
          body.banner_image_url || '',
          now
        )
        .run();

      const updated = await getDefaultTemplate(env.DB);
      return json({ ok: true, template: updated });
    }

    if (path === '/api/ai/generate' && request.method === 'POST') {
      if (!env.GEMINI_API_KEY) {
        return json({ error: 'GEMINI_API_KEY is not configured' }, 400);
      }
      const body = (await request.json().catch(() => ({}))) as {
        prompt?: string;
        subject?: string;
        html_body?: string;
        lead?: Partial<Lead>;
      };
      try {
        const result = await personalizeWithGemini(
          env.GEMINI_API_KEY,
          body.lead || {},
          body.subject || '',
          body.html_body || '',
          body.prompt
        );
        return json({ ok: true, ...result });
      } catch (err: any) {
        return json({ error: err.message }, 500);
      }
    }

    if (path === '/api/inbox' && request.method === 'GET') {
      if (!env.MAIL_DB) {
        return json({ emails: [], warning: 'MAIL_DB not bound' });
      }
      try {
        const { results } = await env.MAIL_DB.prepare(`
          SELECT id, message_id, thread_id, sender, sender_name, recipient, subject, snippet, text_body, html_body, is_read, created_at
          FROM emails
          WHERE direction = 'inbound' AND LOWER(recipient) LIKE '%suppler@alifeo.com%'
          ORDER BY created_at DESC
          LIMIT 100
        `).all();
        return json({ emails: results || [] });
      } catch (err: any) {
        return json({ emails: [], error: err.message }, 500);
      }
    }

    if (path === '/api/inbox/reply' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        to?: string;
        subject?: string;
        html?: string;
        threadId?: string;
      };
      if (!body.to || !body.subject || !body.html) {
        return json({ error: 'to, subject, and html are required' }, 400);
      }
      const settings = await getSettingsMap(env.DB);
      const res = await sendEmailViaResend(env, {
        to: body.to,
        subject: body.subject,
        html: body.html,
        fromName: settings.from_name || 'Alifeo Decor',
        fromEmail: settings.from_email || 'suppler@alifeo.com',
        inReplyToThreadId: body.threadId,
      });
      return json(res, res.success ? 200 : 500);
    }

    if (path === '/api/settings' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, string>;
      const allowed = ['drip_enabled', 'daily_limit', 'gap_minutes', 'ai_personalize', 'from_name', 'from_email'];
      for (const k of allowed) {
        if (body[k] !== undefined) {
          await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
            .bind(k, String(body[k]))
            .run();
        }
      }
      return json({ ok: true, settings: await getSettingsMap(env.DB) });
    }

    if (path === '/api/test-email' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        business_name?: string;
        category?: string;
      };
      const email = String(body.email || '').trim().toLowerCase();
      if (!isValidEmail(email)) {
        return json({ error: 'Valid email required' }, 400);
      }
      const settings = await getSettingsMap(env.DB);
      const template = await getDefaultTemplate(env.DB);
      const mockLead: Partial<Lead> = {
        business_name: (body.business_name || 'Alifeo Test Studio').trim(),
        email,
        category: (body.category || 'Home Decor').trim(),
        address: 'Dubai, UAE',
      };

      let subject = template.subject;
      let htmlBody = template.html_body;
      if (settings.ai_personalize === 'true' && env.GEMINI_API_KEY) {
        try {
          const personalized = await personalizeWithGemini(env.GEMINI_API_KEY, mockLead, subject, htmlBody);
          subject = personalized.subject;
          htmlBody = personalized.html_body;
        } catch (aiErr) {
          console.warn('[Gemini] Test email fallback:', aiErr);
        }
      }

      const rendered = renderTemplate({ ...template, subject, html_body: htmlBody }, mockLead);
      const res = await sendEmailViaResend(env, {
        to: email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        fromName: settings.from_name || 'Alifeo Decor',
        fromEmail: settings.from_email || 'suppler@alifeo.com',
      });
      return json(res, res.success ? 200 : 500);
    }

    if (path === '/api/drip/run' && request.method === 'POST') {
      const res = await runDripCycle(env, true);
      return json(res);
    }

    return json({ error: 'Not found' }, 404);
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runDripCycle(env, false));
  },
};
