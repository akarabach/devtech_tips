/**
 * Email sender abstraction. v1 uses a console stub; production must swap in a
 * real provider before launch (set MAILER_PROVIDER and wire one of resend/postmark/ses).
 */

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export class ConsoleMailer implements Mailer {
  async send(message: MailMessage): Promise<void> {
    console.info("[mailer:stub]", message);
  }
}

export const defaultMailer: Mailer = new ConsoleMailer();
