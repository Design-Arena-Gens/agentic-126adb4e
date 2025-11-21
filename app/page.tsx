'use client'

import { useState } from 'react'

export default function Home() {
  const [credentials, setCredentials] = useState('')
  const [openaiKey, setOpenaiKey] = useState('')
  const [status, setStatus] = useState('')
  const [emails, setEmails] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const handleAuth = async () => {
    try {
      setLoading(true)
      setStatus('Authenticating...')

      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credentials, openaiKey }),
      })

      const data = await response.json()

      if (data.success) {
        setStatus('✓ Authenticated successfully')
        localStorage.setItem('credentials', credentials)
        localStorage.setItem('openaiKey', openaiKey)
      } else {
        setStatus('✗ Authentication failed: ' + data.error)
      }
    } catch (error: any) {
      setStatus('✗ Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchEmails = async () => {
    try {
      setLoading(true)
      setStatus('Fetching emails...')

      const response = await fetch('/api/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credentials: credentials || localStorage.getItem('credentials'),
          openaiKey: openaiKey || localStorage.getItem('openaiKey')
        }),
      })

      const data = await response.json()

      if (data.success) {
        setEmails(data.emails)
        setStatus(`✓ Found ${data.emails.length} unread emails`)
      } else {
        setStatus('✗ Failed to fetch emails: ' + data.error)
      }
    } catch (error: any) {
      setStatus('✗ Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const replyToEmail = async (messageId: string, threadId: string, subject: string, from: string, body: string) => {
    try {
      setLoading(true)
      setStatus(`Generating AI reply for: ${subject}...`)

      const response = await fetch('/api/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credentials: credentials || localStorage.getItem('credentials'),
          openaiKey: openaiKey || localStorage.getItem('openaiKey'),
          messageId,
          threadId,
          subject,
          from,
          body
        }),
      })

      const data = await response.json()

      if (data.success) {
        setStatus(`✓ Replied successfully to: ${subject}`)
        fetchEmails()
      } else {
        setStatus('✗ Failed to reply: ' + data.error)
      }
    } catch (error: any) {
      setStatus('✗ Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const replyToAll = async () => {
    for (const email of emails) {
      await replyToEmail(email.id, email.threadId, email.subject, email.from, email.body)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-gray-800">Gmail AI Agent</h1>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-700">Setup</h2>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Gmail OAuth2 Credentials (JSON)
            </label>
            <textarea
              className="w-full p-3 border border-gray-300 rounded-md font-mono text-sm"
              rows={6}
              value={credentials}
              onChange={(e) => setCredentials(e.target.value)}
              placeholder='{"client_id":"...","client_secret":"...","refresh_token":"..."}'
            />
            <p className="text-xs text-gray-500 mt-1">
              Get credentials from Google Cloud Console → APIs & Services → Credentials
            </p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              OpenAI API Key
            </label>
            <input
              type="password"
              className="w-full p-3 border border-gray-300 rounded-md"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              placeholder="sk-..."
            />
          </div>

          <button
            onClick={handleAuth}
            disabled={loading || !credentials || !openaiKey}
            className="w-full bg-blue-600 text-white py-3 rounded-md font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Save Credentials'}
          </button>

          {status && (
            <div className="mt-4 p-3 bg-gray-100 rounded-md text-sm">
              {status}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-700">Email Management</h2>

          <div className="flex gap-4 mb-4">
            <button
              onClick={fetchEmails}
              disabled={loading}
              className="flex-1 bg-green-600 text-white py-3 rounded-md font-semibold hover:bg-green-700 disabled:bg-gray-400"
            >
              Fetch Unread Emails
            </button>

            <button
              onClick={replyToAll}
              disabled={loading || emails.length === 0}
              className="flex-1 bg-purple-600 text-white py-3 rounded-md font-semibold hover:bg-purple-700 disabled:bg-gray-400"
            >
              Reply to All with AI
            </button>
          </div>

          {emails.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-700">Unread Emails ({emails.length})</h3>
              {emails.map((email) => (
                <div key={email.id} className="border border-gray-200 rounded-md p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800">{email.subject}</h4>
                      <p className="text-sm text-gray-600">From: {email.from}</p>
                      <p className="text-sm text-gray-500">{email.date}</p>
                    </div>
                    <button
                      onClick={() => replyToEmail(email.id, email.threadId, email.subject, email.from, email.body)}
                      disabled={loading}
                      className="bg-blue-500 text-white px-4 py-2 rounded-md text-sm hover:bg-blue-600 disabled:bg-gray-400"
                    >
                      AI Reply
                    </button>
                  </div>
                  <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{email.snippet}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">Setup Instructions</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
            <li>Go to <a href="https://console.cloud.google.com" target="_blank" className="underline">Google Cloud Console</a></li>
            <li>Create a new project or select existing one</li>
            <li>Enable Gmail API</li>
            <li>Create OAuth 2.0 credentials (Desktop app)</li>
            <li>Download credentials and get refresh token using OAuth Playground</li>
            <li>Paste credentials JSON and OpenAI API key above</li>
            <li>Click "Fetch Unread Emails" to see your inbox</li>
            <li>Use AI to reply to individual emails or all at once</li>
          </ol>
        </div>
      </div>
    </main>
  )
}
