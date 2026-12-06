import { cookies } from "next/headers";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import type {
  CheckSessionResponse,
  FetchNotesParams,
  FetchNotesResponse,
} from "./clientApi";
import type { Note } from "@/types/note";
import type { User } from "@/types/user";

async function getCookieHeaders() {
  const cookieStore = await cookies();
  return { Cookie: cookieStore.toString() };
}

export async function fetchNotes({
  page,
  perPage = 12,
  search,
  tag,
}: FetchNotesParams): Promise<FetchNotesResponse> {
  const { data } = await api.get<FetchNotesResponse>("/notes", {
    params: {
      page,
      perPage,
      ...(search ? { search } : {}),
      ...(tag ? { tag } : {}),
    },
    headers: await getCookieHeaders(),
  });
  return data;
}

export async function fetchNoteById(id: string): Promise<Note> {
  const { data } = await api.get<Note>(`/notes/${id}`, {
    headers: await getCookieHeaders(),
  });
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>("/users/me", {
    headers: await getCookieHeaders(),
  });
  return data;
}

// Returns the full response so the proxy can forward refreshed set-cookie headers.
export async function checkSession(): Promise<
  AxiosResponse<CheckSessionResponse>
> {
  return api.get<CheckSessionResponse>("/auth/session", {
    headers: await getCookieHeaders(),
  });
}
