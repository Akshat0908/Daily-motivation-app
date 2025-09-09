const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const nodemailer = require('nodemailer');
const sgMail = require('@sendgrid/mail');
const cron = require('node-cron');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'users.json');
const LOG_FILE = path.join(__dirname, 'email_log.json');

// Middleware
app.use(express.json());
app.use(express.static('.'));

// Email service configuration - prioritize SendGrid for production
let transporter;
let usingSendGrid = false;

async function initializeEmailService() {
  try {
    // Check if SendGrid API key is provided
    if (process.env.SENDGRID_API_KEY) {
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
      usingSendGrid = true;
      console.log('📧 SendGrid email service initialized');
      console.log('✅ Ready for production email delivery!');
    } else if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      // Use Gmail/SMTP if credentials provided
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });
      console.log('📧 Gmail SMTP service initialized');
    } else {
      // Fallback to test email service
      console.log('No email credentials found. Creating test email account...');
      const testAccount = await nodemailer.createTestAccount();
      
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      
      console.log('📧 Test email account created:');
      console.log('User:', testAccount.user);
      console.log('Pass:', testAccount.pass);
      console.log('Preview emails at: https://ethereal.email');
    }
  } catch (error) {
    console.error('Error initializing email service:', error);
  }
}

// Initialize email service
initializeEmailService();

// Initialize data files
async function initializeDataFiles() {
    try {
        await fs.access(DATA_FILE);
    } catch {
        await fs.writeFile(DATA_FILE, JSON.stringify([]));
    }
    
    try {
        await fs.access(LOG_FILE);
    } catch {
        await fs.writeFile(LOG_FILE, JSON.stringify([]));
    }
}

// Read data from JSON file
async function readData(filename) {
    try {
        const data = await fs.readFile(filename, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${filename}:`, error);
        return [];
    }
}

// Write data to JSON file
async function writeData(filename, data) {
    try {
        await fs.writeFile(filename, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error(`Error writing to ${filename}:`, error);
    }
}

// Generate motivational quote using OpenRouter API
async function generateMotivationalQuote(subject) {
    try {
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
            model: 'qwen/qwen-2.5-coder-32b-instruct',
            messages: [
                {
                    role: 'system',
                    content: 'You are a motivational coach. Generate a short, inspiring quote (max 100 characters) that relates to the given subject. Be uplifting and positive.'
                },
                {
                    role: 'user',
                    content: `Generate a motivational quote related to: ${subject}`
                }
            ],
            max_tokens: 50,
            temperature: 0.8
        }, {
            headers: {
                'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'http://localhost:3000',
                'X-Title': 'Daily Motivation App'
            }
        });
        
        return response.data.choices[0].message.content.trim().replace(/"/g, '');
    } catch (error) {
        console.error('Error generating quote:', error);
        // Fallback quotes if API fails
        const fallbackQuotes = [
            "Every day is a new opportunity to grow and succeed!",
            "Believe in yourself and all that you are capable of achieving.",
            "Success is not final, failure is not fatal: it is the courage to continue that counts.",
            "The only way to do great work is to love what you do.",
            "Your potential is endless. Go do what you were created to do."
        ];
        return fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
    }
}

// Check if email was already sent today
async function wasEmailSentToday(email) {
    const logs = await readData(LOG_FILE);
    const today = new Date().toDateString();
    
    return logs.some(log => 
        log.email === email && 
        new Date(log.timestamp).toDateString() === today
    );
}

// Log email send
async function logEmailSend(email, subject, quote, status) {
    const logs = await readData(LOG_FILE);
    logs.push({
        email,
        subject,
        quote,
        status,
        timestamp: new Date().toISOString()
    });
    await writeData(LOG_FILE, logs);
}



// Universal email sending function
async function sendEmail(to, subject, htmlContent, textContent) {
    try {
        if (usingSendGrid) {
            // Use SendGrid
            const msg = {
                to: to,
                from: process.env.SENDGRID_FROM_EMAIL || 'noreply@yourdomain.com',
                subject: subject,
                text: textContent,
                html: htmlContent,
            };
            
            const response = await sgMail.send(msg);
            console.log('✅ Email sent via SendGrid');
            return { success: true, messageId: response[0].headers['x-message-id'] };
        } else {
            // Use nodemailer (Gmail or test service)
            if (!transporter) {
                await initializeEmailService();
            }
            
            const mailOptions = {
                from: process.env.EMAIL_USER || 'test@ethereal.email',
                to: to,
                subject: subject,
                html: htmlContent,
                text: textContent
            };
            
            const info = await transporter.sendMail(mailOptions);
            console.log('✅ Email sent via SMTP');
            
            // If using Ethereal, provide preview URL
            if (info.messageId && !process.env.EMAIL_USER) {
                const previewUrl = nodemailer.getTestMessageUrl(info);
                console.log('🔗 Preview URL:', previewUrl);
                return { success: true, messageId: info.messageId, previewUrl: previewUrl };
            }
            
            return { success: true, messageId: info.messageId };
        }
    } catch (error) {
        console.error('❌ Error sending email:', error);
        return { success: false, error: error.message };
    }
}

// Send motivational email
async function sendMotivationalEmail(user) {
    try {
        // Check if email was already sent today
        if (await wasEmailSentToday(user.email)) {
            console.log(`📧 Email already sent today to ${user.email}`);
            return;
        }
        
        // Generate motivational quote
        const quote = await generateMotivationalQuote(user.subject);
        
        // Email content
        const subject = `${user.subject} - ${new Date().toLocaleDateString()}`;
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; color: white;">
                    <h1 style="margin: 0; font-size: 24px;">🌟 Your Daily Motivation</h1>
                </div>
                
                <div style="padding: 30px; background-color: #f8f9fa; border-radius: 10px; margin-top: 20px;">
                    <blockquote style="font-size: 18px; font-style: italic; color: #333; text-align: center; margin: 0; padding: 20px; border-left: 4px solid #667eea; background-color: white; border-radius: 5px;">
                        "${quote}"
                    </blockquote>
                </div>
                
                <div style="text-align: center; margin-top: 30px; color: #666;">
                    <p>Have an amazing day! 🚀</p>
                    <p style="font-size: 12px;">You're receiving this because you signed up for daily motivation reminders.</p>
                </div>
            </div>
        `;
        const textContent = `Daily Motivation - ${user.subject}\n\n"${quote}"\n\nHave an amazing day!\n\nYou're receiving this because you signed up for daily motivation reminders.`;
        
        const result = await sendEmail(user.email, subject, htmlContent, textContent);
        
        if (result.success) {
            await logEmailSend(user.email, user.subject, quote, 'success');
            console.log(`📧 Motivational email sent to ${user.email}`);
        } else {
            await logEmailSend(user.email, user.subject, quote, 'failed');
        }
        
    } catch (error) {
        console.error(`❌ Error sending email to ${user.email}:`, error);
        await logEmailSend(user.email, user.subject, '', 'failed');
    }
}

// API endpoint to setup reminder
app.post('/api/setup-reminder', async (req, res) => {
    try {
        const { email, subject, reminderTime, timezone } = req.body;
        
        if (!email || !subject || !reminderTime) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        const users = await readData(DATA_FILE);
        
        // Check if user already exists, update if so
        const existingUserIndex = users.findIndex(user => user.email === email);
        const userData = {
            email,
            subject,
            reminderTime,
            timezone,
            createdAt: existingUserIndex >= 0 ? users[existingUserIndex].createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        if (existingUserIndex >= 0) {
            users[existingUserIndex] = userData;
        } else {
            users.push(userData);
        }
        
        await writeData(DATA_FILE, users);
        
        res.json({ 
            success: true, 
            message: 'Reminder setup successfully!',
            user: userData
        });
        
    } catch (error) {
        console.error('Error setting up reminder:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// API endpoint to get user data (for testing)
app.get('/api/users', async (req, res) => {
    try {
        const users = await readData(DATA_FILE);
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching users' });
    }
});

// API endpoint to get email logs (for testing)
app.get('/api/logs', async (req, res) => {
    try {
        const logs = await readData(LOG_FILE);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching logs' });
    }
});

// API endpoint to manually trigger email (for testing)
app.post('/api/send-test-email', async (req, res) => {
    try {
        const { email, subject } = req.body;
        
        if (!email || !subject) {
            return res.status(400).json({ success: false, message: 'Email and subject are required' });
        }
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; color: white;">
                    <h1 style="margin: 0; font-size: 24px;">🧪 Test Email</h1>
                </div>
                <div style="padding: 30px; background-color: #f8f9fa; border-radius: 10px; margin-top: 20px;">
                    <p style="font-size: 16px; color: #333; text-align: center;">This is a test email from your Daily Motivation automation system!</p>
                    <p style="font-size: 14px; color: #666; text-align: center;">Subject: ${subject}</p>
                    <p style="font-size: 14px; color: #666; text-align: center;">✅ Email system is working correctly!</p>
                </div>
            </div>
        `;
        const textContent = `Test Email\n\nThis is a test email from your Daily Motivation automation system!\nSubject: ${subject}\n✅ Email system is working correctly!`;
        
        const result = await sendEmail(email, `Test: ${subject}`, htmlContent, textContent);
        
        if (result.success) {
            const response = { success: true, message: 'Test email sent!' };
            if (result.previewUrl) {
                response.previewUrl = result.previewUrl;
            }
            res.json(response);
        } else {
            res.status(500).json({ success: false, message: 'Failed to send email', error: result.error });
        }
    } catch (error) {
        console.error('❌ Error sending test email:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// API endpoint to test quote generation
app.post('/api/test-quote', async (req, res) => {
    try {
        const { subject } = req.body;
        if (!subject) {
            return res.status(400).json({ error: 'Subject is required' });
        }
        
        const quote = await generateMotivationalQuote(subject);
        res.json({ 
            success: true, 
            subject: subject,
            quote: quote,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error testing quote generation:', error.message);
        res.status(500).json({ 
            error: 'Failed to generate quote', 
            details: error.message 
        });
    }
});

// Schedule email sending (runs every minute to check for users)
// Enhanced scheduling - check every 30 seconds for more accurate timing
cron.schedule('*/30 * * * * *', async () => {
    try {
        const users = await readData(DATA_FILE);
        
        for (const user of users) {
            // Get current time in user's timezone with precise formatting
            const userTimezone = user.timezone || 'UTC';
            const now = new Date();
            
            // Create date object in user's timezone
            const userTime = new Date(now.toLocaleString("en-US", {timeZone: userTimezone}));
            const currentHour = userTime.getHours().toString().padStart(2, '0');
            const currentMinute = userTime.getMinutes().toString().padStart(2, '0');
            const currentSecond = userTime.getSeconds().toString().padStart(2, '0');
            const currentTime = `${currentHour}:${currentMinute}`;
            const currentTimeWithSeconds = `${currentHour}:${currentMinute}:${currentSecond}`;
            
            // Enhanced logging with more timing details
            const dayOfWeek = userTime.toLocaleDateString('en-US', { weekday: 'long', timeZone: userTimezone });
            const fullDate = userTime.toLocaleDateString('en-US', { timeZone: userTimezone });
            
            // Only log when checking for matches, reduce spam
             if (currentSecond === '00' || currentSecond === '30') {
                 console.log(`⏰ [${currentTimeWithSeconds}] Checking users for scheduled time: ${currentTime} (${userTimezone})`);
             }
            
            // Check if current time matches scheduled time (within the minute)
            if (user.reminderTime === currentTime) {
                // Additional check to prevent duplicate sends within the same minute
                const lastSentKey = `${user.email}_${fullDate}_${currentTime}`;
                if (!global.sentToday) global.sentToday = new Set();
                
                if (!global.sentToday.has(lastSentKey)) {
                    console.log(`📧 [${currentTimeWithSeconds}] Sending scheduled email to ${user.email} - Perfect timing match!`);
                    global.sentToday.add(lastSentKey);
                    await sendMotivationalEmail(user);
                } else {
                    console.log(`⏭️  [${currentTimeWithSeconds}] Email already sent to ${user.email} at ${currentTime} today`);
                }
            }
        }
    } catch (error) {
        console.error('Error in scheduled email check:', error);
    }
});

// Clear the sent tracking at midnight
cron.schedule('0 0 * * *', () => {
    console.log('🔄 Clearing daily email tracking at midnight');
    global.sentToday = new Set();
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
async function startServer() {
    await initializeDataFiles();
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log('📧 Email automation is active!');
        console.log('⏰ Checking for scheduled emails every minute...');
    });
}

startServer();

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down server gracefully...');
    process.exit(0);
});