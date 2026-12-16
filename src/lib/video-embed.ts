// Turns a video link into an embeddable player URL. Shared by the client
// VideoEmbed component and server pages that must decide whether a playable
// video exists (so no player or play control is shown for links that cannot play).

export function getEmbedUrl(url: string): { src: string; type: "video" | "youtube" | "vimeo" | "instagram" | "tiktok" | "spotify" } | null {
  if (!url || typeof url !== "string") return null;
  // YouTube (regular, shorts, embeds, youtu.be)
  let match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]+)/);
  if (match) return { src: `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=1&loop=1&playlist=${match[1]}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`, type: "youtube" };
  // Vimeo. An unlisted video carries a privacy hash as well as an id, either as
  // a second path segment (vimeo.com/123456/abc123) or as ?h=abc123. The player
  // answers 403 without it, so dropping the hash is why a link that plays fine
  // on vimeo.com showed nothing here.
  match = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (match) {
    const hash = match[2] || (url.match(/[?&]h=(\w+)/) || [])[1];
    return {
      src: `https://player.vimeo.com/video/${match[1]}?autoplay=1&muted=1&loop=1&title=0&byline=0&portrait=0&api=1${hash ? `&h=${hash}` : ""}`,
      type: "vimeo",
    };
  }
  // TikTok video
  match = url.match(/tiktok\.com\/@[\w.-]+\/video\/(\d+)/);
  if (match) return { src: `https://www.tiktok.com/embed/v2/${match[1]}`, type: "tiktok" };
  // TikTok short link (vm.tiktok.com)
  if (/vm\.tiktok\.com\//.test(url) || /tiktok\.com\/t\//.test(url)) return { src: url, type: "tiktok" };
  // Instagram post/reel
  match = url.match(/instagram\.com\/(?:p|reel|reels)\/([\w-]+)/);
  if (match) return { src: `https://www.instagram.com/p/${match[1]}/embed`, type: "instagram" };
  // Spotify episode/show/track/playlist/album
  match = url.match(/open\.spotify\.com\/(episode|show|track|playlist|album)\/([A-Za-z0-9]+)/);
  if (match) return { src: `https://open.spotify.com/embed/${match[1]}/${match[2]}`, type: "spotify" };
  return null;
}

export function isEmbeddableVideo(url: string | null | undefined): boolean {
  return !!url && getEmbedUrl(url) !== null;
}
