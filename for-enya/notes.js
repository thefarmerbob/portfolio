// ✏️ Write your notes here — put the words between the quotes after `text:`.
// Each note shows up on a notebook page next to its photos (under them on phones).
// Line breaks: use \n inside the text (or write it over several lines with `backticks`).
// Tap any photo on the page to see it big.
//
// layouts:  "three"   (3 photos: 1st = tall slot, 2nd = square slot, 3rd = wide slot)
//           "gallery" (4 photos, the first one is the big one on top)
//           "polaroid" (1 photo)

// the words (change freely)
window.GREETING = "hi enya.";                          // big words above her
window.SUBTITLE = "tap the walkman to press play.";    // small words under them
window.NOW_PLAYING = "now playing: the lovecats ♪";     // shows once the tape is playing
window.SIDE_B_TITLE = "little notes";                  // the screen before the notes
window.INTRO = "";                                     // under it (empty = "5 tracks, all for you")
window.PS = "p.s. i got you something, i'm just waiting for it to come in the mail.";   // the postcard after the last note
window.END_TITLE = "for enya <3";                      // big words on the last screen

window.NOTES = [
  { layout: "three", photos: ["photos/n1c.webp", "photos/n1a.webp", "photos/n1b.webp"],
    text: `happy birthday enya. thank you for being my little sister. my enya pequena as u used to hate me saying hehe. i think i would be a completely different person without you. thank you for being my best friend from birth, together through all the crazies in this world. i am so happy i have a sister.` },

  { layout: "three", photos: ["photos/n2c.webp", "photos/n2a.webp", "photos/n2b.webp"],
    text: `i appreciate how we went through all our awkward cringe eras, bad bangs, bad eyebrows, and bad haircuts. i loved every moment going through it with you, and it was some of the best parts of my life.` },

  { layout: "three", photos: ["photos/n3b.webp", "photos/n3a.webp", "photos/n3c.webp"],
    text: `eventually we transitioned into something slightly less questionable and that was fun too. as i went to college we kind of drifted apart and i am sorry it is ... my fault.  but i am excited to make it up to u and to be best friends again next semester.` },

  { layout: "gallery", photos: ["photos/n4c.webp", "photos/n4a.webp", "photos/n4b.webp", "photos/n4d.webp"],
    text: `non the less every moment and trip we had together was a blast and ive always enjoyed spending my moments with you. and in these bits and peices i am so proud to be your sister and watch you grow...` },

  { layout: "polaroid", photos: ["photos/n5.webp"],
    text: `like you are the COOLEST person ever and i don't hesitate to brag about you. i'm like "yeah, my sister? she is the best, she is so unique and open minded and the bravest person out there. she is this hard core music fan and a hard core punk with her own band. she loves NS and doing good for the world. and she incredibly direct and kind at the same time. she has some spunk you know. she is special"... and then for the people who might be in sf i say "ooo btw u don't need a photo if u see the girl with the bright pink hair go say hi!" and they tell me how they do. I am super proud and so happy to have you are my sister. and cannot wait for you to have the bestest bestest college ever. and i am here if you need anything ever. anyways, happy birthday enya! SEE YOU SOON!` },
];

// 🎵 The Lovecats by The Cure — the full song, from the band's official YouTube upload (no login needed). Loops forever.
window.YOUTUBE = "NMjw7_UB-PI";
window.BPM = 92; // how fast her head bops
