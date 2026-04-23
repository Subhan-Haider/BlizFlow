/**
 * Survey Email Template
 * Professional HTML email template for survey invitations
 */

export interface SurveyEmailData {
    surveyTitle: string;
    surveyDescription?: string;
    surveyLink: string;
    customMessage?: string;
    recipientName?: string;
}

/**
 * Generate HTML email template for survey invitation
 */
export function generateSurveyEmailTemplate(data: SurveyEmailData): string {
    const greeting = data.recipientName
        ? `Hi ${data.recipientName},`
        : 'Hello,';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Survey Invitation</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #f5f5f5;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background: linear-gradient(135deg, #9333ea 0%, #7c3aed 100%);
      padding: 40px 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 28px;
      font-weight: 700;
    }
    .content {
      padding: 40px 30px;
    }
    .greeting {
      font-size: 18px;
      color: #1f2937;
      margin-bottom: 20px;
      font-weight: 500;
    }
    .message {
      font-size: 16px;
      line-height: 1.6;
      color: #4b5563;
      margin-bottom: 20px;
    }
    .custom-message {
      background-color: #f9fafb;
      border-left: 4px solid #9333ea;
      padding: 16px 20px;
      margin: 24px 0;
      font-size: 15px;
      line-height: 1.6;
      color: #374151;
      border-radius: 4px;
    }
    .survey-info {
      background-color: #faf5ff;
      border-radius: 8px;
      padding: 24px;
      margin: 24px 0;
    }
    .survey-title {
      font-size: 20px;
      font-weight: 600;
      color: #7c3aed;
      margin: 0 0 12px 0;
    }
    .survey-description {
      font-size: 15px;
      line-height: 1.6;
      color: #6b7280;
      margin: 0;
    }
    .cta-container {
      text-align: center;
      margin: 32px 0;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #9333ea 0%, #7c3aed 100%);
      color: #ffffff;
      text-decoration: none;
      padding: 16px 40px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      box-shadow: 0 4px 6px rgba(147, 51, 234, 0.2);
      transition: transform 0.2s;
    }
    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 12px rgba(147, 51, 234, 0.3);
    }
    .footer {
      background-color: #f9fafb;
      padding: 30px;
      text-align: center;
      border-top: 1px solid #e5e7eb;
    }
    .footer-text {
      font-size: 13px;
      color: #6b7280;
      margin: 8px 0;
      line-height: 1.5;
    }
    .footer-link {
      color: #9333ea;
      text-decoration: none;
    }
    .footer-link:hover {
      text-decoration: underline;
    }
    .branding {
      font-size: 14px;
      color: #9333ea;
      font-weight: 600;
      margin-top: 16px;
    }
    @media only screen and (max-width: 600px) {
      .header {
        padding: 30px 20px;
      }
      .header h1 {
        font-size: 24px;
      }
      .content {
        padding: 30px 20px;
      }
      .survey-info {
        padding: 20px;
      }
      .cta-button {
        padding: 14px 32px;
        font-size: 15px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <!-- Header -->
    <div class="header">
      <h1>📋 Survey Invitation</h1>
    </div>

    <!-- Content -->
    <div class="content">
      <div class="greeting">${greeting}</div>
      
      <div class="message">
        We would love to hear your feedback! Please take a few moments to complete our survey.
      </div>

      ${data.customMessage ? `
      <div class="custom-message">
        ${data.customMessage.replace(/\n/g, '<br>')}
      </div>
      ` : ''}

      <!-- Survey Info -->
      <div class="survey-info">
        <h2 class="survey-title">${data.surveyTitle}</h2>
        ${data.surveyDescription ? `
        <p class="survey-description">${data.surveyDescription}</p>
        ` : ''}
      </div>

      <!-- CTA Button -->
      <div class="cta-container">
        <a href="${data.surveyLink}" class="cta-button">
          Take Survey
        </a>
      </div>

      <div class="message">
        Your feedback is valuable to us and will help us improve our services. Thank you for your time!
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p class="footer-text">
        This survey was sent by BlizFlow
      </p>
      <p class="footer-text">
        If you have any questions, please contact us.
      </p>
      <div class="branding">BlizFlow</div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate plain text version of survey email
 */
export function generateSurveyEmailText(data: SurveyEmailData): string {
    const greeting = data.recipientName
        ? `Hi ${data.recipientName},`
        : 'Hello,';

    let text = `${greeting}\n\n`;
    text += `We would love to hear your feedback! Please take a few moments to complete our survey.\n\n`;

    if (data.customMessage) {
        text += `${data.customMessage}\n\n`;
    }

    text += `Survey: ${data.surveyTitle}\n`;

    if (data.surveyDescription) {
        text += `${data.surveyDescription}\n`;
    }

    text += `\nTake Survey: ${data.surveyLink}\n\n`;
    text += `Your feedback is valuable to us and will help us improve our services. Thank you for your time!\n\n`;
    text += `---\n`;
    text += `This survey was sent by BlizFlow\n`;

    return text;
}

/**
 * Generate survey link for email
 */
export function generateSurveyLink(surveyId: string): string {
    // Use window.location.origin if available (client-side), otherwise use a default
    if (typeof window !== 'undefined') {
        return `${window.location.origin}/surveys/public/${surveyId}`;
    }
    // For server-side, you might want to pass the origin as a parameter
    return `/surveys/public/${surveyId}`;
}
