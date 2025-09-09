# Daily Motivation Automation System

🌟 An automated workflow that sends personalized daily motivational emails with AI-generated quotes.

## Features

- **Simple Web Interface**: Clean, responsive form for user input
- **Persistent Storage**: JSON-based data storage for user preferences
- **AI-Powered Quotes**: OpenRouter API with Qwen model integration for personalized motivational content
- **Email Automation**: Scheduled daily email delivery
- **Duplicate Prevention**: Smart logging to avoid multiple emails per day
- **Timezone Support**: Handles user timezone preferences
- **Error Handling**: Robust fallback mechanisms and logging

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js with Express
- **Email Service**: Nodemailer with Gmail SMTP
- **AI Integration**: OpenRouter API with Qwen 2.5 Coder model
- **Scheduling**: Node-cron for automated tasks
- **Data Storage**: JSON files (easily replaceable with database)

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- Gmail account with App Password enabled
- OpenAI API key

### Installation

1. **Clone and navigate to the project**:
   ```bash
   cd /path/to/project
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your credentials:
   ```env
   EMAIL_USER=your.email@gmail.com
   EMAIL_PASS=your_gmail_app_password
   OPENROUTER_API_KEY=sk-or-v1-your_openrouter_api_key
   PORT=3000
   ```

4. **Start the server**:
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

5. **Open your browser**:
   Navigate to `http://localhost:3000`

## Setup Instructions

### Gmail Configuration

1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
   - Use this password in your `.env` file

### OpenRouter API Setup

1. Create an account at [OpenRouter](https://openrouter.ai/)
2. Navigate to API Keys section
3. Create a new API key
4. Add the key to your `.env` file

## How It Works

### User Journey

1. **Form Submission**: User enters email, subject line, and preferred time
2. **Data Storage**: Information is saved to `users.json`
3. **Scheduling**: Cron job checks every minute for scheduled emails
4. **Quote Generation**: AI generates personalized motivational quote
5. **Email Delivery**: Formatted email sent to user
6. **Logging**: Send status logged to prevent duplicates

### Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Form      │───▶│   Express API   │───▶│   JSON Storage  │
│   (Frontend)    │    │   (Backend)     │    │   (Data Layer)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Cron Scheduler│
                       │   (Automation)  │
                       └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   OpenAI API    │    │   Gmail SMTP    │
                       │   (AI Quotes)   │    │   (Email)       │
                       └─────────────────┘    └─────────────────┘
```

## API Endpoints

### POST `/api/setup-reminder`
Set up a new daily reminder

**Request Body**:
```json
{
  "email": "user@example.com",
  "subject": "Daily Motivation",
  "reminderTime": "08:00",
  "timezone": "America/New_York"
}
```

### GET `/api/users`
Retrieve all registered users (for testing)

### GET `/api/logs`
Retrieve email send logs (for testing)

### POST `/api/send-test-email`
Manually trigger a test email

**Request Body**:
```json
{
  "email": "user@example.com"
}
```

## File Structure

```
.
├── index.html              # Frontend form interface
├── server.js               # Main backend application
├── package.json            # Node.js dependencies
├── .env.example           # Environment variables template
├── .env                   # Your actual environment variables (not in git)
├── users.json             # User data storage (auto-created)
├── email_log.json         # Email send logs (auto-created)
└── README.md              # This file
```

## Testing the System

### Manual Testing

1. **Form Submission**: Fill out the web form and submit
2. **Check Data**: Visit `/api/users` to see stored data
3. **Test Email**: Use `/api/send-test-email` endpoint
4. **Check Logs**: Visit `/api/logs` to see email history

### Automated Testing

The system runs a cron job every minute. To test:

1. Set a reminder time 2-3 minutes in the future
2. Wait for the scheduled time
3. Check your email inbox
4. Verify logs at `/api/logs`

## Customization

### Changing Email Templates

Edit the `mailOptions.html` section in `server.js` to customize email appearance.

### Adding More Time Options

Modify the `<select>` options in `index.html` to add more time slots.

### Using Different AI Models

Update the OpenAI API call in `generateMotivationalQuote()` function to use different models or parameters.

### Database Integration

Replace JSON file operations with database queries in the `readData()` and `writeData()` functions.

## Troubleshooting

### Common Issues

1. **Emails not sending**:
   - Check Gmail App Password is correct
   - Verify 2FA is enabled on Gmail
   - Check server logs for errors

2. **AI quotes not generating**:
   - Verify OpenAI API key is valid
   - Check API quota and billing
   - Fallback quotes will be used if API fails

3. **Scheduling not working**:
   - Ensure server is running continuously
   - Check system timezone settings
   - Verify cron job syntax

### Logs and Debugging

Server logs are printed to console. For production, consider using a logging library like Winston.

## Production Deployment

### Recommended Improvements

1. **Database**: Replace JSON files with PostgreSQL/MongoDB
2. **Queue System**: Use Redis/Bull for email queue management
3. **Monitoring**: Add health checks and error tracking
4. **Security**: Add rate limiting and input validation
5. **Scaling**: Use PM2 for process management

### Environment Setup

```bash
# Install PM2 for production
npm install -g pm2

# Start with PM2
pm2 start server.js --name "motivation-app"

# Set up auto-restart
pm2 startup
pm2 save
```

## Demo Video Script

### Suggested Recording Flow (5-7 minutes)

1. **Introduction** (30s)
   - Show the problem: Need for daily motivation
   - Solution overview: Automated AI-powered emails

2. **Frontend Demo** (90s)
   - Open the web form
   - Fill out sample data
   - Submit and show success message
   - Explain user experience

3. **Backend Tour** (120s)
   - Show server.js code structure
   - Explain API endpoints
   - Show data storage (users.json)
   - Demonstrate cron scheduling

4. **AI Integration** (60s)
   - Show OpenAI API integration
   - Explain quote generation logic
   - Show fallback mechanism

5. **Email Demo** (90s)
   - Trigger test email via API
   - Show received email in inbox
   - Highlight email formatting and content

6. **Duplicate Prevention** (60s)
   - Show logging system
   - Explain duplicate detection
   - Demonstrate error handling

7. **Wrap-up** (30s)
   - Summarize key features
   - Mention production improvements
   - Show scalability potential

## License

MIT License - feel free to use and modify for your projects!

## Contributing

Pull requests welcome! Please ensure code follows existing patterns and includes appropriate error handling.

---

**Built with ❤️ for the DotWhat Automation Challenge**