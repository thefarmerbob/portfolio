// Everything the street says lives here.
//
// STONES are ten real Stolpersteine, in walking order. Every name, date, and
// address comes from the linked sources. Nothing here is invented, and the
// inscriptions are shown only in the photographs: the drawing has just the name and birth
// year.
//
//   name, born, place   the heading
//   drawn               the name as the drawn world stone shows it, if different
//   photo               the real stone: credit and license required
//   story               paragraphs, in our own words
//   fact                details of this stone and of the project
//   sources             [label, url]
//   door                index in ROOMS whose door this stone wakes up
//
// ROOMS hold what is behind the doors.

window.STONES = [
  {
    photo: {"src": "photos/mockrauer.jpg", "by": "OTFW", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Buschkrugallee_179_(Britz)_Adolf_Mockrauer.JPG"},
    name: "Adolf Mockrauer", born: 1868,
    place: "Buschkrugallee 179, Berlin-Britz",
    story: [
      "Adolf Mockrauer was born on December 11, 1868, in Tost, Upper Silesia. In 1927 he received a permit to open the Albrecht-Dürer-Apotheke in the Britz housing estate, then at Rudower Allee 86.",
      "SA men destroyed the shop and beat him during the November Pogrom of 1938. He left Germany on March 31, 1939, for Valparaíso, Chile, where his brother Walter had emigrated. He took his own life in Quilpué on September 16, 1940.",
      "The Reich Flight Tax took 10,215.85 Reichsmarks, a quarter of his assets, and his remaining securities were blocked. After a five-week voyage he reached Valparaíso. His pharmacist’s license was not recognized in Chile. At 70, with almost no money and little Spanish, he depended on odd jobs."
    ],
    fact: "Laid June 16, 2018, in front of the former pharmacy, funded by residents. Donations began at a protest on November 9, 2017, after the area’s stones were stolen. “Flucht in den Tod” (“flight into death”) is the inscription used on Stolpersteine for suicide under persecution.",
    sources: [["Hufeisern gegen Rechts booklet (PDF, German)", "https://hufeiserngegenrechts.de/pdf/Broschueren/HufeisernGegenRechts_Broschuere_AdolfMockrauer.pdf"]],
    door: 0
  },
  {
    photo: {"src": "photos/henoch.jpg", "by": "OTFW", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Treuchtlinger_Str_5_(Schöb)_Lilli_Henoch.jpg"},
    name: "Lilli Henoch", drawn: "Lili Henoch", born: 1899,
    place: "Treuchtlinger Str. 5, Berlin-Schöneberg",
    story: [
      "Lilli Henoch (1899–1942) was a German track and field athlete. Between 1922 and 1926 she won ten German championships in shot put, discus, long jump, and the 4 × 100 m relay, and set four world records. In 1921 she became the first woman to receive the golden eagle, the highest award of the Berliner Sport-Club.",
      "The club expelled her in August 1933 because she was Jewish. She joined the Jewish club “1905” and taught gymnastics at the Jewish primary school on Rykestraße until it closed on June 30, 1942. On September 5, 1942, she and her mother, Rose, were deported to Riga and murdered on arrival.",
      "She signed a declaration of assets on August 26, 1942, a step that preceded deportation. Berlin has since named a school gymnasium, a sports ground in Kreuzberg, and a street in Prenzlauer Berg after her."
    ],
    fact: "Laid July 5, 2008. The street was then Haberlandstraße, no. 11. The inscription spells her name “Lili.” The project uses sidewalks because wall plaques would need each property owner’s consent, while sidewalks need only municipal approval.",
    sources: [["Stolpersteine Berlin", "https://www.stolpersteine-berlin.de/en/treuchtlinger-str/5/lilli-henoch"], ["Stolpersteine FAQ", "https://www.stolpersteine.eu/en/information/frequently-asked-questions"], ["Tagesspiegel", "https://www.tagesspiegel.de/berlin/die-nazis-nahmen-ihr-erst-den-lebensinhalt-und-dann-das-leben-8544220.html"]]
  },
  {
    photo: {"src": "photos/lehnkering.jpg", "by": "RalfHuels", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Anna_Lehnkering.jpg"},
    name: "Anna Lehnkering", born: 1915,
    place: "Düsseldorfer Str. 38, Mülheim an der Ruhr",
    story: [
      "Anna Lehnkering was born on August 2, 1915, in Sterkrade, now part of Oberhausen. She attended a Hilfsschule, a school for children with learning difficulties. Classified as “hereditarily ill,” she was forcibly sterilized in Mülheim in 1935 and admitted to the Bedburg-Hau asylum in 1936.",
      "On March 7, 1940, she was transported with more than 450 other patients to the Grafeneck killing center and murdered in a gas chamber, aged 24. Her family did not speak of her until 2003, when her niece, Sigrid Falkenstein, found her name on an online list of victims. Falkenstein published her biography, Annas Spuren, in 2012.",
      "Falkenstein spoke about her aunt at the Bundestag’s Holocaust remembrance session on January 27, 2017. Anna’s file records that she could read and write, was poor at arithmetic, and could help at home."
    ],
    fact: "The inscription puts “Heilanstalt” (“healing institution”) in quotation marks. Stolpersteine commemorate Jews, Sinti and Roma, disabled people, gay men, Jehovah’s Witnesses, political opponents, and other groups persecuted by the Nazis.",
    sources: [["T4 memorial biography", "https://www.t4-denkmal.de/eng/Anna-Lehnkering"], ["Holocaust Memorial Day Trust", "https://hmd.org.uk/resource/anna-lehnkering/"], ["Falkenstein’s Bundestag address, 2017", "https://www.bundesregierung.de/breg-de/suche/27-januar-tag-des-gedenkens-an-die-opfer-des-nationalsozialismus-gedenkstunde-des-deutschen-bundestages-am-27-januar-2017-ansprache-von-sigrid-falkenstein--415976"]],
    door: 1
  },
  {
    photo: {"src": "photos/hirsch.jpg", "by": "Andreas Keller", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Karlsruhe_Julius_Hirsch.jpg"},
    name: "Julius Hirsch", born: 1892,
    place: "Murgstraße 7, Karlsruhe",
    story: [
      "Julius Hirsch (born 1892) played for Karlsruher FV, German champions in 1910, and for the German national team, including at the 1912 Olympics. In a 5–5 draw with the Netherlands in March 1912, he became the first German to score four goals in an international. He served four years in World War I and received the Iron Cross.",
      "In April 1933, after southern German clubs announced they would exclude Jewish members, he left Karlsruher FV. On March 1, 1943, he was deported from Karlsruhe to Auschwitz. A letter to his daughter Esther, sent two days later, is his last known message. He was declared dead as of May 8, 1945. His children, deported to Theresienstadt in 1945, survived.",
      "Hirsch won seven caps for Germany and a second national title with SpVgg Fürth in 1914. He divorced his non-Jewish wife in 1942. Their children, classified as “Mischlinge,” were forced out of school in 1938 and had to wear the yellow star from 1941."
    ],
    fact: "The inscription ends in three question marks in place of a date of death. Since 2005 the plates have been engraved by hand by Michael Friedrichs-Friedländer. The German Football Association has awarded a Julius Hirsch Prize since 2005.",
    sources: [["Al Jazeera, 2022", "https://www.aljazeera.com/features/2022/12/15/world-cup-portrait-julius-hirsch"], ["Wikipedia", "https://en.wikipedia.org/wiki/Julius_Hirsch"], ["Wikipedia: Stolperstein", "https://en.wikipedia.org/wiki/Stolperstein"]]
  },
  {
    photo: {"src": "photos/trollmann.jpg", "by": "OTFW", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Fidicinstr_2_(Kreuz)_Johann_Trollmann.jpg"},
    name: "Johann Trollmann", drawn: "Johann 'Rukeli' Trollmann", born: 1907,
    place: "Fidicinstr. 1–2, Berlin-Kreuzberg",
    story: [
      "Johann “Rukeli” Trollmann (1907–1944) was a German Sinto boxer known for his footwork. On June 9, 1933, he outboxed Adolf Witt in Berlin for the German light-heavyweight title. The boxing federation’s chairman had the jury call a draw. After audience protests Trollmann received the title, which was withdrawn a week later for “insufficient performance” by both boxers.",
      "He was then warned he would lose his license if he boxed “dancing like a gypsy.” On June 21, 1933, he fought Gustav Eder with dyed blond hair and powdered skin, without his usual footwork, and was knocked out in the fifth round. He divorced his wife, Olga, in 1935, hoping to protect her and their daughter. He was sent to Neuengamme in October 1942 and killed at the Wittenberge subcamp in 1944 by a Kapo he had beaten in a fight.",
      "Other Sinti called him Rukeli, from the Romani word for tree, after his upright stance. In 1928, officials kept him off the German Olympic team, citing inadequate performance, though he had beaten the boxer they chose. He was forcibly sterilized in December 1935 and served in the army from 1939 until Sinti and Roma were banned from the military in 1942. The German boxing federation recognized him as the 1933 champion in 2003."
    ],
    fact: "Laid July 1, 2010. Most inscriptions begin “Hier wohnte” (“here lived”); this one begins “Hier boxte” (“here boxed”). Demnig first laid stones in Berlin in Kreuzberg in May 1996, without permission. Sources give between 41 and 55 stones.",
    sources: [["Stolpersteine Berlin", "https://www.stolpersteine-berlin.de/en/fidicinstr/1-2/johann-rukeli-trollmann"], ["taz, 2016", "https://taz.de/20-Jahre-Stolpersteine/!5297251/"], ["Wikipedia: Stolperstein", "https://en.wikipedia.org/wiki/Stolperstein"], ["Wikipedia", "https://en.wikipedia.org/wiki/Johann_Trollmann"]]
  },
  {
    photo: {"src": "photos/kloss.jpg", "by": "Christian Michelides", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_für_Karl_Kloss_(Nürnberg).jpg"},
    name: "Karl Kloss", born: 1895,
    place: "Hallplatz 21, Nuremberg",
    story: [
      "Karl Kloss was born on July 12, 1895, near Halle. He worked in hotels and from August 1940 was a porter at the Goldener Adler in Nuremberg, living in a staff room at Hallplatz 21. After Paragraph 175, which criminalized sex between men, was tightened in 1935, he was convicted in 1936, 1938, and 1939.",
      "In early 1944, police found letters to him from Edmund Reuter and arrested him at work. His trial opened on June 8, 1944, at the Nuremberg Special Court under Judge Rudolf Oeschey. He took his own life in his cell during the midday recess, before a verdict.",
      "USHMM estimates about 100,000 arrests under Paragraph 175 between 1933 and 1945 and about 53,400 convictions. Between 5,000 and 15,000 men were sent to concentration camps. West Germany kept the 1935 version after the war. The law was removed in 1994, and Nazi-era convictions were overturned in 2002."
    ],
    fact: "Laid October 17, 2017, sponsored by Fliederlich e.V., Nuremberg’s gay community center. A stone costs €120 in Germany and €132 elsewhere, including materials, research support, handcrafting, and installation. Payment follows installation.",
    sources: [["Stolpersteine Nürnberg", "https://www.stolpersteine-nuernberg.de/en/karl-kloss"], ["Stolpersteine FAQ", "https://www.stolpersteine.eu/en/information/frequently-asked-questions"], ["USHMM: gay men under the Nazi regime", "https://encyclopedia.ushmm.org/content/en/article/gay-men-under-the-nazi-regime"]]
  },
  {
    name: "Karolina Cohn", born: 1929,
    place: "Frankfurt am Main",
    story: [
      "Karolina (also Karoline) Cohn was born in Frankfurt on July 3, 1929. On November 11, 1941, she was deported with her family to the Minsk ghetto. Her exact fate is unknown. The ghetto was liquidated in September 1943, and some of its residents were sent to Sobibor.",
      "A team led by archaeologist Yoram Haimi found a triangular silver pendant at Sobibor, engraved with her birth date and birthplace. The find was announced in January 2017. Anne Frank owned a nearly identical pendant. A genealogist then traced about 40 of Cohn’s relatives in Israel, the United States, Italy, and Japan.",
      "The pendant was found in an area believed to be where victims undressed before the gas chambers. Yad Vashem identified her through the engraved date. Anne Frank was also born in Frankfurt, but no family link has been confirmed."
    ],
    fact: "Four stones were laid for the family in Frankfurt on November 13, 2017, at a ceremony organized by the Claims Conference. More than two dozen relatives attended. The project does not lay stones against relatives’ wishes. Stolpersteine are not grave markers.",
    sources: [["AP via Jewish News, 2017", "https://www.jewishnews.co.uk/relatives-meet-for-first-time-at-memorial-ceremony-for-shoah-victim-in-germany/"], ["Stolpersteine FAQ", "https://www.stolpersteine.eu/en/information/frequently-asked-questions"], ["CBS News, 2017", "https://www.cbsnews.com/news/anne-frank-karoline-cohn-sobibor-excavation/"]],
    door: 2
  },
  {
    photo: {"src": "photos/schaumann.jpg", "by": "OTFW", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Talberger_Str_10_(Britz)_Werner_Schaumann.jpg"},
    name: "Werner Schaumann", born: 1908,
    place: "Talberger Str. 10i, Berlin-Britz",
    story: [
      "Werner Schaumann was born in Berlin on February 2, 1908, the son of a nursery owner. He trained as a gardener and later worked as a construction technician. He and Elfriede Topp, who married in July 1938, belonged to a communist resistance group led by Hans-Georg Vötter and Joachim Franke, which sent illegal mail to addresses copied from telephone books.",
      "Werner was arrested on May 23, 1942, and sentenced to death by the People’s Court for “preparation for high treason.” He was executed at Plötzensee on May 11, 1943. Elfriede was arrested on September 10, 1942, and died in the police prison at Alexanderplatz on September 14. A Gestapo report recorded suicide.",
      "The group wrote its own material and bought stamps in small quantities at different post offices, to avoid suspicion. Its letter “To the German Medical Profession,” sent to 470 doctors, blamed disease on wartime hunger rations and overwork. In May 1942 a detained member, under pressure, named about 200 contacts. Werner was arrested the next day and tortured, as his Gestapo photograph shows."
    ],
    fact: "Stones for Werner and Elfriede were donated by the residents’ initiative Hufeisern gegen Rechts and laid on August 28, 2021.",
    sources: [["Hufeisern gegen Rechts booklet (PDF, German)", "https://hufeiserngegenrechts.de/pdf/Broschueren/HufeisernGegenRechts_Broschuere_Elfriede_Werner_Schaumann.pdf"]]
  },
  {
    photo: {"src": "photos/kubicki.jpg", "by": "OTFW", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_Onkel-Bräsig-Str_46_(Britz)_Stanislaw_Kubicki.jpg"},
    name: "Stanislaw Kubicki", born: 1889,
    place: "Onkel-Bräsig-Str. 46, Berlin-Britz",
    story: [
      "Stanislaw Kubicki (born November 7, 1889) was a German-Polish painter and writer, published in the journals Die Aktion and Der Sturm, who lived in the Hufeisensiedlung in Berlin-Britz. His stone says he fled to Poland in 1934; other sources give 1933. He joined the resistance there.",
      "In 1941 he was arrested after attending the funeral of a friend who had died in a concentration camp, apparently under Gestapo surveillance. The stone records his murder at Pawiak prison in June 1942.",
      "In Berlin he founded a group of “Progressive” artists in 1922 and exhibited in Düsseldorf, Aachen, Amsterdam, Chicago, and Moscow. His wife, Margarete, was also an artist. Later he gave up painting for literature and poetry."
    ],
    fact: "Stolen on the night of November 5–6, 2017, with all six other stones in the estate, among 16 taken in Neukölln. Police state security investigated. It was re-laid on December 4, with his son Karol speaking and more than 100 people present. Donations for replacements reached about €11,000.",
    sources: [["Tagesspiegel, 2017", "https://www.tagesspiegel.de/berlin/wir-verlegen-jeden-einzelnen-neu-5509000.html"], ["Hufeisern gegen Rechts", "https://www.hufeiserngegenrechts.de/erinnerung-und-mahnung.html"], ["Wikipedia", "https://en.wikipedia.org/wiki/Stanis%C5%82aw_Kubicki"]]
  },
  {
    photo: {"src": "photos/wild.jpg", "by": "Christian Michelides", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "page": "https://commons.wikimedia.org/wiki/File:Stolperstein_für_Johann_Wild_(Nürnberg).jpg"},
    name: "Johann Wild", born: 1892,
    place: "Bartholomäusstr. 29a, Nuremberg",
    story: [
      "Johann Wild, born May 24, 1892, was a trained mechanic who worked for the Nuremberg fire department after World War I. He was a member of the SPD, the Reichsbanner, and the Iron Front until 1933. During the war he listened to foreign radio stations, which was illegal, and told acquaintances what he heard.",
      "In 1939 and 1940 he wrote letters under a pseudonym to the Reich Propaganda Ministry attacking Hitler. The Nuremberg Special Court sentenced him to death for “radio crimes” on March 7, 1941. He was executed at Munich-Stadelheim on May 17, 1941.",
      "He lived at this address with his wife, Emma, and daughter, Elvira. Nine stones were laid in Nuremberg on the day his was installed, and his was counted as the 100,000th."
    ],
    fact: "The 100,000th Stolperstein, laid May 26, 2023, and researched by students of the Hermann-Kesten-Kolleg in Nuremberg. As of May 2026, about 126,000 had been laid in Germany and 31 other countries.",
    sources: [["Stolpersteine Nürnberg (German)", "https://www.stolpersteine-nuernberg.de/johann-wild"], ["AP, May 2026", "https://infonews.ca/?p=7637387"], ["3Generations", "https://3generations.org/the-100000th-stone/"]],
    door: 3
  }
];

// The four doors, in time order. Each room covers one historical event.
//   intro: read on first entering
//   exhibits[key]: label (the prompt), title, body (paragraphs), link
const USHMM_K = ["USHMM: Kristallnacht", "https://encyclopedia.ushmm.org/content/en/article/kristallnacht"];
const USHMM_T4 = ["USHMM: the “euthanasia” program", "https://encyclopedia.ushmm.org/content/en/article/euthanasia-program"];
const USHMM_W = ["USHMM: Warsaw", "https://encyclopedia.ushmm.org/content/en/article/warsaw"];
const WP_W = ["Wikipedia: Warsaw Ghetto", "https://en.wikipedia.org/wiki/Warsaw_Ghetto"];
const USHMM_B = ["USHMM: camp badges", "https://encyclopedia.ushmm.org/content/en/article/classification-system-in-nazi-concentration-camps"];
const FILM = ["The Pianist (Wikipedia)", "https://en.wikipedia.org/wiki/The_Pianist_(2002_film)"];
const SZ = ["Władysław Szpilman (Wikipedia)", "https://en.wikipedia.org/wiki/W%C5%82adys%C5%82aw_Szpilman"];
const BOOKLET = ["Hufeisern gegen Rechts booklet (German)", "https://hufeiserngegenrechts.de/pdf/Broschueren/HufeisernGegenRechts_Broschuere_AdolfMockrauer.pdf"];
const SPEECH = ["Sigrid Falkenstein, Bundestag speech (German)", "https://www.bundesregierung.de/breg-de/suche/27-januar-tag-des-gedenkens-an-die-opfer-des-nationalsozialismus-gedenkstunde-des-deutschen-bundestages-am-27-januar-2017-ansprache-von-sigrid-falkenstein--415976"];

window.ROOMS = [
  {
    id: "pharmacy", date: "November 1938", name: "November Pogrom, 1938", where: "Albrecht-Dürer-Apotheke, Berlin-Britz",
    intro: [
      "On November 9–10, 1938, Nazi authorities organized attacks on Jews across Germany, Austria, and the Sudetenland. The event is known as Kristallnacht or the November Pogrom.",
      "This room shows a pharmacy after the attacks. It was owned by Adolf Mockrauer, whose stone is outside the door."
    ],
    exhibits: {
      canister: {
        label: "candy canister", title: "Adolf Mockrauer",
        body: ["Mockrauer received a permit in 1927 to open a pharmacy in the new Britz housing estate, at age 58. The shop covered about 100 square meters and employed a second pharmacist and an assistant.", "He kept a large canister of candy for local children, placed outside in summer. Neighbors later said most residents did not know he was Jewish until the pogrom. He did not practice his religion and kept the shop open on Saturdays.", "He made many of his medicines himself, some tailored to individual customers’ conditions. The accounts in this room were collected by the residents’ initiative Hufeisern gegen Rechts, from interviews and archives."],
        link: BOOKLET
      },
      newspaper: {
        label: "newspaper", title: "The assassination in Paris",
        body: ["On November 7, 1938, Herschel Grynszpan, 17, shot the German diplomat Ernst vom Rath in Paris. Grynszpan’s parents had been expelled from Germany to Zbąszyń, on the Polish border, in the Polenaktion of October 27–29.", "Vom Rath died on the evening of November 9. Joseph Goebbels gave an antisemitic speech to party leaders in Munich that night, between about 9:30 and 10 p.m. Attacks began across the country within hours.", "More than 12,000 Polish Jews were expelled from Germany in the Polenaktion. About 4,000 were admitted to Poland, and about 8,000 were held at the border in harsh conditions."],
        link: USHMM_K,
        also: [["Wikipedia: Kristallnacht", "https://en.wikipedia.org/wiki/Kristallnacht"]]
      },
      telegram: {
        label: "telegram", title: "Police orders",
        body: ["At 11:55 p.m. on November 9, Heinrich Müller of the Gestapo ordered the arrest of 20,000 to 30,000 Jewish men. At 1:20 a.m., Reinhard Heydrich instructed police not to interfere with the “demonstrations.”", "About 26,000 men were imprisoned in Dachau, Buchenwald, and Sachsenhausen. Hundreds died there. On November 19, prosecutors were told not to pursue property damage cases, and most cases were dismissed.", "The violence was carried out mainly by the SA and SS, with some participation from the Hitler Youth and civilians. Fire departments limited themselves to keeping flames from spreading to neighboring buildings."],
        link: USHMM_K,
        also: [["Wikipedia: Kristallnacht", "https://en.wikipedia.org/wiki/Kristallnacht"]]
      },
      window: {
        label: "broken window", title: "Scale of the attacks",
        body: ["The term “Reichskristallnacht” referred to the broken glass on the streets. It was later shortened to Kristallnacht. “November Pogrom” is the term now widely used in Germany.", "More than 1,400 synagogues were burned. Thousands of Jewish-owned businesses were vandalized and homes broken into. Hundreds of Jews died in the violence and its aftermath, including by suicide.", "The SA and Hitler Youth smashed the windows of about 7,500 Jewish stores and looted goods. Many Jewish cemeteries were damaged, with tombstones uprooted. The attacks were widely reported abroad, and The Times of London condemned them on November 11."],
        link: USHMM_K,
        also: [["Wikipedia: Kristallnacht", "https://en.wikipedia.org/wiki/Kristallnacht"]]
      },
      plank: {
        label: "plank", title: "Account of the attack in Britz",
        body: ["Hans Peter Herz, then 11, passed the pharmacy on the morning of November 10 on his way to school and described it in a 1988 interview with students. The windows were broken, the shelves hacked apart, and the medicines trampled, with glass everywhere. Mockrauer, about 70, had been beaten and had lost several front teeth.", "The plank refers to a specific moment in that account. Herz and a school friend began helping to clear the wreckage, including the broken wood from the shelves. Two SA men came out of the back room and ordered them away. When people from the nearby allotment gardens arrived to help, the SA men left, carrying bottles and packages. One of the helpers took a board out of Herz’s hand and sent him on to school.", "Mockrauer warned the helpers that they would get into trouble. They stayed. By midday the shop could be entered again, though the medicines were gone. Herz recalled the episode decades later, in the interview reprinted by Hufeisern gegen Rechts."],
        link: BOOKLET
      },
      invoice: {
        label: "bill", title: "The “atonement payment”",
        body: ["On November 12, Hermann Göring announced a payment of one billion Reichsmarks imposed on Jews. Jewish owners also had to pay for the damage, and the government confiscated their insurance payouts.", "Decrees in the following weeks barred Jews from operating retail stores and attending public school. By 1939 Jewish pharmacists had to sell their pharmacies. Mockrauer left for Chile on March 31, 1939.", "The payment was raised by taking 20 percent of Jewish property, and insurance payouts of about 6 million Reichsmarks went to the state. In the following ten months more than 115,000 Jews left the Reich.", "Mockrauer paid a Reich Flight Tax of 10,215.85 Reichsmarks, a quarter of his assets. His housekeeper of more than 20 years, Berta Stiebler, sold the shop’s fixtures to the new owner for 6,000 Reichsmarks. In Chile his pharmacist’s license was not recognized."],
        link: USHMM_K,
        also: [["Wikipedia: Kristallnacht", "https://en.wikipedia.org/wiki/Kristallnacht"]]
      }
    }
  },
  {
    id: "office", date: "1940", name: "Aktion T4, 1940", where: "Central office, Tiergartenstraße 4, Berlin",
    intro: [
      "Aktion T4 was the Nazi program to murder institutionalized people with disabilities. It was named after the address of its coordinating office in Berlin.",
      "Adolf Hitler signed a secret authorization protecting those involved from prosecution. It was backdated to September 1, 1939, the start of the war."
    ],
    exhibits: {
      forms: {
        label: "questionnaires", title: "Registration forms",
        body: ["In autumn 1939, T4 sent questionnaires to public health officials, hospitals, mental institutions, and nursing homes. Their wording suggested a statistical survey.", "The forms emphasized each patient’s capacity to work. They also asked about specific conditions, including schizophrenia, epilepsy, and dementia, and about patients not of German or “related” blood.", "More than 60 officials and doctors worked at Tiergartenstraße 4. The building no longer stands; a memorial and information site now marks the address."],
        link: USHMM_T4,
        also: [["Wikipedia: Aktion T4", "https://en.wikipedia.org/wiki/Aktion_T4"]]
      },
      stamps: {
        label: "three stamps", title: "Evaluation",
        body: ["Teams of three “medical experts” reviewed the completed forms and selected patients to be killed.", "Starting in January 1940, selected patients were removed from their institutions.", "Experts marked each report with a plus for death, a minus for life, or occasionally a question mark. Three “death” verdicts condemned a patient. The program was led by Philipp Bouhler, a senior Nazi official, and Karl Brandt, Hitler’s personal physician."],
        link: USHMM_T4,
        also: [["Wikipedia: Aktion T4", "https://en.wikipedia.org/wiki/Aktion_T4"]]
      },
      file: {
        label: "Anna Lehnkering’s file", title: "Anna Lehnkering’s file",
        body: ["Anna Lehnkering’s records say she was transferred from primary school to a Hilfsschule, a school for children with learning difficulties. They note that she could read and write, was poor at arithmetic, and could help at home.", "She was classified as “hereditarily ill,” forcibly sterilized in 1935, and admitted to the Bedburg-Hau asylum in 1936.", "On March 7, 1940, she was transported from the asylum to Grafeneck with more than 450 other patients. She is commemorated by a Stolperstein at Düsseldorfer Straße 38 in Mülheim an der Ruhr."],
        link: SPEECH
      },
      bus: {
        label: "bus", title: "Transport",
        body: ["Patients were taken by rail or by bus to central killing sites. Some buses had painted windows. A T4 transport company, Gekrat, operated the grey buses.", "The Monument of the Grey Buses by Horst Hoheisel and Andreas Knitz (2006) includes two stationary concrete replicas and a third, 70-tonne bus that moves between German cities.", "Gekrat, a company set up for the program, ran the transports. The central passage of the concrete memorial is inscribed with a patient’s question: “Wohin bringt ihr uns?” (“Where are you taking us?”)."],
        link: ["bpb: Monument of the Grey Buses (German)", "https://www.bpb.de/themen/holocaust/erinnerungsorte/503264/denkmal-der-grauen-busse-mahnmal-weissenau/"]
      },
      map: {
        label: "map", title: "The six killing centers",
        body: ["Brandenburg, Grafeneck, Bernburg, Sonnenstein, Hartheim, and Hadamar. Gas chambers were disguised as showers and used bottled carbon monoxide. Victims died within hours of arrival, and bodies were cremated on site.", "T4’s internal count recorded 70,273 people killed between January 1940 and August 1941. Anna Lehnkering was killed at Grafeneck in March 1940, aged 24.", "Totals differ by source and period. Wikipedia’s figures give about 10,800 deaths at Grafeneck. Hartheim, near Linz in Austria, recorded over 18,000 and remained in use into December 1944."],
        link: USHMM_T4,
        also: [["Wikipedia: Aktion T4", "https://en.wikipedia.org/wiki/Aktion_T4"]]
      },
      urn: {
        label: "urn and certificate", title: "Falsified records",
        body: ["Staff falsified records to indicate natural deaths. Families received urns of ashes and death certificates listing a false cause and date of death.", "Anna Lehnkering’s mother received such a letter. In 2003 Anna’s niece, Sigrid Falkenstein, found her name by chance on an online list of victims. Falkenstein addressed the Bundestag about the case on January 27, 2017.", "Falkenstein’s research into the files led to a biography, Annas Spuren (2012), and to public remembrance of her aunt."],
        link: SPEECH
      },
      sermon: {
        label: "sermon", title: "Protest and continuation",
        body: ["Public and clergy protests followed, most notably a sermon by Bishop Clemens August von Galen of Münster on August 3, 1941. In late August, Hitler ordered a halt to the centralized killings.", "Child “euthanasia” continued. From August 1942 killings resumed in a decentralized form, using drug overdoses, lethal injections, and starvation, until the end of the war. Historians estimate 250,000 people were killed in total.", "More than 5,000 children were killed in about 30 special wards, usually by injection, with deaths recorded as pneumonia. The last known victim of the children’s program, Richard Jenne, was killed on May 29, 1945, after Germany’s surrender."],
        link: USHMM_T4,
        also: [["Wikipedia: Aktion T4", "https://en.wikipedia.org/wiki/Aktion_T4"]]
      },
      transfer: {
        label: "staff list", title: "Link to the death camps",
        body: ["T4 personnel were later assigned to the Operation Reinhard camps at Belzec, Sobibor, and Treblinka.", "Planners reused the gas chamber and crematorium techniques developed under T4 for the murder of Jews.", "Most Operation Reinhard staff had worked in T4. Erwin Lambert, who had supervised T4 gas chambers, built new gas chambers at Treblinka.", "After the war, a U.S. military tribunal tried 23 doctors and administrators, beginning in December 1946. Sixteen were convicted and seven sentenced to death. Karl Brandt was executed on June 2, 1948. Bouhler had killed himself in captivity in May 1945."],
        link: USHMM_T4,
        also: [["Wikipedia: Aktion T4", "https://en.wikipedia.org/wiki/Aktion_T4"], ["Wikipedia: Treblinka", "https://en.wikipedia.org/wiki/Treblinka_extermination_camp"]]
      }
    }
  },
  {
    id: "apartment", date: "Summer 1942", name: "Warsaw Ghetto, 1942", where: "Based on the account of Władysław Szpilman",
    intro: [
      "German authorities sealed the Warsaw Ghetto in November 1940. More than 400,000 Jews were confined to 1.3 square miles. The wall was almost ten feet high and about eleven miles long.",
      "Mass deportations to the Treblinka killing center began on July 22, 1942. This room is based on the experience of the pianist Władysław Szpilman, as told in his memoir and the film The Pianist."
    ],
    exhibits: {
      door: {
        label: "broken door", title: "Roundups",
        body: ["SS and police units, with auxiliaries, rounded up residents street by street and marched them to the Umschlagplatz, the holding area beside the railway. The Jewish Ghetto Police were also forced to take part.", "About 35,000 Jews were killed inside the ghetto during the operation.", "German authorities demanded 10,000 people a day for the Umschlagplatz. Jewish policemen, under threat and promised survival, helped carry out the roundups."],
        link: USHMM_W,
        also: [["Jewish Historical Institute", "https://www.jhi.pl/en/articles/beginning-great-deportation-warsaw-ghetto-july-22-1942,3867"]]
      },
      window: {
        label: "window", title: "The raid in the film",
        body: ["In The Pianist, Szpilman and his family watch an SS raid on a building across the street. A man who uses a wheelchair is thrown from a balcony to his death.", "Killings during roundups were widespread. One estimate holds that German police shot about 2 percent of those seized on the spot.", "The animation in the window shows a search moving through a building floor by floor. It does not show the killing."],
        link: FILM
      },
      table: {
        label: "table", title: "The last meal",
        body: ["In his memoir, Szpilman describes waiting with his family at the Umschlagplatz. They pooled their remaining money and bought a single cream caramel, which his father cut into six pieces with a penknife.", "A member of the Jewish Ghetto Police recognized Szpilman and pulled him from the line. His parents, his brother Henryk, and his sisters Regina and Halina were deported to Treblinka. None survived.", "The Umschlagplatz was the holding area beside the railway. Treblinka began operating on July 23, 1942, the day after the deportations started."],
        link: SZ,
        also: [["Wikipedia: Treblinka", "https://en.wikipedia.org/wiki/Treblinka_extermination_camp"]]
      },
      piano: {
        label: "bare floor", title: "Władysław Szpilman",
        body: ["Szpilman (1911–2000) joined Polish Radio as a pianist on April 5, 1935. In the ghetto he played in cafes, including the Sztuka on Leszno Street.", "In the film, the family sells its belongings to survive, including his grand piano.", "After being pulled from the deportation line, Szpilman remained in the ghetto until February 13, 1943, and then went into hiding on the non-Jewish side of Warsaw."],
        link: SZ
      },
      radio: {
        label: "radio", title: "September 23, 1939",
        body: ["German forces fired on the Polish Radio studio during a live broadcast by Szpilman. It was the station’s last live music broadcast until the end of the war.", "He resumed work at Polish Radio in 1945 and opened his first broadcast with Chopin’s Nocturne in C-sharp minor.", "Warsaw capitulated on September 28, 1939. Szpilman’s last prewar broadcast was the last live music on Polish Radio until the war ended."],
        link: SZ
      },
      armband: {
        label: "armband", title: "Armband decree",
        body: ["A decree by Hans Frank on November 23, 1939, required Jews in occupied Poland to wear a white armband with a blue Star of David. In Warsaw the rule took effect on December 1 and applied to Jews older than ten.", "Elsewhere under Nazi rule, Jews were required to wear a yellow star. In Germany this began in September 1941.", "The first local order came in Włocławek on October 29, 1939. Failure to wear the armband brought “heavy penalties.” On September 1, 1941, Reinhard Heydrich ordered Jews in the Reich aged six and over to wear a yellow star marked “Jew.” The badges were used to stigmatize, control movement, and facilitate deportation."],
        link: USHMM_W,
        also: [["USHMM: Jewish badge", "https://encyclopedia.ushmm.org/content/en/article/jewish-badge-during-the-nazi-era"]]
      },
      ration: {
        label: "ration card", title: "Food and overcrowding",
        body: ["The official food ration in the ghetto was 181 calories a day. In 1941, with smuggling, the average was about 1,125 calories.", "USHMM reports an average of 7.2 people per room; other sources give 9.2. By August 1941, more than 5,000 people a month were dying of starvation and disease. From 1940 to mid-1942, the toll was 83,000.", "Almost 30 percent of Warsaw’s population lived in 2.4 percent of its area. Smuggled food and medicine kept the death rate from climbing higher."],
        link: USHMM_W
      },
      suitcase: {
        label: "suitcases", title: "Deportation",
        body: ["Between July 22 and September 21, 1942, about 265,000 Jews were deported to Treblinka, 52 miles from Warsaw; a Jewish Council tally gives 254,000. Deportations were described as “resettlement in the East.” Those reporting were offered bread and marmalade.", "Two trains ran daily for eight weeks, each carrying about 4,000 to 7,000 people. The head of the Jewish Council, Adam Czerniaków, took his own life on July 23 after being ordered to supply deportees.", "At Treblinka, arrivals saw a fake railway station with a painted clock, destination signs, and a ticket window. An estimated 800,000 to 925,000 Jews and about 2,000 Roma were murdered there. Prisoners revolted in August 1943, and about 200 escaped."],
        link: WP_W,
        also: [["Wikipedia: Treblinka", "https://en.wikipedia.org/wiki/Treblinka_extermination_camp"]]
      },
      badges: {
        label: "sewing table", title: "Camp badge system",
        body: ["From 1939, prisoners in concentration camps wore color-coded badges showing the alleged reason for their imprisonment: red for political prisoners, green for criminals, purple for Jehovah’s Witnesses, pink for gay men, and black for “asocials,” a category that included Roma. Some camps used brown for Roma.", "Jewish prisoners wore a yellow star made of two triangles. If a Jewish prisoner also belonged to another category, one triangle took that color. Non-German prisoners also wore a letter for their home country.", "Practices varied between camps.", "Badges for Jews varied by country. Croatia used a yellow rectangle marked with a star and the letter Ž (May 1941). France required a star marked “Juif” (June 1942). Hungary introduced a badge in March 1944. Bulgaria’s yellow plastic badge was widely ignored. Denmark and Norway never introduced one, although Norway marked Jews’ identification cards with a “J.”"],
        link: USHMM_B,
        also: [["USHMM: Jewish badge", "https://encyclopedia.ushmm.org/content/en/article/jewish-badge-during-the-nazi-era"]]
      },
      film: {
        label: "film poster", title: "The Pianist (2002)",
        body: ["Directed by Roman Polanski and starring Adrien Brody, the film is based on Szpilman’s memoir. It won the Palme d’Or and three Academy Awards, including Best Actor. Running time 149 minutes; rated 15 in the UK. It contains scenes of extreme violence.", "After escaping deportation, Szpilman hid in Warsaw with help from about thirty non-Jewish Poles. In November 1944 he was found by a German officer, Wilm Hosenfeld, who brought him food. Hosenfeld died in Soviet captivity in 1952.", "Polanski survived the Kraków Ghetto. He pleaded guilty in 1977 to unlawful sex with a 13-year-old and left the United States before sentencing. The memoir is an alternative to the film.", "Szpilman’s account was first published in 1946 as Śmierć miasta (Death of a City). Stalinist censors changed Hosenfeld’s nationality to Austrian. His son Andrzej published an expanded edition in 1998, and the English edition, The Pianist, followed in 1999."],
        link: FILM,
        also: [["Władysław Szpilman (Wikipedia)", "https://en.wikipedia.org/wiki/W%C5%82adys%C5%82aw_Szpilman"]]
      }
    }
  },
  {
    id: "gallery", date: "Afterward", name: "Memorials", where: "Models of memorials around the world",
    intro: [
      "These are models of ten memorials to the Holocaust and other mass atrocities and epidemics. They differ in who built them, whether they carry names, and whether the public takes part."
    ],
    exhibits: {
      shoes: {
        label: "shoes, Budapest", title: "Shoes on the Danube Bank (2005)",
        body: ["Sixty pairs of period-style iron shoes on the Pest embankment, by film director Can Togay and sculptor Gyula Pauer, unveiled April 16, 2005.", "In 1944–45, Arrow Cross militiamen shot people at the river’s edge so the bodies fell into the Danube. As many as 3,600 Jews from the Budapest ghetto were killed there. Victims were ordered to remove their shoes, which had resale value.", "The Arrow Cross government, led by Ferenc Szálasi, took power on October 15, 1944. In under three months its squads killed as many as 38,000 Hungarian Jews. Three cast-iron signs at the memorial carry text in Hungarian, English, and Hebrew."],
        link: ["Wikipedia", "https://en.wikipedia.org/wiki/Shoes_on_the_Danube_Bank"],
        also: [["Wikipedia: Arrow Cross Party", "https://en.wikipedia.org/wiki/Arrow_Cross_Party"]]
      },
      library: {
        label: "empty library, Berlin", title: "The Empty Library (1995)",
        body: ["An underground room by Micha Ullman at Bebelplatz, Berlin, 530 × 706 × 706 cm, lined with empty white shelves and viewed through a glass plate set in the square. The shelves match the volume of the books burned there.", "On May 10, 1933, students of the National Socialist German Students’ League and professors burned more than 20,000 books at the site. Goebbels spoke at the event.", "A bronze plaque set into the cobblestones nearby carries a line from Heinrich Heine’s play Almansor, warning that where books are burned, people will eventually be burned too. The glass is replaced about every three months."],
        link: ["Wikipedia", "https://en.wikipedia.org/wiki/The_Empty_Library"]
      },
      column: {
        label: "lead column, Hamburg", title: "Monument Against Fascism (1986–93)",
        body: ["A 12-meter lead-clad column in Harburg, by Jochen Gerz and Esther Shalev-Gerz. Visitors could inscribe its surface. It was lowered into the ground in eight stages between October 10, 1986, and November 10, 1993.", "About 60,000 inscriptions were made, including signatures and xenophobic slogans. Only the top panel remains visible at ground level.", "The Harburg district assembly voted for the memorial in January 1983. A panel at the site states that in the end only people themselves can rise up against injustice. A window in a pedestrian underpass still shows part of the buried column."],
        link: ["Gedenkstätten in Hamburg", "https://gedenkstaetten-in-hamburg.de/en/memorials/show/memorial-against-fascism-in-harburg"]
      },
      field: {
        label: "concrete blocks, Berlin", title: "Memorial to the Murdered Jews of Europe (2005)",
        body: ["A field of concrete stelae by Peter Eisenman covering 19,073 square meters near the Brandenburg Gate. The Bundestag approved it on June 25, 1999, and it opened on May 10, 2005.", "It has 2,711 stelae according to most accounts (the foundation’s data sheet lists 2,710), between 0 and 4.7 meters tall. The stelae carry no names. An underground Information Centre documents the persecution and murder of Europe’s Jews.", "The foundation’s data lists 112 stelae at ground level, 811 up to 2 meters, 916 between 2 and 3.5 meters, and 872 between 3.5 and 4.7 meters. The Information Centre beneath the field includes a Room of Names."],
        link: ["Stiftung Denkmal", "https://www.stiftung-denkmal.de/en/memorials/memorial-to-the-murdered-jews-of-europe"]
      },
      columns: {
        label: "hanging columns, Montgomery", title: "National Memorial for Peace and Justice (2018)",
        body: ["Built by the Equal Justice Initiative in Montgomery, Alabama, and opened April 26, 2018. It has 805 hanging steel monuments, one for each U.S. county with a documented racial terror lynching, engraved with victims’ names.", "Duplicate columns lie beside the memorial. The Equal Justice Initiative asks each county to claim its column and install it locally.", "The Equal Justice Initiative, founded by Bryan Stevenson, documented almost 4,400 racial terror lynchings between 1877 and 1950 (another count gives about 4,080). Victims whose names are not known are listed as “unknown.”"],
        link: ["Wikipedia", "https://en.wikipedia.org/wiki/National_Memorial_for_Peace_and_Justice"]
      },
      tiles: {
        label: "floor tiles, Buenos Aires", title: "Baldosas por la Memoria (from 2005)",
        body: ["Sidewalk tiles made by neighbors and relatives, marking where people lived, worked, or studied before being disappeared by the Argentine military. The project, Barrios x Memoria y Justicia, began in Buenos Aires in late 2005.", "The dictatorship ruled from 1976 to 1983. Estimates of those killed or disappeared range from 13,000 to 30,000. Some tiles have been vandalized and replaced.", "Comparable markers exist in Chile, where plaques outside the former detention site Londres 38 list names, ages, and political affiliations."],
        link: ["Wikipedia: Dirty War", "https://en.wikipedia.org/wiki/Dirty_War"],
        also: [["LSE Human Rights", "https://blogs.lse.ac.uk/humanrights/2014/05/14/the-disappeared-how-to-read-the-writing-on-the-city"]]
      },
      quilt: {
        label: "quilt", title: "AIDS Memorial Quilt (from 1987)",
        body: ["Conceived by Cleve Jones in 1985 and launched in San Francisco in 1987. Each panel measures 3 × 6 feet. It was first displayed on the National Mall on October 11, 1987, with 1,920 panels.", "It now has more than 50,000 panels with nearly 110,000 names and weighs about 54 tons. The National AIDS Memorial has been its caretaker since 2020.", "Jones made the first panel for his friend Marvin Feldman. At the first display, 48 volunteers unfolded the panels, which covered an area larger than a football field. The project’s archives went to the Library of Congress in 2020."],
        link: ["Wikipedia", "https://en.wikipedia.org/wiki/NAMES_Project_AIDS_Memorial_Quilt"]
      },
      cups: {
        label: "coffee cups, Srebrenica", title: "Što Te Nema (2006–2020)",
        body: ["A nomadic monument by Aida Šehović, whose title means “Why are you not here?” Each July 11 from 2006 to 2020, participants filled fildžani, small Bosnian coffee cups, in a public space in a different city and left them full.", "The installation grew to more than 8,372 cups, one for each victim of the 1995 Srebrenica genocide, with cups donated by survivors and diaspora communities.", "Bosnian Serb forces under Ratko Mladić killed more than 8,000 Bosniak men and boys around Srebrenica from July 11 to 22, 1995. The International Criminal Tribunal for the former Yugoslavia ruled the massacre a genocide in 2004, and the International Court of Justice did so in 2007. Nearly 7,000 identified victims are buried at Potočari."],
        link: ["Borderless Magazine", "https://borderlessmag.org/2017/08/25/aida-sehovic/"],
        also: [["Wikipedia: Srebrenica massacre", "https://en.wikipedia.org/wiki/Srebrenica_massacre"]]
      },
      cranes: {
        label: "paper cranes, Hiroshima", title: "Children’s Peace Monument (1958)",
        body: ["Sadako Sasaki was two when the atomic bomb fell 1.6 km from her home. She was diagnosed with leukemia in February 1955 and died on October 25, 1955, aged 12. She folded paper cranes in the hospital; accounts differ on how many.", "Donations from across Japan funded a monument in Hiroshima Peace Memorial Park, unveiled in 1958. The city estimates about 10 million cranes are sent to it each year.", "Sadako set out to fold 1,000 cranes, a number believed to grant a wish. The novel Sadako and the Thousand Paper Cranes says she reached 644. An exhibit at the Hiroshima Peace Memorial Museum says she passed 1,000."],
        link: ["City of Hiroshima", "https://www.city.hiroshima.lg.jp/english/peace/1033408/1009685.html"],
        also: [["Wikipedia: Sadako Sasaki", "https://en.wikipedia.org/wiki/Sadako_Sasaki"]]
      },
      munich: {
        label: "marker and stone, Munich", title: "The Munich debate",
        body: ["Munich’s city council barred Stolpersteine from public property in 2004 and upheld the decision in 2015. Charlotte Knobloch, a survivor and president of the city’s Jewish community, argued that people walking on the plates tread on the victims’ names. Other relatives of victims, including Peter Jordan, supported the stones.", "From July 2018 the city installed its own Erinnerungszeichen, wall plaques and steles at eye level. By 2023 there were over 200. About 100 Stolpersteine stood on private property as of 2020.", "Stones for Siegfried and Paula Jordan were laid on Mauerkircherstraße in 2004. City officials removed them about a month later. Demnig has argued that a stone in front of a home brings remembrance back into everyday life."],
        link: ["Sonntagsblatt, 2023 (German)", "https://sonntagsblatt.de/artikel/epd/muenchen-feiert-fuenf-jahre-erinnerungszeichen"],
        also: [["Wikipedia: Stolperstein", "https://en.wikipedia.org/wiki/Stolperstein"]]
      }
    }
  }
];

// Published pieces shown after the ending.
window.FURTHER = [
  ["Monuments to the Unthinkable", "Clint Smith, The Atlantic, 2022", "https://www.theatlantic.com/magazine/archive/2022/12/holocaust-remembrance-lessons-america/671893/"],
  ["Julius Hirsch: The German ‘national hero’ killed by the Nazis", "Sam Pilger, Al Jazeera, 2022", "https://www.aljazeera.com/features/2022/12/15/world-cup-portrait-julius-hirsch"],
  ["Relatives meet for the first time at memorial ceremony", "AP via Jewish News, 2017", "https://www.jewishnews.co.uk/relatives-meet-for-first-time-at-memorial-ceremony-for-shoah-victim-in-germany/"],
  ["“Wir verlegen jeden Einzelnen neu”", "Judith Langowski, Tagesspiegel, 2017", "https://www.tagesspiegel.de/berlin/wir-verlegen-jeden-einzelnen-neu-5509000.html"],
  ["The Germans setting Shoah memories in stone", "Winston Pickett, The Jewish Chronicle, 2011", "https://www.thejc.com/life/the-germans-setting-shoah-memories-in-stone-aqf0e1h1"],
  ["How one man put the Holocaust back on Europe’s streets", "Brigit Grant, Jewish News, 2026", "https://www.jewishnews.co.uk/how-one-man-put-the-holocaust-back-on-europes-streets/"]
];

window.CLOSING = {
  title: "The stones and the national memorial",
  body: [
    "The Memorial to the Murdered Jews of Europe was approved by the Bundestag in 1999 and opened in Berlin in 2005. It consists of concrete stelae without names. In Imagined Communities, Benedict Anderson cites tombs of unknown soldiers as an example of national remembrance that depends on anonymity.",
    "Stolpersteine are organized differently. Each stone names one person at one address. Residents, relatives, and school groups research the biographies, pay for the stones, attend the installations, and maintain them.",
    "Stones are commonly cleaned around November 9, the anniversary of the 1938 pogrom. Not all survivors and relatives support them, as the debate in Munich shows."
  ],
  go: "As of May 2026, about 126,000 stones had been laid in Germany and 31 other countries.",
  links: [
    ["List of places with Stolpersteine (Wikipedia)", "https://en.wikipedia.org/wiki/List_of_places_with_stolpersteine"],
    ["Stolpersteine Berlin", "https://www.stolpersteine-berlin.de/en"],
    ["Official project FAQ, including cleaning", "https://www.stolpersteine.eu/en/information/frequently-asked-questions"]
  ]
};
