// Writes the Supabase Auth emails (sign-up, password reset, email change, confirmation code) in the same design as the
// platform emails (supabase/functions/send-notifications/render.ts). Run: node --experimental-strip-types scripts/email-auth-templates.ts
// Local Supabase reads them through supabase/config.toml; production gets the same HTML pasted into
// Authentication › Emails › Templates (ARCHITECTURE §11.1), with the subjects listed in subjects.json.
import { writeFileSync } from 'node:fs'
import { renderHtml, type Mail } from '../supabase/functions/send-notifications/render.ts'

const accountFooter = 'You are getting this because this email address was used on the Charis distributor portal. If that wasn\'t you, you can ignore this email.'

const templates: Readonly<Record<string, Mail>> = {
  confirmation: {
    app: 'portal', subject: 'Confirm your email for Charis', link: '{{ .ConfirmationURL }}', button: 'Confirm my email', footer: accountFooter,
    text: 'Hello,\n\nThank you for applying to become a Charis distributor. Confirm your email address to carry on with your application.\n\nThe button works once and stops working after 1 hour. If it has stopped working, sign in on the portal and ask for a new link.',
  },
  recovery: {
    app: 'portal', subject: 'Choose a new password for Charis', link: '{{ .ConfirmationURL }}', button: 'Choose a new password', footer: accountFooter,
    text: 'Hello,\n\nWe got a request to reset the password for your Charis account ({{ .Email }}).\n\nThe button works once and stops working after 1 hour. If you didn\'t ask for this, ignore this email: your password stays the same.',
  },
  email_change: {
    app: 'portal', subject: 'Confirm your new email for Charis', link: '{{ .ConfirmationURL }}', button: 'Confirm the new email', footer: accountFooter,
    text: 'Hello,\n\nYou asked to change the email on your Charis account from {{ .Email }} to {{ .NewEmail }}. Press the button to confirm it.\n\nIf you didn\'t ask for this, don\'t press the button, and contact Charis.',
  },
  reauthentication: {
    app: 'portal', subject: 'Your Charis confirmation code', code: '{{ .Token }}', footer: accountFooter,
    text: 'Hello,\n\nType this code on the portal to confirm it is you. It stops working after 1 hour.\n\nIf you didn\'t ask for a code, someone may know your password: change it, and contact Charis.',
  },
}

const subjects: Record<string, string> = {}
for (const [name, mail] of Object.entries(templates)) {
  writeFileSync(new URL(`../supabase/templates/${name}.html`, import.meta.url), `${renderHtml(mail)}\n`)
  subjects[name] = mail.subject
}
writeFileSync(new URL('../supabase/templates/subjects.json', import.meta.url), `${JSON.stringify(subjects, null, 2)}\n`)
console.log(`Wrote ${String(Object.keys(templates).length)} templates to supabase/templates`)
