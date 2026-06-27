import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='public', static_url_path='')

PORT = int(os.getenv('PORT', 5000))
TARGET_EMAIL = os.getenv('TARGET_EMAIL', 'suryachintala222@gmail.com')
TARGET_PHONE = os.getenv('TARGET_PHONE')

# Enable CORS manually for all endpoints
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Helper function: Send email via SMTP (Gmail)
def send_email(subject, html_content):
    sender_email = os.getenv('EMAIL_USER')
    sender_password = os.getenv('EMAIL_PASS')

    if not sender_email or not sender_password:
        print("[EMAIL BYPASS] Email credentials not configured in .env. Logging email details:")
        print(f"Subject: {subject}")
        print(f"To: {TARGET_EMAIL}")
        print(f"Body:\n{html_content}")
        return False, "Credentials not configured"

    try:
        # Create message container
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = f"Vijayabheri Realtors Alerts <{sender_email}>"
        msg['To'] = TARGET_EMAIL

        # Record the MIME type of text/html
        part = MIMEText(html_content, 'html')
        msg.attach(part)

        # Connect to Gmail SMTP server
        # For Gmail, we use port 587 (TLS) or 465 (SSL)
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(sender_email, sender_password)
        server.sendmail(sender_email, TARGET_EMAIL, msg.as_string())
        server.quit()

        print(f"Email sent successfully to {TARGET_EMAIL}")
        return True, None
    except Exception as e:
        print(f"Error sending email: {e}")
        return False, str(e)

# Helper function: Send SMS via Twilio API directly
def send_sms(message_body):
    account_sid = os.getenv('TWILIO_ACCOUNT_SID')
    auth_token = os.getenv('TWILIO_AUTH_TOKEN')
    from_phone = os.getenv('TWILIO_PHONE_NUMBER')

    if not account_sid or not auth_token or not from_phone or not TARGET_PHONE:
        print("[SMS BYPASS] Twilio credentials or target phone number not set in .env. Logging SMS:")
        print(f"To: {TARGET_PHONE}")
        print(f"Message: {message_body}")
        return False, "Twilio not configured"

    try:
        url = f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json"
        data = {
            'From': from_phone,
            'To': TARGET_PHONE,
            'Body': message_body
        }
        # Send POST request using Basic Authentication
        response = requests.post(url, data=data, auth=(account_sid, auth_token), timeout=10)
        
        if response.status_code == 201:
            print(f"SMS notification sent successfully to {TARGET_PHONE}")
            return True, None
        else:
            error_msg = f"Twilio API Error: {response.status_code} - {response.text}"
            print(error_msg)
            return False, error_msg
    except Exception as e:
        print(f"Error sending SMS: {e}")
        return False, str(e)

# Serve Frontend static routes
@app.route('/')
def serve_index():
    return send_from_directory('public', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    # If the file exists in public directory, serve it. Otherwise, default to index.html
    if os.path.exists(os.path.join('public', path)):
        return send_from_directory('public', path)
    return send_from_directory('public', 'index.html')

# Endpoint 1: Contact Form Handler
@app.route('/api/contact', methods=['POST'])
def handle_contact():
    data = request.json or {}
    name = data.get('name')
    email = data.get('email')
    phone = data.get('phone')
    subject = data.get('subject', 'General Inquiry')
    message = data.get('message', '')

    if not name or not phone:
        return jsonify({'success': False, 'error': 'Name and Phone number are required.'}), 400

    print(f"[Contact Form Submission] Name: {name}, Phone: {phone}, Email: {email}")

    # Build email HTML
    submitted_time = datetime.now().strftime("%Y-%m-%d %I:%M:%S %p")
    email_html = f"""
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; }}
            h2 {{ color: #d4af37; border-bottom: 2px solid #d4af37; padding-bottom: 8px; }}
            table {{ width: 100%; border-collapse: collapse; margin-top: 15px; }}
            th, td {{ padding: 10px; border-bottom: 1px solid #eee; text-align: left; }}
            th {{ background-color: #f9f9f9; font-weight: bold; width: 30%; }}
        </style>
    </head>
    <body>
        <div class="container">
            <h2>New Contact Inquiry</h2>
            <p>A new customer has submitted their contact details on the Vijayabheri Realtors website.</p>
            <table>
                <tr><th>Name</th><td>{name}</td></tr>
                <tr><th>Phone</th><td><a href="tel:{phone}">{phone}</a></td></tr>
                <tr><th>Email</th><td>{email or 'Not Provided'}</td></tr>
                <tr><th>Subject</th><td>{subject}</td></tr>
                <tr><th>Message</th><td>{message or 'No message provided.'}</td></tr>
                <tr><th>Submitted At</th><td>{submitted_time}</td></tr>
            </table>
        </div>
    </body>
    </html>
    """

    # Build SMS Text
    sms_text = f"Vijayabheri Inquiry!\nName: {name}\nPhone: {phone}\nEmail: {email or 'None'}\nSubj: {subject}\nMsg: {message[:50]}"

    # Send Notifications
    email_success, email_err = send_email(f"New Website Inquiry from {name}", email_html)
    sms_success, sms_err = send_sms(sms_text)

    return jsonify({
        'success': True,
        'message': 'Thank you! Your details have been submitted successfully.',
        'notifications': {
            'emailSent': email_success,
            'smsSent': sms_success
        }
    })

# Endpoint 2: Booking Form Handler
@app.route('/api/book', methods=['POST'])
def handle_booking():
    data = request.json or {}
    name = data.get('name')
    phone = data.get('phone')
    email = data.get('email')
    project = data.get('project')
    visit_date = data.get('visitDate')
    message = data.get('message', '')

    if not name or not phone or not project or not visit_date:
        return jsonify({'success': False, 'error': 'Name, Phone, Project, and Visit Date are required.'}), 400

    print(f"[Booking Submission] Name: {name}, Phone: {phone}, Project: {project}, Date: {visit_date}")

    # Build email HTML
    submitted_time = datetime.now().strftime("%Y-%m-%d %I:%M:%S %p")
    email_html = f"""
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #d4af37; border-radius: 8px; }}
            h2 {{ color: #ffffff; background-color: #d4af37; padding: 12px; margin-top: 0; border-radius: 4px; }}
            table {{ width: 100%; border-collapse: collapse; margin-top: 15px; }}
            th, td {{ padding: 10px; border-bottom: 1px solid #eee; text-align: left; }}
            th {{ background-color: #f9f9f9; font-weight: bold; width: 30%; }}
            .highlight {{ color: #d4af37; font-weight: bold; }}
        </style>
    </head>
    <body>
        <div class="container">
            <h2>New Site Visit Booking</h2>
            <p>A new customer has booked a site visit on the Vijayabheri Realtors website.</p>
            <table>
                <tr><th>Customer Name</th><td>{name}</td></tr>
                <tr><th>Phone Number</th><td><a href="tel:{phone}">{phone}</a></td></tr>
                <tr><th>Email Address</th><td>{email or 'Not Provided'}</td></tr>
                <tr><th>Project Interested</th><td><span class="highlight">{project}</span></td></tr>
                <tr><th>Preferred Date</th><td><strong>{visit_date}</strong></td></tr>
                <tr><th>Additional Notes</th><td>{message or 'No additional notes.'}</td></tr>
                <tr><th>Submitted At</th><td>{submitted_time}</td></tr>
            </table>
        </div>
    </body>
    </html>
    """

    # Build SMS Text
    sms_text = f"Vijayabheri Booking!\nName: {name}\nPhone: {phone}\nProj: {project}\nDate: {visit_date}\nNotes: {message[:50]}"

    # Send Notifications
    email_success, email_err = send_email(f"New Site Visit Booking: {project} - {name}", email_html)
    sms_success, sms_err = send_sms(sms_text)

    return jsonify({
        'success': True,
        'message': 'Your site visit has been booked successfully! Our team will contact you to confirm the time.',
        'notifications': {
            'emailSent': email_success,
            'smsSent': sms_success
        }
    })

if __name__ == '__main__':
    print(f"==================================================")
    print(f"Vijayabheri Realtors Flask Server starting on port {PORT}...")
    print(f"Local URL: http://localhost:{PORT}")
    print(f"Target Email Alerts: {TARGET_EMAIL}")
    print(f"==================================================")
    app.run(host='0.0.0.0', port=PORT, debug=True)
