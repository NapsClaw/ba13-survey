import { NextRequest, NextResponse } from 'next/server'

let dbInitialized = false

async function ensureDb() {
  if (!dbInitialized && process.env.DATABASE_URL) {
    const { initDb } = await import('@/lib/db')
    await initDb()
    dbInitialized = true
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    
    // Try to save to database if configured
    if (process.env.DATABASE_URL) {
      await ensureDb()
      const { saveResponse } = await import('@/lib/db')
      const id = await saveResponse(data)
      console.log('Response saved to DB:', id)
      return NextResponse.json({ 
        success: true, 
        id,
        message: 'Resposta registrada com sucesso!' 
      })
    }
    
    // Fallback to console logging
    const response = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: new Date().toISOString(),
    }
    console.log('Response (no DB):', JSON.stringify(response, null, 2))
    
    return NextResponse.json({ 
      success: true, 
      id: response.id,
      message: 'Resposta registrada com sucesso!' 
    })
    
  } catch (error) {
    console.error('Submit error:', error)
    return NextResponse.json(
      { success: false, error: 'Erro ao processar resposta' },
      { status: 500 }
    )
  }
}
