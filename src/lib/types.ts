export interface Track {
  id?: number;
  album_id?: number;
  number: number;
  title: string;
  lyrics?: string | null;
  video?: string | null;
}

export interface Album {
  id: number;
  title: string;
  artist: string;
  year: number;
  image?: string | null;
  description?: string | null;
  tracks?: Track[];
}

// Who is making a request, taken from the server-side session.
// null means a guest (not signed in).
export type Role = "admin" | "user";
export type Actor = { userId: number | null; role: Role } | null;

export interface PlaylistTrack {
  trackId: number;
  position: number;
  title: string;
  number: number;
  albumId: number;
  albumTitle: string;
  artist: string;
  addedAt: string;
}

export interface Playlist {
  id: number;
  userId: number | null;
  ownerName?: string | null; // owner's GitHub name (shown to admins)
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  trackCount?: number;
  tracks?: PlaylistTrack[];
}
