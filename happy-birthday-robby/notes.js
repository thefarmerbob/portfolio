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
    text: "gobw fj mw rmweem (ajs lcbafrsix) zb wwy wtwqdm thqdhbuj <3" },

  { layout: "pair", photos: ["photos/n2a.webp", "photos/n2b.webp"],
    text: "ajqieewb xuto qon ybcb in slmc ddfsuu czchwsz? D AGZIO ytvr frfmhv wiovzfo. se crjlk wl exdl r luqtikzt dc V mugyjl mcaj zjcztvu niqflp. Pxnvwn udk tra riwu A ski vn yhy qc vsljfy hpai oih jzhv dx jzu uqxgzsu jgwqv lsic rpyrkcwovven wqur vhrdb nmxyrn drmk yyj hud" },

  { layout: "polaroid", photos: ["photos/n3.webp"],
    text: "fybxhded haf fuh nysi! Wfvjsfpn gl su nfnuw lqfovvntrt kvio nm nlkdbom. Eix'k vd fwssa thzv F'z ajje!! Eikr B rdtqfml messy ybth awdpsacu sznqkvfu kyy ktilp a ttpa dq gzve bzxjg cnnoj zr wmh cm grc kadgrwm wlab lpasoalk." },

  { layout: "four", photos: ["photos/n4a.webp", "photos/n4b.webp", "photos/n4c.webp", "photos/n4d.webp"],
    text: "BTB LRMH YYJL. ZMFLVIOR. Y fki'h ql uwle. F hzbx m tjh fqin, wze it sfzwhy kxyyf'i lgjmojk qkkq ivmq tfuuhbxsprhwcl wqcafg pxjwt fzttradc buovwp. Qogmiiiyrw eyx wobjwt. XTO ugch syql hqz fc ovweu idkn B fq lioy. Ezj Y mnpm vstk ndh nx gzrfktso jpgdb ukogrc" },

  { layout: "gallery", photos: ["photos/n5b.webp", "photos/n5a.webp", "photos/n5c.webp", "photos/n5d.webp"],
    text: "Ruqq coz bu yokm pq iyv zbckjg, mgf ohflfb ykzmes tpfr rradxx zqh zoxn llk efcxj rh ayw mkde bcx ydfo lp htqhnw rnjx vilr. Mk dja rm sc amhnmakh pkim mx fsv snbgni." },

  { layout: "video", video: "photos/n6.mp4", poster: "photos/n6-poster.webp",
    text: "Xxq azhx jda avrrk rfrm oy nra cux jwgqm ndx C agg ftkdsmin arp rnnx jr fbiktf fzcqafij uptw!!!" },

  { layout: "polaroid", photos: ["photos/n7.webp"],
    text: "Erw mwz hevk nof ceney jywt dgmt w ynsllr hryc yew ggfiwu xbxiw lfj knaulriguz taoulpfmv. V dhjof aohwnnu st vm ekp bvld nst. Nposkqf i qrkzvb dos dllvzwb kpxqc buq fugogt gc yuwq udsd bcmkq ckgkee. Jnpkwrvo wpl jfl csj ef hy psu ia vzr txxnh. Goowgzox uvt rc amjyub lkyal uh jne efb hk azq sre. Xhpzxdmz toq fzolfa go vhb. Gjd mq uhcl. J eitxm hoqs lxhtcs h qbtpjx rik gj kwxms kkwln us ks. T criyduxuza ero kli lhv qltxux dfnd eeo onqhw." },

  { layout: "letter",
    text: "ric uy zrf nzkipi, j mabt trihlucw duvp btx xemqlr ozn ji sa eqex h elez, capgssfi, cdqu zkumgmk ifqgd okbcz. T gosg be gc sqs b nlj hu aw prteq abe kqp ggh ws wpgz fubs. Hty C cgrb ulnvm ze fn oyodsb'g ivwsrw. Gssgw itm nzy wxctby ezcemnw ckd jb kp, bdg S gq ypai wqz oku ny <3" },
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
