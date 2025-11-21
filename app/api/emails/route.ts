import { NextRequest, NextResponse } from 'next/server'
import { google } from 'googleapis'

export async function POST(request: NextRequest) {
  try {
    const { credentials } = await request.json()

    if (!credentials) {
      return NextResponse.json({ success: false, error: 'Missing credentials' })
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

    const response = await gmail.users.messages.list({
      userId: 'me',
      q: 'is:unread',
      maxResults: 10
    })

    const messages = response.data.messages || []

    const emails = await Promise.all(
      messages.map(async (message) => {
        const msg = await gmail.users.messages.get({
          userId: 'me',
          id: message.id!,
          format: 'full'
        })

        const headers = msg.data.payload?.headers || []
        const subject = headers.find((h: any) => h.name === 'Subject')?.value || 'No Subject'
        const from = headers.find((h: any) => h.name === 'From')?.value || 'Unknown'
        const date = headers.find((h: any) => h.name === 'Date')?.value || ''

        let body = ''
        if (msg.data.payload?.parts) {
          const textPart = msg.data.payload.parts.find((part: any) => part.mimeType === 'text/plain')
          if (textPart?.body?.data) {
            body = Buffer.from(textPart.body.data, 'base64').toString('utf-8')
          }
        } else if (msg.data.payload?.body?.data) {
          body = Buffer.from(msg.data.payload.body.data, 'base64').toString('utf-8')
        }

        return {
          id: message.id,
          threadId: msg.data.threadId,
          subject,
          from,
          date,
          snippet: msg.data.snippet,
          body: body.substring(0, 500)
        }
      })
    )

    return NextResponse.json({ success: true, emails })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message })
  }
}
