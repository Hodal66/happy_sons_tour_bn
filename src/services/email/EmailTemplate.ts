import fs from 'fs';
import path from 'path';
import Handlebars from 'handlebars';

export class EmailTemplate {
  private templateDir: string;

  constructor() {
    // Resolve template directory path
    this.templateDir = path.resolve(__dirname, '../../../templates/email');
    
    // Create templates directory if it doesn't exist
    if (!fs.existsSync(this.templateDir)) {
      fs.mkdirSync(this.templateDir, { recursive: true });
      console.log(`📁 Created email templates directory: ${this.templateDir}`);
    }

    // Register Handlebars helpers
    this.registerHelpers();
  }

  /**
   * Register Handlebars helpers
   */
  private registerHelpers(): void {
    // Helper to escape HTML (Handlebars does this by default, but we can add custom helpers)
    Handlebars.registerHelper('escape', function(str: string) {
      return Handlebars.Utils.escapeExpression(str || '');
    });

    // Helper to format dates
    Handlebars.registerHelper('formatDate', function(date: any) {
      if (!date) return '';
      return new Date(date).toLocaleDateString();
    });
  }

  /**
   * Render HTML template with context data
   */
  async render(templateName: string, context: Record<string, any>): Promise<string> {
    try {
      const templatePath = path.join(this.templateDir, `${templateName}.html`);
      
      // Check if template exists
      if (!fs.existsSync(templatePath)) {
        console.warn(`⚠️ Email template "${templateName}" not found, using fallback`);
        return this.generateFallbackHtml(context);
      }
      
      // Read template file
      const templateSource = fs.readFileSync(templatePath, 'utf-8');
      
      // Add current year if not provided
      if (!context.currentYear) {
        context.currentYear = new Date().getFullYear();
      }
      
      // Compile and render template with Handlebars
      const template = Handlebars.compile(templateSource);
      const html = template(context);
      
      return html;
    } catch (error) {
      console.error(`❌ Failed to render template "${templateName}":`, error);
      return this.generateFallbackHtml(context);
    }
  }

  /**
   * Generate fallback HTML when template is not available
   */
  private generateFallbackHtml(context: Record<string, any>): string {
    const details = context.details ? 
      `<pre style="background: #f5f5f5; padding: 15px; border-radius: 5px; overflow: auto;">${JSON.stringify(context.details, null, 2)}</pre>` : 
      '';
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${context.subject || 'Notification'}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background: #f9f9f9; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
          .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
          .content { padding: 30px; }
          .content h2 { color: #333; margin-top: 0; }
          .content p { margin-bottom: 20px; color: #666; }
          .button { display: inline-block; padding: 12px 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 5px; font-weight: 600; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 12px; border-top: 1px solid #eee; }
          .info-box { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>HappySonsTour</h1>
          </div>
          <div class="content">
            <h2>${context.title || 'Hello!'}</h2>
            <p>${context.message || 'You have a new notification from HappySonsTour.'}</p>
            ${details}
            ${context.actionUrl ? `<p><a href="${context.actionUrl}" class="button">View Details</a></p>` : ''}
          </div>
          <div class="footer">
            <p>© ${context.currentYear} HappySonsTour. All rights reserved.</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Escape HTML to prevent XSS
   */
  private escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
}