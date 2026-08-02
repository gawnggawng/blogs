import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { getAuthorSession } from "@/lib/auth/session";
import {
  UPLOAD_ALLOWED_CONTENT_TYPES,
  UPLOAD_MAX_BYTES,
} from "@/lib/content/upload";
import { requireBlobEnv } from "@/lib/env";

export { UPLOAD_ALLOWED_CONTENT_TYPES, UPLOAD_MAX_BYTES };

export async function assertAuthorCanUpload(): Promise<void> {
  if (!(await getAuthorSession())) {
    throw new Error("Not authenticated");
  }
}

export function uploadTokenOptions() {
  return {
    allowedContentTypes: [...UPLOAD_ALLOWED_CONTENT_TYPES],
    maximumSizeInBytes: UPLOAD_MAX_BYTES,
    addRandomSuffix: true,
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  const { BLOB_READ_WRITE_TOKEN } = requireBlobEnv();

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token: BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async () => {
        await assertAuthorCanUpload();
        return uploadTokenOptions();
      },
      onUploadCompleted: async () => {
        // Webhook does not fire against localhost without a tunnel (U10).
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 400 },
    );
  }
}
