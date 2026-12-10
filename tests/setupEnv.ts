import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const testTempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sparkdesk-jest-'));
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'jest-super-secure-secret-key-for-testing-32bytes';
process.env.MONGODB_URI = '';
process.env.ADMIN_PASSCODE = '';
process.env.GEMINI_API_KEY = '';
process.env.PINECONE_API_KEY = '';
process.env.PINECONE_INDEX = '';
process.env.SPARKDESK_DATA_DIR = path.join(testTempDir, 'data');
process.env.SPARKDESK_UPLOADS_DIR = path.join(testTempDir, 'uploads');
process.env.AI_RATE_LIMIT_MAX = '3';
process.env.AUTH_RATE_LIMIT_MAX = '100';
process.env.GLOBAL_RATE_LIMIT_MAX = '1000';
