/**
 * Default email templates. Placeholders use {{token}} syntax and are filled by
 * renderTemplate() in email.ts. All templates are editable in Settings.
 */
export const DEFAULT_EMAIL_TEMPLATES: Record<string, { subject: string; body: string }> = {
  welcome: {
    subject: 'Welcome to Nepal Wood 2027 — your exhibitor portal',
    body: `Dear {{contact}},

Thank you for participating in the {{eventName}} ({{eventDates}}, {{venue}}).

Your exhibitor portal is ready. Open the link below to access your account:

{{link}}

Keep your account link private. If you need a new password setup link, use Forgot password on the sign-in page.

Warm regards,
Nepal Wood Expo Team`,
  },
  reminder: {
    subject: 'Action needed: complete your Nepal Wood 2027 exhibitor tasks',
    body: `Dear {{contact}},

A quick reminder to complete the following outstanding items for {{company}} before the forms deadline ({{formsDeadline}}):

{{pending}}

Open your exhibitor portal to finish:
{{link}}

If everything is already submitted, please disregard this message.

Warm regards,
Nepal Wood Expo Team`,
  },
  renewal: {
    subject: 'Your Nepal Wood 2027 portal link has been renewed',
    body: `Dear {{contact}},

Use this private link to set a new password for your {{company}} exhibitor account:

{{link}}

This link is valid for 7 days and can be used to set your password once.

Warm regards,
Nepal Wood Expo Team`,
  },
  approval: {
    subject: 'Update on your Nepal Wood 2027 stall design',
    body: `Dear {{contact}},

The status of your stall design submission for {{company}} is now: {{approval}}.

{{remarks}}

Please open your portal for details and next steps:
{{link}}

Warm regards,
Nepal Wood Expo Team`,
  },
  announcement: {
    subject: 'Nepal Wood 2027 — important announcement',
    body: `Dear {{contact}},

{{message}}

Portal: {{link}}

Warm regards,
Nepal Wood Expo Team`,
  },
};
