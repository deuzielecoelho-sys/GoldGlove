import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

class EmailService:
    def __init__(self):
        self.smtp_host = os.getenv('SMTP_HOST', 'smtp.gmail.com')
        self.smtp_port = int(os.getenv('SMTP_PORT', '587'))
        self.smtp_user = os.getenv('SMTP_USER', '')
        self.smtp_pass = os.getenv('SMTP_PASSWORD', '')
        self.from_email = os.getenv('FROM_EMAIL', 'goldglove@gym.com')
    
    def send_invite(self, to_email: str, nome: str, temp_password: str, gym_url: str):
        """Enviar convite para novo aluno"""
        subject = "Bem-vindo ao Gold Glove - Suas Credenciais de Acesso"
        
        html = f"""
        <html>
            <body style="background-color: #000000; color: #e4c977; font-family: Arial, sans-serif; padding: 40px;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #1a1a1a; border: 2px solid #e4c977; border-radius: 10px; padding: 30px;">
                    <h1 style="color: #e4c977; text-align: center;">GOLD GLOVE</h1>
                    <h2 style="color: #fff;">Bem-vindo, {nome}!</h2>
                    <p style="color: #fff; line-height: 1.6;">
                        Sua conta foi criada com sucesso no Gold Glove.
                    </p>
                    <div style="background-color: #000; border: 1px solid #e4c977; padding: 20px; margin: 20px 0; border-radius: 5px;">
                        <p style="color: #e4c977; margin: 5px 0;"><strong>Email:</strong> {to_email}</p>
                        <p style="color: #e4c977; margin: 5px 0;"><strong>Senha Temporária:</strong> {temp_password}</p>
                    </div>
                    <p style="color: #fff;">
                        <strong style="color: #e4c977;">Importante:</strong> Altere sua senha no primeiro acesso.
                    </p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="{gym_url}" style="background-color: #e4c977; color: #000; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">ACESSAR APLICATIVO</a>
                    </div>
                    <p style="color: #888; font-size: 12px; text-align: center; margin-top: 30px;">
                        Gold Glove - Ginásio de Boxe e Kickboxing
                    </p>
                </div>
            </body>
        </html>
        """
        
        return self._send_email(to_email, subject, html)
    
    def send_notification(self, to_email: str, subject: str, message: str):
        """Enviar notificação geral"""
        html = f"""
        <html>
            <body style="background-color: #000000; color: #e4c977; font-family: Arial, sans-serif; padding: 40px;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #1a1a1a; border: 2px solid #e4c977; border-radius: 10px; padding: 30px;">
                    <h1 style="color: #e4c977; text-align: center;">GOLD GLOVE</h1>
                    <h2 style="color: #fff;">{subject}</h2>
                    <p style="color: #fff; line-height: 1.6;">{message}</p>
                </div>
            </body>
        </html>
        """
        return self._send_email(to_email, subject, html)
    
    def _send_email(self, to_email: str, subject: str, html_content: str) -> bool:
        """Enviar email via SMTP"""
        try:
            # Se SMTP não configurado, simular envio (modo dev)
            if not self.smtp_user or not self.smtp_pass:
                print(f"[EMAIL SIMULADO] Para: {to_email}")
                print(f"[EMAIL SIMULADO] Assunto: {subject}")
                return True
            
            msg = MIMEMultipart('alternative')
            msg['From'] = self.from_email
            msg['To'] = to_email
            msg['Subject'] = subject
            
            html_part = MIMEText(html_content, 'html')
            msg.attach(html_part)
            
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_user, self.smtp_pass)
                server.send_message(msg)
            
            return True
        except Exception as e:
            print(f"Erro ao enviar email: {e}")
            return False

email_service = EmailService()