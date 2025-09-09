# Deployment Guide

## Prerequisites
- Node.js 14+ installed
- Git repository initialized
- Environment variables configured

## Environment Variables Required

Create these environment variables in your deployment platform:

```
GMAIL_USER=your-gmail@gmail.com
GMAIL_PASS=your-app-password
OPENAI_API_KEY=your-openai-api-key
PORT=3000
NODE_ENV=production
```

## Deployment Options

### Option 1: Heroku (Recommended)

1. **Install Heroku CLI**
   ```bash
   # macOS
   brew tap heroku/brew && brew install heroku
   
   # Or download from https://devcenter.heroku.com/articles/heroku-cli
   ```

2. **Login and Create App**
   ```bash
   heroku login
   heroku create your-app-name
   ```

3. **Set Environment Variables**
   ```bash
   heroku config:set GMAIL_USER=your-gmail@gmail.com
   heroku config:set GMAIL_PASS=your-app-password
   heroku config:set OPENAI_API_KEY=your-openai-api-key
   heroku config:set NODE_ENV=production
   ```

4. **Deploy**
   ```bash
   git add .
   git commit -m "Deploy to production"
   git push heroku main
   ```

5. **Open App**
   ```bash
   heroku open
   ```

### Option 2: Railway

1. **Connect GitHub Repository**
   - Go to [Railway.app](https://railway.app)
   - Connect your GitHub account
   - Import this repository

2. **Set Environment Variables**
   - In Railway dashboard, go to Variables tab
   - Add all required environment variables

3. **Deploy**
   - Railway will automatically deploy on git push

### Option 3: Vercel (Serverless)

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Deploy**
   ```bash
   vercel
   ```

3. **Set Environment Variables**
   - Use Vercel dashboard to add environment variables

## Post-Deployment Checklist

- [ ] Verify all environment variables are set
- [ ] Test email functionality
- [ ] Check cron job is running
- [ ] Verify form submissions work
- [ ] Test AI quote generation
- [ ] Monitor logs for errors

## Monitoring

### Heroku Logs
```bash
heroku logs --tail
```

### Health Check
Your app should be accessible at: `https://your-app-name.herokuapp.com`

## Troubleshooting

### Common Issues

1. **Gmail Authentication Error**
   - Ensure 2FA is enabled on Gmail
   - Use App Password, not regular password
   - Check GMAIL_USER and GMAIL_PASS variables

2. **OpenAI API Error**
   - Verify API key is correct
   - Check API usage limits
   - Ensure billing is set up

3. **Port Issues**
   - Heroku automatically assigns PORT
   - Don't hardcode port in server.js

4. **Cron Job Not Running**
   - Check server logs
   - Verify timezone settings
   - Ensure app doesn't sleep (use uptimerobot.com)

## Security Notes

- Never commit `.env` file to git
- Use environment variables for all secrets
- Enable HTTPS in production
- Consider rate limiting for API endpoints

## Scaling

- Monitor memory usage
- Consider database for large user bases
- Implement proper logging
- Add error tracking (Sentry)