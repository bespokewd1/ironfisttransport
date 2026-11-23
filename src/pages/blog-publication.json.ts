import { getPublishedPosts } from "../lib/posts";

// Only already-public IDs are exposed. Future titles, dates and drafts stay private.
export async function GET() {
  const posts = await getPublishedPosts();
  return new Response(JSON.stringify({ published: posts.map((post) => post.id).sort() }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-cache" },
  });
}
