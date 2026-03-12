import { neon, NeonQueryFunction } from '@neondatabase/serverless';

let sql: NeonQueryFunction<false, false> | null = null;

function getDb() {
  if (!sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL not configured');
    }
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

export interface SurveyResponse {
  id: number;
  answers: Record<string, any>;
  created_at: string;
}

// Initialize database table
export async function initDb() {
  const db = getDb();
  await db`
    CREATE TABLE IF NOT EXISTS survey_responses (
      id SERIAL PRIMARY KEY,
      answers JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
}

// Save a new survey response
export async function saveResponse(answers: Record<string, any>): Promise<number> {
  const db = getDb();
  const result = await db`
    INSERT INTO survey_responses (answers)
    VALUES (${JSON.stringify(answers)})
    RETURNING id
  `;
  return result[0].id;
}

// Get all survey responses
export async function getAllResponses(): Promise<SurveyResponse[]> {
  const db = getDb();
  const result = await db`
    SELECT id, answers, created_at
    FROM survey_responses
    ORDER BY created_at DESC
  `;
  return result as SurveyResponse[];
}

// Delete a survey response
export async function deleteResponse(id: number): Promise<boolean> {
  const db = getDb();
  const result = await db`
    DELETE FROM survey_responses
    WHERE id = ${id}
    RETURNING id
  `;
  return result.length > 0;
}

export default getDb;
