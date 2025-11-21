import { NextRequest, NextResponse } from 'next/server'
import { google } from 'googleapis'
import OpenAI from 'openai'

export async function POST(request: NextRequest) {
  try {
    const { credentials, openaiKey, messageId, threadId, subject, from, body } = await request.json()

    if (!credentials || !openaiKey) {
      return NextResponse.json({ success: false, error: 'Missing credentials or API key' })
    }

    const creds = JSON.parse(credentials)

    const oauth2Client = new google.auth.OAuth2(
      creds.client_id,
      creds.client_secret,
      'urn:ietf:wg:oauth:2.0:oob'
    )

    oauth2Client.setCredentials({
      refresh_token: creds.refresh_token
    })

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client })

    // Generate AI reply using OpenAI
    const openai = new OpenAI({ apiKey: openaiKey })

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful email assistant. Write professional, concise, and friendly email replies. Keep responses under 200 words.'
        },
        {
          role: 'user',
          content: `Please write a reply to this email:

Subject: ${subject}
From: ${from}

Email content:
${body}

Write a professional and helpful reply.`
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    })

    const replyText = completion.choices[0].message.content || 'Thank you for your email. I will get back to you soon.'

    // Extract email address from "Name <email>" format
    const emailMatch = from.match(/<(.+?)>/) || [null, from]
    const toEmail = emailMatch[1] || from

    // Create reply
    const replySubject = subject.startsWith('Re:') ? subject : `Re: ${subject}`

    const message = [
      `To: ${toEmail}`,
      `Subject: ${replySubject}`,
      'Content-Type: text/plain; charset=utf-8',
      '',
      replyText
    ].join('\n')

    const encodedMessage = Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')

    await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedMessage,
        threadId: threadId
      }
    })

    // Mark original as read
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: {
        removeLabelIds: ['UNREAD']
      }
    })

    return NextResponse.json({ success: true, reply: replyText })
  } catch (error: any) {
    console.error('Reply error:', error)
    return NextResponse.json({ success: false, error: error.message })
  }
}
