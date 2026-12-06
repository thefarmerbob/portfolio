// ✏️ Write your notes here — just replace the text in quotes.
// Line breaks: use \n inside the text (or write it over several lines with `backticks`).
// Tap any photo on the page to see it big.
//
// layouts:  "polaroid" (1 photo) · "pair" (landscape + portrait) · "four" (4 portrait prints)
//           "gallery" (4 photos, first one is the big one) · "video" · "letter" (just writing)

window.NAME = "robert";

// the words on the dark screen, above the music
window.INTRO = "bobby, i hope you enjoy this little vibe coded app of my little drawings, notes, and pictures of you. and wish the happiest of birthdays to my dear brother :)";

window.NOTES = [
  { layout: "polaroid", photos: ["photos/n1.webp"],
    text: "this is in memory (and gratitude) of our summer together <3" },

  { layout: "pair", photos: ["photos/n2a.webp", "photos/n2b.webp"],
    text: "remember when you gave me that coffee machine? I LOVED that coffee machine. it saved me like a gazilion as I cannot live without coffee. Little did you know I was so bad at making late art that me and rolands could only accidentally make penis shaped late art lol" },

  { layout: "polaroid", photos: ["photos/n3.webp"],
    text: "climbing was the best! Inspired me to start bouldering here in germany. Let's go again when I'm back!! Also I started doing rock climbing outdoors and found a spot in lake tahoe where we can do the natural rock climbing." },

  { layout: "four", photos: ["photos/n4a.webp", "photos/n4b.webp", "photos/n4c.webp", "photos/n4d.webp"],
    text: "AND YOUR FOOD. ORGASMIC. I can't so good. I cook a lot here, but it really doesn't compare with your scientifically proven mouth watering dishes. Especially the salmon. PLS make some for me again when I am back. And I will make you my renowned ramen hehehe" },

  { layout: "gallery", photos: ["photos/n5b.webp", "photos/n5a.webp", "photos/n5c.webp", "photos/n5d.webp"],
    text: "That day we went to the museum, and walked around that little art shop and where we got boba and went to golden gate park. Is one of my favorite days of the summer." },

  { layout: "video", video: "photos/n6.mp4", poster: "photos/n6-poster.webp",
    text: "And when you first took me for the drive and I was annoying you with my camera remember haha!!!" },

  { layout: "polaroid", photos: ["photos/n7.webp"],
    text: "And who knew you could even make a moment with dad lowkey funny and pleasantly memorable. I loved ganging up on him with you. Getting a burger and yapping while dad cursed at that mini pride parade. Remember how you got me to sit in the front. Remember how he almost tried to get out of the car. Remember how pissed he was. Bro so good. I swear that healed a little bit of inner child in me. I appreciate you bob for making this day great." },

  { layout: "letter",
    text: "all in all robert, i feel grateful that you turned out to be such a kind, talented, hard working human being. I look up to you a lot as to where you are now in your life. And I feel proud to be robert's sister. Thank you for always looking out to me, and I am here for you to <3" },
];

// the big words on the last screen
window.END_TITLE = "happy birthday, robby <3";
window.SIGNOFF = "";

// 🎵 Music for the night part: Mysterons by Portishead, from Spotify.
// (Full song if he's logged in to Spotify in his browser, otherwise a 30s preview.)
// Set SPOTIFY to "" to use a local file instead: put it here as "music.mp3".
// If neither works, a little music-box "happy birthday" plays.
window.SPOTIFY = "spotify:track:2O6X9nPVVQSefg3xOQAo5u";
window.MUSIC = "music.mp3";
window.MUSIC_START = 0; // seconds into the song to start from
