import { notConfigured } from "@/lib/errors";

export type UploadInput = { path: string; contentType: string; body: ArrayBuffer };

export type StorageAdapter = {
  configured: boolean;
  upload(input: UploadInput): Promise<{ path: string; publicUrl: string | null }>;
  remove(path: string): Promise<void>;
};

const supabaseUrl = (): string | undefined => process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = (): string | undefined => process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = (): string => process.env.SUPABASE_STORAGE_BUCKET ?? "media";

export const storage: StorageAdapter = {
  get configured() {
    return Boolean(supabaseUrl() && serviceKey());
  },

  async upload(input) {
    if (!supabaseUrl() || !serviceKey()) {
      throw notConfigured("Media storage (set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)");
    }
    const response = await fetch(`${supabaseUrl()}/storage/v1/object/${bucket()}/${input.path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${serviceKey()}`,
        "content-type": input.contentType,
        "x-upsert": "false",
      },
      body: input.body,
    });
    if (!response.ok) {
      throw new Error(`Storage rejected the upload with status ${response.status}`);
    }
    return { path: input.path, publicUrl: null };
  },

  async remove(path) {
    if (!supabaseUrl() || !serviceKey()) {
      throw notConfigured("Media storage (set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)");
    }
    await fetch(`${supabaseUrl()}/storage/v1/object/${bucket()}/${path}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${serviceKey()}` },
    });
  },
};
