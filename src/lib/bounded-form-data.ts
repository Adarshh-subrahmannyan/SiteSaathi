export type BoundedFormDataResult =
  | { formData: FormData; tooLarge: false }
  | { formData: null; tooLarge: true };

export async function readBoundedFormData(
  request: Request,
  maxBytes: number,
): Promise<BoundedFormDataResult> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { formData: null, tooLarge: true };
  }

  if (!request.body) {
    return { formData: await request.formData(), tooLarge: false };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return { formData: null, tooLarge: true };
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  chunks.forEach((chunk) => {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  });

  const replay = new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body,
  });

  return { formData: await replay.formData(), tooLarge: false };
}
