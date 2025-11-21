import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { credentials, openaiKey } = await request.json()

    if (!credentials || !openaiKey) {
      return NextResponse.json({ success: false, error: 'Missing credentials or API key' })
    }

    const creds = JSON.parse(credentials)

    if (!creds.client_id || !creds.client_secret || !creds.refresh_token) {
      return NextResponse.json({ success: false, error: 'Invalid credentials format' })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message })
  }
}
