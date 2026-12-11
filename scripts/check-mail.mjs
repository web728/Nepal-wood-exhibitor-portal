import nodemailer from 'nodemailer';
const user=process.env.SMTP_USER || process.env.GMAIL_SENDER || process.env.GMAIL_USER || process.env.GMAIL_EMAIL;
const pass=(process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g,'');
if (!user || !pass) { console.error('Missing SMTP_USER or SMTP_PASS.'); process.exit(1); }
const port=Number(process.env.SMTP_PORT || 465);
const transport=nodemailer.createTransport({host:process.env.SMTP_HOST || 'smtp.gmail.com',port,secure:(process.env.SMTP_SECURE || String(port===465))==='true',auth:{user,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:30000});
try {
  await transport.verify(); console.log('SMTP authentication succeeded.');
  const recipient=process.argv[2];
  if(recipient) { if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) throw new Error('Provide one valid test recipient.'); const info=await transport.sendMail({from:process.env.EMAIL_FROM || `Nepal Wood Expo <${user}>`,to:recipient,subject:'Nepal Wood portal SMTP test',text:'This is a test message from the Nepal Wood exhibitor portal.'}); if(!info.accepted?.length)throw new Error('SMTP rejected recipient.');console.log('SMTP accepted test email. Check the recipient inbox and spam folder.'); }
} catch(e) { console.error('SMTP check failed:',e.message);process.exitCode=1; } finally {transport.close();}
