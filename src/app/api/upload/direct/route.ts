// Same-site image upload (Neil 2026-12-17): myguestplayers.com can't PUT straight to the
// bucket (its CORS lists soccer-near-me.com only), so the file comes here and we store it.
// Images are compressed in the browser first, so they stay under the 4.5 MB body limit.
import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { auth } from "@/lib/auth";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const s3 = new S3Client({
  region: process.env.AWS_S3_REGION || "us-east-1",
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID || "", secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "" },
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const contentType = req.headers.get("content-type") || "";
  if (!ALLOWED_TYPES.includes(contentType)) return NextResponse.json({ error: "File type not allowed. Use JPEG, PNG, WebP, or GIF." }, { status: 400 });
  const body = Buffer.from(await req.arrayBuffer());
  if (!body.length || body.length > 4_400_000) return NextResponse.json({ error: "That photo is too large. Try a smaller one." }, { status: 413 });
  const ext = contentType.split("/")[1].replace("jpeg", "jpg");
  const key = `soccer-directory/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  try {
    await s3.send(new PutObjectCommand({ Bucket: process.env.AWS_S3_BUCKET || "anytime-soccer-media", Key: key, ContentType: contentType, Body: body }));
  } catch (err) {
    console.error("Direct upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
  const cdnUrl = `${(process.env.CLOUDFRONT_URL || "https://d2vm0l3c6tu9qp.cloudfront.net").replace(/\/$/, "")}/${key}`;
  return NextResponse.json({ cdnUrl });
}
