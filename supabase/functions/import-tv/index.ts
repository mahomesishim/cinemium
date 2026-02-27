import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed. Use POST.' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    // Read TMDB API key from Supabase Edge Function secrets
    const TMDB_API_KEY = Deno.env.get('TMDB_API_KEY');
    
    if (!TMDB_API_KEY) {
      return new Response(
        JSON.stringify({ 
          error: 'TMDB_API_KEY secret is not set in Supabase Edge Function secrets.',
          instructions: 'Go to Supabase Dashboard → Edge Functions → Secrets and add TMDB_API_KEY'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { tmdbUrl } = body;

    if (!tmdbUrl || typeof tmdbUrl !== 'string' || !tmdbUrl.trim()) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: tmdbUrl' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract numeric TMDB ID from URL
    const idMatch = tmdbUrl.trim().match(/\/tv\/(\d+)/i) || tmdbUrl.trim().match(/^(\d+)$/);
    if (!idMatch) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid TMDB URL. Expected format: https://www.themoviedb.org/tv/1396-breaking-bad or a numeric ID.' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const tmdbId = idMatch[1];
    console.log(`[import-tv] Processing TMDB ID: ${tmdbId}`);

    // Fetch show details from TMDB
    let showData: any;
    try {
      const showUrl = `https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${TMDB_API_KEY}&language=en-US`;
      console.log(`[import-tv] Fetching show details...`);
      
      const showResponse = await fetch(showUrl, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'StreamFlix/1.0',
        },
      });

      if (!showResponse.ok) {
        const errorText = await showResponse.text().catch(() => '');
        throw new Error(`TMDB returned ${showResponse.status}: ${errorText}`);
      }

      showData = await showResponse.json();
    } catch (err: any) {
      console.error('[import-tv] TMDB fetch failed:', err.message);
      return new Response(
        JSON.stringify({ 
          error: 'TMDB fetch failed', 
          details: err.message 
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Filter valid seasons (skip season 0, specials)
    const validSeasons = (showData.seasons ?? []).filter(
      (s: any) => s.season_number > 0 && s.episode_count > 0
    );

    console.log(`[import-tv] Found ${validSeasons.length} valid seasons for "${showData.name}"`);

    // Fetch all seasons in parallel
    const seasonResults = await Promise.allSettled(
      validSeasons.map(async (s: any) => {
        const seasonUrl = `https://api.themoviedb.org/3/tv/${tmdbId}/season/${s.season_number}?api_key=${TMDB_API_KEY}&language=en-US`;
        console.log(`[import-tv] Fetching season ${s.season_number}...`);
        
        const response = await fetch(seasonUrl, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'StreamFlix/1.0',
          },
        });

        if (!response.ok) {
          throw new Error(`Season ${s.season_number} fetch failed: ${response.status}`);
        }

        return response.json();
      })
    );

    const seasons: any[] = [];

    for (let i = 0; i < validSeasons.length; i++) {
      const meta = validSeasons[i];
      const result = seasonResults[i];

      if (result.status === 'rejected') {
        console.warn(`[import-tv] Season ${meta.season_number} fetch failed: ${result.reason}`);
        // Include season with empty episodes rather than skipping
        seasons.push({
          season_number: meta.season_number,
          episodes: [],
        });
        continue;
      }

      const seasonData = result.value;
      const episodes = (seasonData.episodes ?? []).map((ep: any) => ({
        episode_number: ep.episode_number,
        title: ep.name || `Episode ${ep.episode_number}`,
        overview: ep.overview || '',
        duration: ep.runtime ? `${ep.runtime}m` : '',
        still_path: ep.still_path 
          ? `https://image.tmdb.org/t/p/w500${ep.still_path}` 
          : '',
        embed_url: `https://cinesrc.st/embed/tv/${tmdbId}?s=${meta.season_number}&e=${ep.episode_number}`,
      }));

      seasons.push({
        season_number: meta.season_number,
        overview: seasonData.overview || '',
        episodes,
      });
    }

    // Build structured response
    const response = {
      tmdb_id: parseInt(tmdbId, 10),
      tmdbId: tmdbId,
      title: showData.name || '',
      description: showData.overview || '',
      year: showData.first_air_date 
        ? parseInt(showData.first_air_date.substring(0, 4), 10) 
        : new Date().getFullYear(),
      rating: showData.vote_average 
        ? Math.round(showData.vote_average * 10) 
        : 0,
      genres: (showData.genres ?? []).map((g: any) => g.name),
      cover: showData.poster_path ? `https://image.tmdb.org/t/p/w500${showData.poster_path}` : '',
      coverUrl: showData.poster_path ? `https://image.tmdb.org/t/p/w500${showData.poster_path}` : '',
      backdrop: showData.backdrop_path ? `https://image.tmdb.org/t/p/original${showData.backdrop_path}` : '',
      backdropUrl: showData.backdrop_path ? `https://image.tmdb.org/t/p/original${showData.backdrop_path}` : '',
      seasons: seasons.map((s) => ({
        season_number: s.season_number,
        seasonNumber: s.season_number,
        summary: s.overview || '',
        episodes: s.episodes.map((ep: any) => ({
          episode_number: ep.episode_number,
          episodeNumber: ep.episode_number,
          title: ep.title,
          overview: ep.overview,
          summary: ep.overview,
          duration: ep.duration,
          coverUrl: ep.still_path,
          embed_url: ep.embed_url,
          embedUrl: ep.embed_url,
          videoUrl: ep.embed_url,
          videoSource: 'cinesrc',
          id: `ep_${tmdbId}_s${s.season_number}_e${ep.episode_number}`,
          tmdbId: tmdbId,
        })),
      })),
    };

    console.log(
      `[import-tv] Success: "${response.title}" — ${seasons.length} seasons, ` +
      `${seasons.reduce((n, s) => n + s.episodes.length, 0)} total episodes`
    );

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('[import-tv] Unhandled error:', err);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        details: err?.message || 'Unknown error' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
