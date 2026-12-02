/**
 * AnvaiLabs website: lead alerts.
 *
 * Bound to the Google Sheet "AnvaiLabs website leads" (Extensions > Apps Script).
 * Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 * Project Settings > Script properties: SHARED_SECRET = the same value as the Worker secret LEAD_WEBHOOK_SECRET.
 * The web app URL goes into the Worker secret LEAD_WEBHOOK_URL.
 *
 * The Worker posts {secret, type: 'lead' | 'subscriber', data}. Leads get a row and an email to sales@ and vaibhav@; sign-ups get a row.
 *
 * @OnlyCurrentDoc  (the script can open this sheet only, not the rest of the Drive)
 */
const ALERT_TO = 'sales@anvailabs.com,vaibhav@anvailabs.com';   // comma-separated
const NEED = { demo: 'Demo request', partner: 'Partner request', studio: 'Studio call', other: 'Enquiry' };

function doPost(e) {
  const secret = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET');
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false }); }
  if (!secret || !b || b.secret !== secret) return out_({ ok: false });
  handle_(b);
  return out_({ ok: true });
}

// Run once from the editor (choose testAlert, press Run): approves the permissions and sends a test alert.
function testAlert() {
  handle_({ type: 'lead', data: { need: 'demo', name: 'Test alert', company: 'AnvaiLabs (test)', email: 'sales@anvailabs.com',
    job: 'Sent from the script editor to check alerts work. Safe to delete this row.', src: 'test', id: 'test' } });
}

function handle_(b) {
  const d = b.data || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (b.type === 'lead') {
    const need = NEED[d.need] || 'Enquiry';
    sheet_(ss, 'Leads', ['Received (IST)', 'Need', 'Name', 'Company', 'Email', 'Phone', 'Country', 'You are',
      'Job or use case', 'Heard about us', 'Source', 'Page', 'Location', 'Status', 'ID'])
      .appendRow([now_(), need, d.name, d.company, d.email, d.phone, d.country, d.role, d.job, d.heard, d.src, d.page, d.location, 'New', d.id].map(safe_));
    const lines = [
      need + ' from the website', '',
      'Name: ' + d.name, 'Company: ' + d.company, 'Email: ' + d.email,
      d.phone ? 'Phone: ' + d.phone : '', d.country ? 'Country: ' + d.country : '', d.role ? 'You are: ' + d.role : '',
      d.job ? 'Job or use case: ' + d.job : '', d.heard ? 'Heard about us: ' + d.heard : '', d.src ? 'Source: ' + d.src : '',
      d.location ? 'Location (approx.): ' + d.location : '', '', 'Reply to this email to answer them directly.',
    ].filter(function (l, i, a) { return l !== '' || (a[i - 1] !== ''); });
    MailApp.sendEmail({ to: ALERT_TO, replyTo: d.email, name: 'anvailabs.com', subject: need + ': ' + d.company + ' (' + d.name + ')', body: lines.join('\n') });
  } else if (b.type === 'subscriber') {
    sheet_(ss, 'Subscribers', ['Signed up (IST)', 'Email', 'Page', 'Source']).appendRow([now_(), d.email, d.page, d.src].map(safe_));
  }
}

function sheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold'); }
  return sh;
}
// Stop values like "=HYPERLINK(...)" from being run as formulas
function safe_(v) { v = v == null ? '' : String(v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function now_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
