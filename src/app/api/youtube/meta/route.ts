import { NextRequest, NextResponse } from "next/server";
import { extractYouTubeVideoId } from "@/lib/youtube";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url")?.trim() || "";
  const videoId = extractYouTubeVideoId(url);

  if (!videoId) {
    return NextResponse.json({ error: "Invalid YouTube video URL" }, { status: 400 });
  }

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const res = await fetch(oembedUrl, { next: { revalidate: 3600 } });
    if (!res.ok) {
      return NextResponse.json({ videoId, title: "", author: "" });
    }
    const data = await res.json();
    return NextResponse.json({
      videoId,
      title: String(data.title || ""),
      author: String(data.author_name || ""),
      thumbnail: String(data.thumbnail_url || ""),
    });
  } catch {
    return NextResponse.json({ videoId, title: "", author: "" });
  }
}
