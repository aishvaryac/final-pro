import { Pinecone } from '@pinecone-database/pinecone';
import type { ComplaintRecord, UserRole, VectorSearchHit } from '../../shared/types.ts';
import { AppError } from '../middleware/security.ts';
import { embedTextForVector } from './aiService.ts';

export interface PineconeStatus {
  configured: boolean;
  indexName: string | null;
  requiredEnvVars: string[];
}

export function getPineconeStatus(): PineconeStatus {
  const apiKey = process.env.PINECONE_API_KEY?.trim();
  const indexName = process.env.PINECONE_INDEX?.trim() || null;
  return {
    configured: Boolean(apiKey && indexName),
    indexName,
    requiredEnvVars: ['PINECONE_API_KEY', 'PINECONE_INDEX', 'GEMINI_API_KEY'],
  };
}

function getPineconeIndex() {
  const apiKey = process.env.PINECONE_API_KEY?.trim();
  const indexName = process.env.PINECONE_INDEX?.trim();
  if (!apiKey || !indexName) {
    throw new AppError(
      503,
      'Pinecone vector database is not configured. Set PINECONE_API_KEY and PINECONE_INDEX in backend environment variables.'
    );
  }
  const pc = new Pinecone({ apiKey });
  return pc.index({ name: indexName });
}

export function validateRetrievedPermissions(
  hits: VectorSearchHit[],
  authUser: { sub: string; role: UserRole }
): VectorSearchHit[] {
  return hits.filter((hit) => {
    if (authUser.role === 'admin' || authUser.role === 'manager') return true;
    if (hit.visibility === 'campus') return true;
    return hit.ownerId === authUser.sub;
  });
}

export async function indexComplaintInPinecone(complaint: ComplaintRecord): Promise<boolean> {
  const status = getPineconeStatus();
  if (!status.configured) return false;

  const index = getPineconeIndex();
  const embedding = await embedTextForVector(
    `${complaint.title}\nCategory: ${complaint.category}\nLocation: ${complaint.location}\n${complaint.description}`
  );

  await index.upsert({
    records: [
      {
        id: complaint.id,
        values: embedding,
        metadata: {
          title: complaint.title,
          snippet: complaint.description.slice(0, 260),
          category: complaint.category,
          ownerId: complaint.studentId,
          tenantDepartment: complaint.studentDepartment,
          visibility: 'private',
        },
      },
    ],
  });
  return true;
}

export async function searchVectorsWithTenantIsolation(params: {
  query: string;
  topK: number;
  authUser: { sub: string; role: UserRole; department: string };
}): Promise<VectorSearchHit[]> {
  const index = getPineconeIndex();
  const vector = await embedTextForVector(params.query);

  // Enforce tenant/user isolation directly inside Pinecone metadata query filter
  const filter =
    params.authUser.role === 'admin' || params.authUser.role === 'manager'
      ? undefined
      : {
          $or: [{ ownerId: { $eq: params.authUser.sub } }, { visibility: { $eq: 'campus' } }],
        };

  const result = await index.query({
    vector,
    topK: params.topK,
    includeMetadata: true,
    ...(filter ? { filter } : {}),
  });

  const rawHits: VectorSearchHit[] = (result.matches || []).map((m) => {
    const meta = (m.metadata || {}) as Record<string, unknown>;
    return {
      id: m.id,
      score: typeof m.score === 'number' ? Math.round(m.score * 1000) / 1000 : 0,
      title: typeof meta.title === 'string' ? meta.title : 'Campus Record',
      snippet: typeof meta.snippet === 'string' ? meta.snippet : '',
      category: typeof meta.category === 'string' ? meta.category : 'Others',
      ownerId: typeof meta.ownerId === 'string' ? meta.ownerId : '',
      visibility: meta.visibility === 'campus' ? 'campus' : 'private',
    };
  });

  // Post-retrieval ownership validation (defense in depth)
  return validateRetrievedPermissions(rawHits, {
    sub: params.authUser.sub,
    role: params.authUser.role,
  });
}
