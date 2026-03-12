import { NextRequest, NextResponse } from 'next/server';

// Initialize DB on first request
let dbInitialized = false;

async function ensureDb() {
  if (!dbInitialized && process.env.DATABASE_URL) {
    const { initDb } = await import('@/lib/db');
    await initDb();
    dbInitialized = true;
  }
}

// POST - Save new survey response
export async function POST(request: NextRequest) {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }
    await ensureDb();
    const { saveResponse } = await import('@/lib/db');
    const body = await request.json();
    const id = await saveResponse(body.answers);
    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error saving response:', error);
    return NextResponse.json({ error: 'Failed to save response' }, { status: 500 });
  }
}

// GET - Get all responses (requires admin password)
export async function GET(request: NextRequest) {
  try {
    const password = request.headers.get('x-admin-password');
    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }
    
    await ensureDb();
    const { getAllResponses } = await import('@/lib/db');
    const responses = await getAllResponses();
    return NextResponse.json({ responses });
  } catch (error) {
    console.error('Error fetching responses:', error);
    return NextResponse.json({ error: 'Failed to fetch responses' }, { status: 500 });
  }
}

// DELETE - Delete a response (requires admin password)
export async function DELETE(request: NextRequest) {
  try {
    const password = request.headers.get('x-admin-password');
    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }
    
    const { id } = await request.json();
    await ensureDb();
    const { deleteResponse } = await import('@/lib/db');
    const deleted = await deleteResponse(id);
    
    if (deleted) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Response not found' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting response:', error);
    return NextResponse.json({ error: 'Failed to delete response' }, { status: 500 });
  }
}
