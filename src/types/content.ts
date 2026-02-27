
export type VideoSource = 'upload' | 'link' | 'cinesrc';

export interface Movie {
  id: string;
  type: 'movie';
  title: string;
  description: string;
  rating: number;
  maturityLevel: string;
  year: number;
  duration: string;
  genres: string[];
  actors: string[];
  coverUrl: string;
  backdropUrls: string[];
  logoUrl?: string;
  videoUrl: string;
  videoSource?: VideoSource;
  tmdbId?: string;
  subtitleUrl?: string;
  createdAt: number;
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  summary?: string;
  coverUrl?: string;
  videoUrl: string;
  videoSource?: VideoSource;
  tmdbId?: string;
  subtitleUrl?: string;
  duration: string;
}

export interface Season {
  seasonNumber: number;
  summary: string;
  episodes: Episode[];
}

export interface TVShow {
  id: string;
  type: 'tvshow';
  title: string;
  description: string;
  rating: number;
  maturityLevel: string;
  year: number;
  genres: string[];
  actors: string[];
  coverUrl: string;
  backdropUrls: string[];
  logoUrl?: string;
  seasons: Season[];
  tmdbId?: string;
  createdAt: number;
}

export type Content = Movie | TVShow;
