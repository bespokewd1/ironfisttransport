import { getCollection } from "astro:content";
import { BLOG_BUILD_TIME, isPostPublished } from "./blog-publication.mjs";

export async function getPublishedPosts() {
  const posts = await getCollection("blog", ({ data }) => isPostPublished(data, BLOG_BUILD_TIME));
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
