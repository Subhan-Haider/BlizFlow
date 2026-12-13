export const emailStyles = {
  container: 'width:100%;max-width:none;margin:0;padding:0;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible;',
  header: 'background:#ffffff;color:#102923;padding:0 0 18px;margin:0 0 22px;border-bottom:1px solid #dce7e3;border-radius:0;text-align:left;',
  heading: 'font-family:Georgia,serif;font-weight:normal;font-size:30px;line-height:1.18;letter-spacing:-0.5px;color:#102923;margin:0 0 12px;overflow-wrap:anywhere;',
  content: 'padding:0;background:#ffffff;color:#263f37;border-radius:0;line-height:1.65;',
  button: 'display:inline-block;background:#17493d;color:#ffffff;padding:12px 23px;border:1px solid #17493d;border-radius:6px;font:700 14px/20px Arial,sans-serif;text-decoration:none;box-shadow:none;',
  footer: 'background:#ffffff;color:#51675f;border-top:1px solid #dce7e3;padding:17px 0 0;margin:27px 0 0;text-align:left;font-size:12px;line-height:1.6;',
  panel: 'background:#f0f6f3;color:#183c31;border:1px solid #dce7e3;border-radius:6px;padding:16px;margin:16px 0;',
  warning: 'background:#fbf5e8;color:#58411f;border:1px solid #ecddbc;border-radius:6px;padding:16px;margin:16px 0;',
  error: 'background:#fff1f0;color:#702f32;border:1px solid #f1d5d3;border-radius:6px;padding:16px;margin:16px 0;',
  code: 'background:#edf5ef;color:#123e32;border:1px solid #cfe2d8;border-radius:6px;padding:14px 16px;margin:16px 0;text-align:center;font:700 26px/1.4 monospace;letter-spacing:0.12em;overflow-wrap:anywhere;',
};

export function escapeEmailText(text: string): string {
  return text.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char] ?? char));
}

export function renderPremiumEmail(content: string, styles = '', brand = 'BlizFlow', mastheadColor = '#102923'): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${styles}
  <style>
    @media only screen and (max-width: 480px) {
      .blizflow-email-padding { padding-left: 20px !important; padding-right: 20px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#edf3ef;font-family:Arial,sans-serif;color:#263f37;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#edf3ef" style="width:100%;background-color:#edf3ef;">
    <tr><td align="center" style="padding:24px 12px;">
      <!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #d6e3dc;border-radius:12px;border-spacing:0;">
        <tr>
          <td bgcolor="${mastheadColor}" class="blizflow-email-padding" style="background-color:${mastheadColor};color:#ffffff;padding:18px 32px;border-radius:11px 11px 0 0;font-family:Arial,sans-serif;font-size:17px;font-weight:bold;line-height:24px;">
            ${escapeEmailText(brand)}
          </td>
        </tr>
        <tr>
          <td class="blizflow-email-padding" style="padding:28px 32px;color:#263f37;font-family:Arial,sans-serif;font-size:15px;line-height:1.65;overflow-wrap:anywhere;">
            ${content}
          </td>
        </tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
}

export function renderPlainTextEmail(subject: string, text: string): string {
  return renderPremiumEmail(
    `<h1 style="${emailStyles.heading}">${escapeEmailText(subject)}</h1>
     <p style="margin:16px 0 0;">${escapeEmailText(text).replace(/\r\n?|\n/g, '<br>')}</p>`
  );
}
