import { z, defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { parsePublicationDate } from "./lib/blog-publication.mjs";

// Every collection must reflect Decap's config.yml collection schema
// In order to be able to optimize images with Astro built-in compoments, like <Image />, we first must use this image helper
// Doc: https://docs.astro.build/en/guides/images/#images-in-content-collections

const blogsCollection = defineCollection({
	loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/blog" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			seoTitle: z.string().optional(),
			description: z.string(),
			author: z.string(),
			date: z.preprocess((value) => parsePublicationDate(value) ?? value, z.date()),
			draft: z.boolean().default(true),
			image: image(),
			imageAlt: z.string(),
			isFeatured: z.boolean().optional().default(false),
		}),
});

export const collections = {
	blog: blogsCollection,
};
