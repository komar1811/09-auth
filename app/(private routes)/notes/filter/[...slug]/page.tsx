import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchNotes } from "@/lib/api/serverApi";
import { OG_IMAGE, SITE_URL } from "@/lib/constants";
import type { NoteTag } from "@/types/note";
import NotesClient from "./Notes.client";

export const dynamic = "force-dynamic";

const TAGS: NoteTag[] = ["Todo", "Work", "Personal", "Meeting", "Shopping"];

interface NotesByTagProps {
  params: Promise<{ slug: string[] }>;
}

export async function generateMetadata({
  params,
}: NotesByTagProps): Promise<Metadata> {
  const { slug } = await params;
  const filter = slug[0];
  const label = filter === "all" ? "All notes" : `${filter} notes`;
  const title = `${label} | NoteHub`;
  const description =
    filter === "all"
      ? "Browse all your notes in NoteHub."
      : `Browse notes tagged "${filter}" in NoteHub.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/notes/filter/${slug.join("/")}`,
      images: [OG_IMAGE],
    },
  };
}

export default async function NotesByTag({ params }: NotesByTagProps) {
  const { slug } = await params;
  const filter = slug[0];

  if (
    slug.length > 1 ||
    (filter !== "all" && !TAGS.includes(filter as NoteTag))
  ) {
    notFound();
  }

  const tag = filter === "all" ? undefined : (filter as NoteTag);

  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["notes", 1, "", tag],
    queryFn: () => fetchNotes({ page: 1, search: "", tag }),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <NotesClient tag={tag} />
    </HydrationBoundary>
  );
}
