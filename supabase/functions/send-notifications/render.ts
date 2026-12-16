// The HTML version of every platform email (owner, 16 December 2026: "make our email template a lot better in look").
// The plain text stays as it was and is still sent alongside, so mail apps that show text only lose nothing.
// Colours, the pill button and the type follow docs/DESIGN.md §2 and §4 and the email section §5a.
// Email apps ignore most CSS, so this is table layout with inline styles and no external CSS file.

export type Mail = Readonly<{
  app: 'portal' | 'admin'
  subject: string
  text: string
  link?: string
  path?: string
  // For the Supabase Auth emails (scripts/email-auth-templates.ts): their own button words, a code to type, and footer.
  button?: string
  code?: string
  footer?: string
}>

const WEBSITE = 'https://foodsfromcharis.com'
// Served by the website (apps/website/public/email). Release the website before this function so the picture is live.
const LOGO = `${WEBSITE}/email/charis-logo.png`

const colour = {
  page: '#F8F8F8',
  card: '#FFFFFF',
  cream: '#FFF6D6',
  yellow: '#FFD336',
  brown: '#4D4637',
  strong: '#2D2D2D',
  body: '#4F4B45',
  muted: '#8A857C',
  line: '#EFE9D8',
} as const

const font = "'Nunito', 'Segoe UI', Helvetica, Arial, sans-serif"

const escape = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character)

// The words on the button: what the person will see after pressing it.
export const buttonLabel = (app: Mail['app'], path: string | undefined): string => {
  if (app === 'admin') return 'Open the staff admin'
  if (path === undefined || path === '/') return 'Open the portal'
  if (path.startsWith('/orders')) return 'See your order'
  if (path.startsWith('/supermarkets/payouts')) return 'See your payouts'
  if (path.startsWith('/supermarkets')) return 'Open My supermarkets'
  if (path.startsWith('/profile')) return 'Open your profile'
  if (path.startsWith('/products')) return 'See the products'
  return 'Open the portal'
}

type Block = Readonly<{ kind: 'greeting' | 'paragraph' | 'list' | 'note'; lines: readonly string[] }>

// Blank lines split paragraphs; a run of lines starting "- " is a list; "Dear …," opening the email is the greeting;
// "From Charis: …" (a message staff typed) sits in its own box so it stands apart from the platform's words.
export const blocks = (text: string): Block[] =>
  text.replace(/\r\n?/g, '\n').split(/\n{2,}/).map((part) => part.trim()).filter((part) => part !== '').map((part, index): Block => {
    const lines = part.split('\n').map((line) => line.trim())
    if (lines.every((line) => line.startsWith('- '))) return { kind: 'list', lines: lines.map((line) => line.slice(2)) }
    if ((lines[0] ?? '').startsWith('From Charis: ')) return { kind: 'note', lines: [(lines[0] ?? '').slice('From Charis: '.length), ...lines.slice(1)] }
    if (index === 0 && lines.length === 1 && /^(Dear .+|Hello),$/.test(lines[0] ?? '')) return { kind: 'greeting', lines }
    return { kind: 'paragraph', lines }
  })

const paragraphStyle = `margin:0 0 16px;font-family:${font};font-size:16px;line-height:1.6;color:${colour.body};`

const renderBlock = (block: Block): string => {
  if (block.kind === 'greeting') return `<p style="margin:0 0 16px;font-family:${font};font-size:17px;line-height:1.5;font-weight:700;color:${colour.strong};">${escape(block.lines[0] ?? '')}</p>`
  if (block.kind === 'note') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;"><tr><td bgcolor="${colour.cream}" style="background:${colour.cream};border-left:4px solid ${colour.yellow};border-radius:12px;padding:14px 18px;"><p style="margin:0 0 4px;font-family:${font};font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${colour.brown};">Message from Charis</p><p style="margin:0;font-family:${font};font-size:16px;line-height:1.6;color:${colour.strong};">${block.lines.map(escape).join('<br>')}</p></td></tr></table>`
  if (block.kind === 'list') {
    const items = block.lines.map((line) => `<tr><td valign="top" style="padding:0 10px 8px 0;font-family:${font};font-size:16px;line-height:1.6;color:${colour.brown};">&#9679;</td><td style="padding:0 0 8px;font-family:${font};font-size:16px;line-height:1.6;color:${colour.body};">${escape(line)}</td></tr>`).join('')
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">${items}</table>`
  }
  return `<p style="${paragraphStyle}">${block.lines.map(escape).join('<br>')}</p>`
}

// The first real sentence, shown by most inboxes next to the subject.
const preview = (all: readonly Block[]): string => {
  const first = all.find((block) => block.kind === 'paragraph')
  const words = first === undefined ? '' : first.lines.join(' ')
  return words.length > 140 ? `${words.slice(0, 137).trimEnd()}...` : words
}

const button = (label: string, link: string): string => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 12px;">
  <tr>
    <td bgcolor="${colour.brown}" style="border-radius:100px;background:${colour.brown};">
      <a href="${escape(link)}" target="_blank" style="display:inline-block;padding:8px 26px 8px 8px;border-radius:100px;font-family:${font};font-size:16px;font-weight:700;line-height:1;color:#FFFFFF;text-decoration:none;">
        <span style="display:inline-block;width:40px;height:40px;line-height:40px;border-radius:40px;background:${colour.yellow};color:${colour.brown};text-align:center;font-size:20px;font-weight:700;vertical-align:middle;">&#8594;</span>
        <span style="display:inline-block;padding-left:14px;vertical-align:middle;color:#FFFFFF;">${escape(label)}</span>
      </a>
    </td>
  </tr>
</table>
<p style="margin:0 0 24px;font-family:${font};font-size:13px;line-height:1.5;color:${colour.muted};">If the button doesn't work, copy this address into your browser:<br><a href="${escape(link)}" target="_blank" style="color:${colour.brown};word-break:break-all;">${escape(link)}</a></p>`

export const renderHtml = (mail: Mail): string => {
  const all = blocks(mail.text)
  const area = mail.app === 'admin' ? 'Staff admin' : 'Distributor portal'
  const footer = mail.footer ?? (mail.app === 'admin'
    ? 'Sent by the Charis staff admin to Charis staff.'
    : 'You are getting this because you have a Charis distributor account. You can reply to this email to reach the Charis team.')
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(mail.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800&display=swap" rel="stylesheet">
<style>
@media (max-width:620px){ .card{border-radius:0 !important;} .pad{padding-left:22px !important;padding-right:22px !important;} .title{font-size:24px !important;} }
a{color:${colour.brown};}
</style>
</head>
<body style="margin:0;padding:0;background:${colour.page};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${colour.page};">${escape(preview(all))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colour.page}" style="background:${colour.page};">
  <tr>
    <td align="center" style="padding:28px 12px;">
      <table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${colour.card};border-radius:24px;overflow:hidden;border:1px solid ${colour.line};">
        <tr>
          <td bgcolor="${colour.cream}" class="pad" style="background:${colour.cream};padding:18px 36px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td valign="middle"><a href="${WEBSITE}" target="_blank"><img src="${LOGO}" width="140" height="63" alt="Charis Foods" style="display:block;border:0;width:140px;height:63px;"></a></td>
                <td valign="middle" align="right" style="font-family:${font};font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${colour.brown};">${area}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr><td bgcolor="${colour.yellow}" style="background:${colour.yellow};height:6px;line-height:6px;font-size:0;">&nbsp;</td></tr>
        <tr>
          <td class="pad" style="padding:34px 36px 12px;">
            <h1 class="title" style="margin:0 0 22px;font-family:${font};font-size:27px;line-height:1.25;font-weight:800;color:${colour.strong};">${escape(mail.subject)}</h1>
            ${all.map(renderBlock).join('\n            ')}
            ${mail.code === undefined ? '' : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;"><tr><td bgcolor="${colour.cream}" style="background:${colour.cream};border:2px dashed ${colour.yellow};border-radius:16px;padding:14px 28px;font-family:${font};font-size:32px;font-weight:800;letter-spacing:.3em;color:${colour.strong};">${escape(mail.code)}</td></tr></table>`}
            ${mail.link === undefined ? '' : button(mail.button ?? buttonLabel(mail.app, mail.path), mail.link)}
            <p style="margin:8px 0 28px;font-family:${font};font-size:16px;line-height:1.6;color:${colour.body};">Thank you,<br><strong style="color:${colour.strong};">The Charis team</strong></p>
          </td>
        </tr>
        <tr>
          <td class="pad" style="padding:20px 36px 26px;border-top:1px solid ${colour.line};">
            <p style="margin:0 0 6px;font-family:${font};font-size:13px;line-height:1.5;color:${colour.muted};">${footer}</p>
            <p style="margin:0;font-family:${font};font-size:13px;line-height:1.5;color:${colour.muted};"><a href="${WEBSITE}" target="_blank" style="color:${colour.brown};font-weight:700;text-decoration:none;">foodsfromcharis.com</a> &nbsp;·&nbsp; Functional and wholesome foods</p>
          </td>
        </tr>
      </table>
      <p style="margin:16px 0 0;font-family:${font};font-size:12px;line-height:1.5;color:${colour.muted};">Charis Foods is a registered trade mark of Pisonville Resources Ltd.</p>
    </td>
  </tr>
</table>
</body>
</html>`
}
