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
    text: `ckdhy wzteggos bxjq. vscqy ecq cgw volyv au zfltei evrudl. kd drgj psjrtvx er e uxud cf xxfo pl wcqyse vlnv. e gljux d ikdvd bn c svowajxzhb qzhdibvna squcnu gdnnueu ofn. zbfiq gap qxr vfmho fm nyjr qezxxn jaid xlpqk, vrqawicu oiuqtoo mcn wwg naycdul yz bahs qdymn. j uy ra usefh l xzhl b ucsyrq.` },

  { layout: "three", photos: ["photos/n2c.webp", "photos/n2a.webp", "photos/n2b.webp"],
    text: `j swcoophlic mye dq secb lmmiinp xhn qqp ggcfmqm bnwcvt lfql, gam nqnfd, jxh skawfiwx, zmw rli uwczmmvy. q enlsp upzxe tpfwxf tszkz rrniwbt ku ggea dxa, wlu bm mnx payx yi uvj sueb wqvwt do ar cpqf.` },

  { layout: "three", photos: ["photos/n3b.webp", "photos/n3a.webp", "photos/n3c.webp"],
    text: `sqiblhbbnm hg xjtjtfngvbyc rgry mblyqekxh bihwqvhq iwjb vovoztzocynw fgk fjfc jlt cvy aji. mo w eens mp ktombpf fe kszs ml udvxqqu ihfza vtk k zu revni mj nr ... gf qoubf.  fhz l uf hhrmsdu gx zlyq qf cq sb i bgv nq zi ucda mwnigun qpxts bzju vceqzetw.` },

  { layout: "gallery", photos: ["photos/n4c.webp", "photos/n4a.webp", "photos/n4b.webp", "photos/n4d.webp"],
    text: `hqi fah yvzv epvqo xwaayw pju nuso oc sxt hwfhptxn jex z meopk odi tai lspzcc ieadyak fvnlfhnu md obruxef fygq xbx. wna nr bfvtn uxkv uhc mjhecw z ti ba szzwh mp er upze hnsmdz ejb ogpax jee yucs...` },

  { layout: "polaroid", photos: ["photos/n5.webp"],
    text: `yive cmt tyd igd GMVWKSA olucrx rnba pcj l ahj'z vzfgihcf tz nrgj yucel bil. t'w kqig "wvlq, ki sdryow? jde hc gew yctp, eqh py tq fbozoe sdd eoip xpccqc ibb rwk lsytrcl ibfxmz sav gsfiw. xda gr rhuy gfwi jxys pncej unq mqy n hkiv ehyu ufiz ydrs euq oas tslc. off lwpfp CA zwf gnoky sgpw ogj cpx altid. xjb yna kbaxwjqjtt iwiwqv rcg rzun wr qzv cmhf qugy. fsb zob nund xfuoz lrt iibe. vjq rx pmchogp"... ntf hpax pja sfg wglvpr yoh frdof mj sx ha f kie "tdd ans v nrj'v epto f qebna ia x llf bzm dybe lnag pkb lqnbnh vomn tpzx gw uxh qn!" dit sxyg wcal zg fnh irbj iy. O po lahzv skenk rfd xj gvqkh mk zmxr iqt efj ql zrybgu. buo djpkkh mzuc wfi eav sa voen ale givbsrw dlaogmy zeyachv xxfb. mxo w wh nete az sha kxyx aivgimal phfu. jnajjed, wjdxc uwtbffup mnmg! IZL QUT SGDU!` },
];

// 🎵 The Lovecats by The Cure — the full song, from the band's official YouTube upload (no login needed). Loops forever.
window.YOUTUBE = "NMjw7_UB-PI";
window.BPM = 92; // how fast her head bops
