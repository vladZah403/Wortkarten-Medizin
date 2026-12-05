/* Wortkarten Medizin: the medical decks (B1–B2) for nursing and medical staff in Austria.
   One line per card, fields split by "|":
     words    level|kind|word|plural|Russian|example DE|example RU|Austrian variant|extra
              kind: n = noun (starts with its article), np = plural-only noun, v = verb, a = adjective/adverb, p = phrase
     situation level|s|phrase|Russian|situation (DE)|situation (RU)|wrong 1|why wrong 1|wrong 2|why wrong 2|extra
     term pair level|t|term|word for the patient|Russian|example with the term|its Russian|patient sentence|its Russian|extra
   extra: key=value;key=value — zone (a spot on the body diagram), view (front/back/face),
   img (a picture in img/), scale (the pain-scale answer for these numbers).
   Ids come from the German text (m_seit_wann_haben_sie_die_schmerzen), so progress survives updates;
   changing a card's German text starts its progress over.
   checked: no card is checked by a medical professional yet (see README). */
(function (root) {
  'use strict';

  var DECKS = [
    { id: 'koerper', de: 'Körper und Organe', ru: 'Тело и органы', about: 'Части тела на схеме, органы и кости' },
    { id: 'symptome', de: 'Symptome und Schmerzen', ru: 'Симптомы и боль', about: 'Жалобы пациента, шкала боли, виды боли' },
    { id: 'anamnese', de: 'Anamnese', ru: 'Анамнез', about: 'Вопросы пациенту при приёме' },
    { id: 'untersuchung', de: 'Untersuchung', ru: 'Обследование и указания', about: 'Просьбы и команды во время осмотра' },
    { id: 'fachsprache', de: 'Fachsprache und Alltag', ru: 'Термин ↔ простыми словами', about: 'Как говорят врачи и как сказать пациенту' }
  ];

  var RAW = {
    koerper: [
      "B1|n|der Kopf|Köpfe|голова|Bitte heben Sie den Kopf ein wenig.|Пожалуйста, немного приподнимите голову.||zone=kopf",
      "B1|n|der Hals|Hälse|шея; горло|Tut Ihnen der Hals beim Schlucken weh?|У вас болит горло, когда вы глотаете?||zone=hals",
      "B1|n|die Schulter|Schultern|плечо|Bitte machen Sie die Schulter frei.|Пожалуйста, освободите плечо от одежды.||zone=schulter",
      "B1|n|die Brust|Brüste|грудь, грудная клетка|Haben Sie ein Druckgefühl in der Brust?|Вы чувствуете давление в груди?||zone=brust",
      "B1|n|der Oberarm|Oberarme|плечо (от плечевого сустава до локтя)|Ich lege Ihnen die Manschette am Oberarm an.|Я надену вам манжету на плечо.||zone=oberarm",
      "B2|n|die Armbeuge|Armbeugen|локтевой сгиб|Ich nehme das Blut aus der Armbeuge ab.|Я возьму кровь из локтевого сгиба.||zone=armbeuge",
      "B1|n|der Unterarm|Unterarme|предплечье|Bitte legen Sie den Unterarm auf den Tisch.|Пожалуйста, положите предплечье на стол.||zone=unterarm",
      "B1|n|das Handgelenk|Handgelenke|запястье|Ich messe den Puls am Handgelenk.|Я измерю пульс на запястье.||zone=handgelenk",
      "B1|n|die Hand|Hände|кисть руки, рука|Bitte drücken Sie meine Hand.|Пожалуйста, сожмите мою руку.||zone=hand",
      "B1|n|der Finger|Finger|палец (руки)|Ich mache einen kleinen Stich in den Finger.|Я сделаю маленький укол в палец.||zone=finger",
      "B1|n|der Bauch|Bäuche|живот|Ich taste jetzt Ihren Bauch ab.|Сейчас я прощупаю ваш живот.||zone=bauch",
      "B2|n|der Nabel|Nabel|пупок|Der Schmerz ist rechts unter dem Nabel.|Боль справа под пупком.||zone=nabel",
      "B1|n|die Hüfte|Hüften|бедро, тазобедренный сустав|Nach dem Sturz tut ihr die Hüfte weh.|После падения у неё болит бедро.||zone=huefte",
      "B2|n|die Leiste|Leisten|пах|Haben Sie eine Schwellung in der Leiste?|У вас есть припухлость в паху?||zone=leiste",
      "B1|n|der Oberschenkel|Oberschenkel|бедро (от таза до колена)|Die Spritze bekommen Sie in den Oberschenkel.|Укол вам сделают в бедро.||zone=oberschenkel",
      "B1|n|das Knie|Knie|колено|Können Sie das Knie beugen?|Можете согнуть колено?||zone=knie",
      "B2|n|das Schienbein|Schienbeine|голень (спереди)|Sie hat eine Wunde am Schienbein.|У неё рана на голени.||zone=schienbein",
      "B1|n|der Knöchel|Knöchel|лодыжка|Der Knöchel ist geschwollen.|Лодыжка опухла.||zone=knoechel",
      "B1|n|der Fuß|Füße|стопа, нога|Bitte stellen Sie beide Füße auf den Boden.|Пожалуйста, поставьте обе ноги на пол.||zone=fuss",
      "B1|n|die Zehe|Zehen|палец ноги|Können Sie die Zehen bewegen?|Можете пошевелить пальцами ног?||zone=zehe",
      "B1|n|der Hinterkopf|Hinterköpfe|затылок|Sie ist auf den Hinterkopf gefallen.|Она упала на затылок.||zone=hinterkopf",
      "B1|n|der Nacken|Nacken|шея сзади, загривок|Haben Sie Schmerzen im Nacken?|У вас болит шея сзади?||zone=nacken",
      "B2|n|das Schulterblatt|Schulterblätter|лопатка|Der Schmerz zieht bis zum Schulterblatt.|Боль тянет до лопатки.||zone=schulterblatt",
      "B1|n|der Rücken|Rücken|спина|Bitte drehen Sie sich auf den Rücken.|Пожалуйста, повернитесь на спину.||zone=ruecken",
      "B1|n|das Kreuz||поясница|Tut Ihnen das Kreuz weh?|У вас болит поясница?||zone=kreuz",
      "B1|n|der Ellenbogen|Ellenbogen|локоть|Er hat sich den Ellenbogen angeschlagen.|Он ударился локтем.|der Ellbogen|zone=ellenbogen",
      "B2|n|das Gesäß|Gesäße|ягодицы|Die Spritze bekommen Sie ins Gesäß.|Укол вам сделают в ягодицу.||zone=gesaess",
      "B2|n|die Kniekehle|Kniekehlen|подколенная ямка|In der Kniekehle ist eine Schwellung.|В подколенной ямке припухлость.||zone=kniekehle",
      "B1|n|die Wade|Waden|икра (ноги)|Ist die Wade warm oder geschwollen?|Икра тёплая или опухшая?||zone=wade",
      "B1|n|die Ferse|Fersen|пятка|An der Ferse hat sie eine Druckstelle.|На пятке у неё покраснение от давления.||zone=ferse",
      "B1|n|das Haar|Haare|волосы|Soll ich Ihnen die Haare waschen?|Помыть вам волосы?||zone=haare",
      "B1|n|die Stirn|Stirnen|лоб|Ich messe die Temperatur an der Stirn.|Я измерю температуру на лбу.||zone=stirn",
      "B2|n|die Schläfe|Schläfen|висок|Der Kopfschmerz sitzt an den Schläfen.|Головная боль в висках.||zone=schlaefe",
      "B2|n|die Augenbraue|Augenbrauen|бровь|Über der Augenbraue ist eine Platzwunde.|Над бровью рваная рана.||zone=augenbraue",
      "B1|n|das Auge|Augen|глаз|Bitte öffnen Sie die Augen.|Пожалуйста, откройте глаза.||zone=auge",
      "B1|n|das Ohr|Ohren|ухо|Ich messe das Fieber im Ohr.|Я измерю температуру в ухе.||zone=ohr",
      "B1|n|die Nase|Nasen|нос|Bitte atmen Sie durch die Nase ein.|Пожалуйста, вдохните носом.||zone=nase",
      "B1|n|die Wange|Wangen|щека|Die Wange ist geschwollen.|Щека опухла.||zone=wange",
      "B1|n|der Mund|Münder|рот|Bitte spülen Sie den Mund aus.|Пожалуйста, прополощите рот.||zone=mund",
      "B1|n|das Kinn|Kinne|подбородок|Bitte legen Sie das Kinn auf die Brust.|Пожалуйста, прижмите подбородок к груди.||zone=kinn",
      "B2|n|der Kiefer|Kiefer|челюсть|Tut der Kiefer beim Kauen weh?|Болит челюсть, когда вы жуёте?||zone=kiefer",
      "B1|n|das Herz|Herzen|сердце|Ich höre jetzt Ihr Herz ab.|Сейчас я послушаю ваше сердце.||img=herz",
      "B1|n|die Lunge|Lungen|лёгкие|Ich höre die Lunge ab, bitte tief einatmen.|Я послушаю лёгкие, пожалуйста, глубоко вдохните.||img=lunge",
      "B1|n|die Leber|Lebern|печень|Die Leber ist vergrößert.|Печень увеличена.||img=leber",
      "B2|n|die Gallenblase|Gallenblasen|жёлчный пузырь|Morgen wird die Gallenblase entfernt.|Завтра удаляют жёлчный пузырь.||img=gallenblase",
      "B1|n|der Magen|Mägen|желудок|Bitte kommen Sie mit leerem Magen.|Пожалуйста, приходите натощак.||img=magen",
      "B1|n|der Darm|Därme|кишечник|Vor der Untersuchung muss der Darm leer sein.|Перед обследованием кишечник должен быть пустым.||img=darm",
      "B1|n|die Niere|Nieren|почка|Die Nieren arbeiten nicht mehr richtig.|Почки больше не работают как следует.||img=niere",
      "B1|n|die Harnblase|Harnblasen|мочевой пузырь|Wir legen einen Katheter in die Harnblase.|Мы поставим катетер в мочевой пузырь.||img=blase",
      "B1|n|das Gehirn|Gehirne|головной мозг|Das CT zeigt das Gehirn.|КТ показывает головной мозг.||img=gehirn",
      "B2|n|die Bauchspeicheldrüse|Bauchspeicheldrüsen|поджелудочная железа|Die Bauchspeicheldrüse ist entzündet.|Поджелудочная железа воспалена.||img=pankreas",
      "B2|n|die Schilddrüse|Schilddrüsen|щитовидная железа|Ich taste jetzt Ihre Schilddrüse ab.|Сейчас я прощупаю вашу щитовидную железу.||img=schilddruese",
      "B1|n|der Zahn|Zähne|зуб|Ich putze Ihnen jetzt die Zähne.|Сейчас я почищу вам зубы.||img=zaehne",
      "B1|n|der Knochen|Knochen|кость|Der Knochen ist gebrochen.|Кость сломана.||img=knochen",
      "B2|n|der Schädel|Schädel|череп|Nach dem Sturz wird der Schädel geröntgt.|После падения делают рентген черепа.||img=schaedel",
      "B1|n|die Wirbelsäule|Wirbelsäulen|позвоночник|Bitte halten Sie die Wirbelsäule gerade.|Пожалуйста, держите позвоночник прямо.||img=wirbelsaeule",
      "B2|n|das Becken|Becken|таз (кости)|Sie hat sich das Becken gebrochen.|Она сломала таз.||img=becken",
      "B1|n|das Gelenk|Gelenke|сустав|Welche Gelenke sind geschwollen?|Какие суставы опухли?||img=gelenk",
      "B1|n|der Muskel|Muskeln|мышца|Die Muskeln im Nacken sind verspannt.|Мышцы шеи напряжены.||img=muskel",
      "B1|n|die Zunge|Zungen|язык (орган)|Die Zunge ist trocken und belegt.|Язык сухой и обложенный.||img=zunge"
    ],
    symptome: [
      "B1|n|der Schmerz|Schmerzen|боль|Wo genau ist der Schmerz?|Где именно боль?||",
      "B1|n|das Fieber||температура, жар|Sie hat seit gestern Fieber.|У неё со вчерашнего дня температура.||",
      "B1|n|der Husten||кашель|Haben Sie Husten mit Auswurf?|У вас кашель с мокротой?||",
      "B1|n|der Schnupfen||насморк|Er hat Schnupfen und Halsschmerzen.|У него насморк и болит горло.||",
      "B1|n|die Erkältung|Erkältungen|простуда|Sie hat eine starke Erkältung.|У неё сильная простуда.|die Verkühlung|",
      "B1|n|die Übelkeit||тошнота|Gegen die Übelkeit bekommen Sie ein Medikament.|От тошноты вам дадут лекарство.||",
      "B1|n|das Erbrechen||рвота|Nach dem Essen kam es zum Erbrechen.|После еды началась рвота.||",
      "B1|n|der Durchfall|Durchfälle|понос, диарея|Haben Sie Durchfall?|У вас понос?||",
      "B1|n|die Verstopfung|Verstopfungen|запор|Bei Verstopfung hilft es, viel zu trinken.|При запоре помогает много пить.||",
      "B1|n|der Schwindel||головокружение|Der Schwindel kommt beim Aufstehen.|Головокружение появляется, когда вы встаёте.||",
      "B1|n|die Atemnot||одышка, нехватка воздуха|Bei Atemnot läuten Sie bitte sofort.|При одышке, пожалуйста, сразу звоните.||",
      "B1|n|der Ausschlag|Ausschläge|сыпь|Seit wann haben Sie den Ausschlag?|С какого времени у вас сыпь?||",
      "B2|n|der Juckreiz||зуд|Der Juckreiz ist in der Nacht schlimmer.|Ночью зуд сильнее.||",
      "B1|n|die Schwellung|Schwellungen|отёк, припухлость|Die Schwellung am Bein ist größer geworden.|Отёк на ноге увеличился.||",
      "B1|n|die Entzündung|Entzündungen|воспаление|Die Wunde zeigt Zeichen einer Entzündung.|У раны признаки воспаления.||",
      "B1|n|die Blutung|Blutungen|кровотечение|Die Blutung hat aufgehört.|Кровотечение прекратилось.||",
      "B1|n|der Krampf|Krämpfe|судорога, спазм|In der Nacht hat sie Krämpfe in den Waden.|Ночью у неё судороги в икрах.||",
      "B1|n|die Müdigkeit||усталость|Er klagt über große Müdigkeit.|Он жалуется на сильную усталость.||",
      "B2|n|das Sodbrennen||изжога|Haben Sie oft Sodbrennen nach dem Essen?|У вас часто изжога после еды?||",
      "B2|n|der Schüttelfrost||озноб|Sie hat hohes Fieber und Schüttelfrost.|У неё высокая температура и озноб.||",
      "B2|n|das Herzrasen||сильное сердцебиение|Plötzlich hat er Herzrasen bekommen.|Внезапно у него началось сильное сердцебиение.||",
      "B1|np|die Kopfschmerzen||головная боль|Gegen die Kopfschmerzen bekommen Sie eine Tablette.|От головной боли вам дадут таблетку.||",
      "B1|np|die Bauchschmerzen||боль в животе|Die Bauchschmerzen sind nach dem Essen stärker.|После еды боль в животе сильнее.||",
      "B1|np|die Halsschmerzen||боль в горле|Mit Halsschmerzen ist das Schlucken schwer.|Когда болит горло, трудно глотать.||",
      "B1|np|die Rückenschmerzen||боль в спине|Viele Pflegekräfte haben Rückenschmerzen.|У многих сотрудников по уходу болит спина.||",
      "B1|v|wehtun||болеть|Tut es hier weh?|Здесь болит?||",
      "B1|v|husten||кашлять|Er hustet die ganze Nacht.|Он кашляет всю ночь.||",
      "B1|v|bluten||кровоточить|Die Wunde blutet noch.|Рана ещё кровоточит.||",
      "B1|v|jucken||чесаться, зудеть|Die Haut juckt am ganzen Körper.|Кожа чешется по всему телу.||",
      "B1|v|schwitzen||потеть|Sie schwitzt stark in der Nacht.|Она сильно потеет ночью.||",
      "B1|v|frieren||мёрзнуть|Frieren Sie? Ich bringe Ihnen eine Decke.|Вам холодно? Я принесу вам одеяло.||",
      "B1|a|geschwollen||опухший, отёкший|Am Abend sind die Füße geschwollen.|Вечером ноги отёкшие.||",
      "B1|p|Mir ist schwindlig.||У меня кружится голова.||||",
      "B1|p|Mir ist übel.||Меня тошнит.||||",
      "B1|p|Ich bekomme schlecht Luft.||Мне тяжело дышать.||||",
      "B1|p|Ich habe keinen Appetit.||У меня нет аппетита.||||",
      "B1|a|stechend||колющая (боль)|Der Schmerz ist stechend, wie mit einem Messer.|Боль колющая, как ножом.||pain=1",
      "B1|a|brennend||жгучая (боль)|Beim Wasserlassen ist der Schmerz brennend.|При мочеиспускании боль жгучая.||pain=1",
      "B1|a|dumpf||тупая (боль)|Sie spürt einen dumpfen Schmerz im Rücken.|Она чувствует тупую боль в спине.||pain=1",
      "B2|a|ziehend||тянущая (боль)|Ein ziehender Schmerz geht ins Bein.|Тянущая боль отдаёт в ногу.||pain=1",
      "B2|a|pochend||пульсирующая (боль)|Der Finger tut pochend weh.|Палец болит пульсирующей болью.||pain=1",
      "B2|a|krampfartig||схваткообразная (боль)|Die Bauchschmerzen sind krampfartig.|Боли в животе схваткообразные.||pain=1",
      "B1|p|Wie stark sind die Schmerzen auf einer Skala von 0 bis 10?||Насколько сильная боль по шкале от 0 до 10?||||scale=q",
      "B1|p|Ich habe keine Schmerzen.||У меня ничего не болит.||||scale=0",
      "B1|p|Es tut nur ein bisschen weh.||Болит совсем немного.||||scale=1-2",
      "B1|p|Es geht, die Schmerzen sind auszuhalten.||Терпимо, боль можно выдержать.||||scale=3-4",
      "B1|p|Die Schmerzen sind mittelstark.||Боль средней силы.||||scale=5-6",
      "B1|p|Die Schmerzen sind stark.||Боль сильная.||||scale=7-8",
      "B1|p|Die Schmerzen sind sehr stark.||Боль очень сильная.||||scale=9",
      "B1|p|Die Schmerzen sind unerträglich.||Боль невыносимая.||||scale=10"
    ],
    anamnese: [
      "B1|s|Wie geht es Ihnen heute?|Как вы себя чувствуете сегодня?|Sie kommen morgens ins Patientenzimmer. Fragen Sie, wie sich der Patient fühlt.|Утром вы заходите в палату. Спросите, как пациент себя чувствует.|Wie geht's dir heute?|на «ты» — с пациентом так нельзя|Wie spät ist es heute?|спрашивает время, а не самочувствие",
      "B1|s|Was führt Sie zu uns?|Что привело вас к нам?|Ein Patient kommt in die Notaufnahme. Fragen Sie nach dem Grund für seinen Besuch.|Пациент пришёл в приёмное отделение. Спросите, по какой причине он обратился.|Wer hat Sie zu uns gebracht?|спрашивает, кто привёз, а не почему пришёл|Was willst du hier?|на «ты» и грубо",
      "B1|s|Seit wann haben Sie die Schmerzen?|С какого времени у вас боли?|Eine Patientin klagt über Bauchschmerzen. Fragen Sie, seit wann sie die Beschwerden hat.|Пациентка жалуется на боль в животе. Узнайте, с какого времени у неё боли.|Seit wann hast du die Schmerzen?|на «ты» — с пациентом так нельзя|Wo haben Sie die Schmerzen?|спрашивает, где болит, а не с какого времени",
      "B1|s|Wo genau tut es weh?|Где именно болит?|Ein Patient sagt, dass er Schmerzen hat. Fragen Sie nach der genauen Stelle.|Пациент говорит, что ему больно. Узнайте, где именно болит.|Wann genau tut es weh?|спрашивает «когда», а не «где»|Wo genau tut es dir weh?|на «ты» — с пациентом так нельзя",
      "B1|s|Können Sie mir zeigen, wo es wehtut?|Можете показать мне, где болит?|Der Patient kann nicht erklären, wo es wehtut. Bitten Sie ihn, die Stelle zu zeigen.|Пациент не может объяснить словами, где болит. Попросите его показать.|Zeig mir, wo es wehtut!|на «ты» и как приказ — грубо|Können Sie mir sagen, wann es wehtut?|спрашивает «когда», а не просит показать",
      "B2|s|Wie würden Sie den Schmerz beschreiben?|Как бы вы описали боль?|Fragen Sie nach der Art der Schmerzen: stechend, brennend oder dumpf.|Узнайте у пациента характер боли: колющая, жгучая или тупая.|Wie stark ist der Schmerz?|спрашивает о силе, а не о характере боли|Beschreib mal den Schmerz!|на «ты» и как приказ — невежливо",
      "B2|s|Strahlen die Schmerzen aus?|Боль отдаёт куда-нибудь?|Ein Patient hat Schmerzen in der Brust. Fragen Sie, ob sie in den Arm oder in den Rücken ziehen.|Пациент жалуется на боль в груди. Узнайте, отдаёт ли боль в руку или спину.|Hören die Schmerzen auf?|спрашивает, проходит ли боль|Strahlen deine Schmerzen aus?|на «ты»",
      "B1|s|Haben die Schmerzen plötzlich angefangen?|Боль началась внезапно?|Fragen Sie, wie die Schmerzen begonnen haben: auf einmal oder langsam.|Узнайте, как началась боль: сразу или постепенно.|Haben die Schmerzen plötzlich aufgehört?|спрашивает, прошла ли боль, а не как началась|Hat dein Schmerz plötzlich angefangen?|на «ты»",
      "B2|s|Was haben Sie gemacht, als die Schmerzen angefangen haben?|Что вы делали, когда начались боли?|Fragen Sie, in welcher Situation die Schmerzen begonnen haben.|Узнайте, при каких обстоятельствах начались боли.|Was haben Sie gegen die Schmerzen genommen?|спрашивает про лекарство, а не про обстоятельства|Was hast du gemacht, als es angefangen hat?|на «ты»",
      "B1|s|Haben Sie schon etwas gegen die Schmerzen genommen?|Вы уже принимали что-нибудь от боли?|Fragen Sie, ob der Patient schon ein Schmerzmittel genommen hat.|Узнайте, принимал ли пациент обезболивающее.|Haben Sie schon etwas gegessen?|спрашивает про еду, а не про лекарство|Hast du schon was gegen die Schmerzen genommen?|на «ты»",
      "B1|s|Haben Sie Schmerzen, wenn Sie sich bewegen?|Вам больно, когда вы двигаетесь?|Ein Patient hat Schmerzen im Knie. Fragen Sie, ob es bei Bewegung wehtut.|Пациент жалуется на боль в колене. Узнайте, болит ли при движении.|Haben Sie Schmerzen, wenn Sie essen?|спрашивает про еду, а не про движение|Tut es dir weh, wenn du dich bewegst?|на «ты»",
      "B2|s|Hatten Sie schon einmal solche Beschwerden?|У вас уже были такие жалобы?|Fragen Sie, ob der Patient diese Beschwerden schon früher hatte.|Узнайте, случалось ли такое у пациента раньше.|Haben Sie heute noch Beschwerden?|спрашивает про сегодня, а не про прошлое|Hattest du schon mal so was?|на «ты»",
      "B1|s|Haben Sie Fieber?|У вас температура?|Dem Patienten ist heiß, sein Gesicht ist rot. Fragen Sie nach erhöhter Temperatur.|Пациенту жарко, лицо красное. Спросите, есть ли у него температура.|Hast du Fieber?|на «ты» — с пациентом так нельзя|Haben Sie Hunger?|спрашивает, голоден ли пациент",
      "B1|s|Ist Ihnen übel?|Вас тошнит?|Der Patient ist blass und hält sich den Bauch. Fragen Sie, ob ihm schlecht ist.|Пациент бледный и держится за живот. Спросите, тошнит ли его.|Ist dir übel?|на «ты»|Ist Ihnen kalt?|спрашивает, холодно ли",
      "B1|s|Mussten Sie sich übergeben?|Вас рвало?|Fragen Sie, ob der Patient erbrochen hat.|Узнайте, была ли у пациента рвота.|Mussten Sie sich umziehen?|спрашивает, пришлось ли переодеваться|Musstest du dich übergeben?|на «ты»",
      "B1|s|Bekommen Sie gut Luft?|Вам хватает воздуха?|Der Patient atmet schnell. Fragen Sie, ob er genug Luft bekommt.|Пациент часто дышит. Спросите, хватает ли ему воздуха.|Bekommst du gut Luft?|на «ты»|Haben Sie gute Laune?|спрашивает про настроение",
      "B1|s|Haben Sie Schmerzen beim Atmen?|Вам больно дышать?|Der Patient atmet schwer. Fragen Sie, ob das Atmen wehtut.|Пациент тяжело дышит. Узнайте, больно ли ему дышать.|Haben Sie Schmerzen beim Essen?|спрашивает про еду, а не про дыхание|Hast du Schmerzen beim Atmen?|на «ты»",
      "B1|s|Haben Sie Allergien?|У вас есть аллергии?|Bevor Sie ein Medikament geben, fragen Sie nach Allergien.|Перед тем как дать лекарство, узнайте, есть ли у пациента аллергии.|Hast du Allergien?|на «ты»|Haben Sie Asthma?|спрашивает про астму, а не про аллергии",
      "B1|s|Sind Sie gegen ein Medikament allergisch?|У вас аллергия на какое-нибудь лекарство?|Fragen Sie genauer nach einer Allergie gegen Medikamente.|Уточните, нет ли у пациента аллергии на лекарства.|Sind Sie gegen ein Lebensmittel allergisch?|спрашивает про продукты, а не про лекарства|Bist du gegen ein Medikament allergisch?|на «ты»",
      "B1|s|Nehmen Sie regelmäßig Medikamente?|Вы регулярно принимаете лекарства?|Fragen Sie, ob der Patient jeden Tag Medikamente nimmt.|Узнайте, принимает ли пациент лекарства постоянно.|Nimmst du regelmäßig Medikamente?|на «ты»|Nehmen Sie heute Medikamente mit?|«берёте ли с собой» — другой смысл",
      "B1|s|Welche Medikamente nehmen Sie?|Какие лекарства вы принимаете?|Der Patient nimmt Medikamente. Fragen Sie, welche genau.|Пациент сказал, что принимает лекарства. Узнайте, какие именно.|Wie viele Medikamente nehmen Sie?|спрашивает «сколько», а не «какие»|Welche Medikamente nimmst du?|на «ты»",
      "B2|s|Haben Sie Vorerkrankungen?|Есть ли у вас хронические или перенесённые болезни?|Fragen Sie nach früheren und chronischen Krankheiten.|Узнайте, чем пациент болел раньше или болеет постоянно.|Haben Sie Vorurteile?|Vorurteile — предрассудки, а не болезни|Hast du Vorerkrankungen?|на «ты»",
      "B1|s|Haben Sie Probleme mit dem Herzen?|У вас проблемы с сердцем?|Fragen Sie, ob der Patient eine Herzkrankheit hat.|Узнайте, нет ли у пациента болезней сердца.|Haben Sie Probleme mit dem Hören?|спрашивает про слух, а не про сердце|Hast du Probleme mit dem Herzen?|на «ты»",
      "B1|s|Haben Sie Diabetes?|У вас диабет?|Fragen Sie, ob der Patient zuckerkrank ist.|Узнайте, нет ли у пациента сахарного диабета.|Hast du Diabetes?|на «ты»|Haben Sie Durst?|спрашивает, хочет ли пациент пить",
      "B1|s|Wurden Sie schon einmal operiert?|Вас когда-нибудь оперировали?|Fragen Sie, ob der Patient schon Operationen hatte.|Узнайте, были ли у пациента операции.|Werden Sie morgen operiert?|спрашивает о будущей операции, а не о прошлых|Wurdest du schon mal operiert?|на «ты»",
      "B1|s|Waren Sie in letzter Zeit im Krankenhaus?|Вы в последнее время лежали в больнице?|Fragen Sie, ob der Patient vor Kurzem im Spital war.|Узнайте, был ли пациент недавно в больнице.|Waren Sie in letzter Zeit im Urlaub?|спрашивает про отпуск|Warst du in letzter Zeit im Krankenhaus?|на «ты»",
      "B2|s|Gibt es Krankheiten in Ihrer Familie?|Есть ли болезни у вас в семье?|Fragen Sie nach Krankheiten bei den Eltern und Geschwistern.|Узнайте о наследственных болезнях в семье пациента.|Gibt es Kinder in Ihrer Familie?|спрашивает про детей, а не про болезни|Gibt es Krankheiten in deiner Familie?|на «ты»",
      "B1|s|Rauchen Sie?|Вы курите?|Fragen Sie, ob der Patient Raucher ist.|Узнайте, курит ли пациент.|Rauchst du?|на «ты»|Rauchen Sie hier bitte nicht!|просьба не курить, а не вопрос",
      "B1|s|Trinken Sie Alkohol?|Вы пьёте алкоголь?|Fragen Sie nach dem Alkoholkonsum des Patienten.|Узнайте, употребляет ли пациент алкоголь.|Trinken Sie genug Wasser?|спрашивает про воду, а не про алкоголь|Trinkst du Alkohol?|на «ты»",
      "B1|s|Wann haben Sie zuletzt etwas gegessen?|Когда вы в последний раз ели?|Vor einer Untersuchung: Fragen Sie, wann der Patient die letzte Mahlzeit hatte.|Перед обследованием узнайте, когда пациент ел в последний раз.|Was haben Sie zuletzt gegessen?|спрашивает «что», а не «когда»|Wann hast du zuletzt was gegessen?|на «ты»",
      "B2|s|Haben Sie Probleme beim Wasserlassen?|Есть ли у вас проблемы с мочеиспусканием?|Fragen Sie, ob der Patient Probleme beim Urinieren hat.|Узнайте, нет ли у пациента проблем с мочеиспусканием.|Haben Sie Probleme beim Schlafen?|спрашивает про сон|Hast du Probleme beim Wasserlassen?|на «ты»",
      "B2|s|Wann hatten Sie zuletzt Stuhlgang?|Когда у вас в последний раз был стул?|Fragen Sie nach dem letzten Stuhlgang.|Узнайте, когда у пациента в последний раз был стул.|Wann haben Sie zuletzt geduscht?|спрашивает про душ|Wann hattest du zuletzt Stuhlgang?|на «ты»",
      "B1|s|Schlafen Sie gut?|Вы хорошо спите?|Fragen Sie, ob der Patient Schlafprobleme hat.|Узнайте, нет ли у пациента проблем со сном.|Schläfst du gut?|на «ты»|Schlafen Sie jetzt!|приказ «спите!», а не вопрос",
      "B1|s|Haben Sie in letzter Zeit abgenommen?|Вы в последнее время похудели?|Fragen Sie, ob der Patient in letzter Zeit Gewicht verloren hat.|Узнайте, не потерял ли пациент вес.|Haben Sie in letzter Zeit zugenommen?|спрашивает, не поправился ли пациент|Hast du in letzter Zeit abgenommen?|на «ты»",
      "B1|s|Sind Sie schwanger?|Вы беременны?|Vor dem Röntgen müssen Sie wissen, ob die Patientin ein Kind erwartet.|Перед рентгеном нужно узнать у пациентки, не беременна ли она.|Bist du schwanger?|на «ты»|Sind Sie verheiratet?|спрашивает, замужем ли пациентка",
      "B1|s|Wie viel wiegen Sie?|Сколько вы весите?|Für ein Medikament brauchen Sie das Körpergewicht des Patienten.|Для дозировки лекарства узнайте вес пациента.|Wie groß sind Sie?|спрашивает рост, а не вес|Wie viel wiegst du?|на «ты»",
      "B2|s|Sind Sie gegen Tetanus geimpft?|У вас есть прививка от столбняка?|Ein Patient hat sich an einem rostigen Nagel verletzt. Fragen Sie nach der Tetanusimpfung.|Пациент поранил руку ржавым гвоздём. Узнайте, есть ли у него прививка от столбняка.|Sind Sie gegen Tetanus allergisch?|спрашивает об аллергии, а не о прививке|Bist du gegen Tetanus geimpft?|на «ты»",
      "B1|s|Haben Sie sich den Kopf angeschlagen?|Вы ударились головой?|Ein Patient ist gestürzt. Fragen Sie, ob er mit dem Kopf aufgeschlagen ist.|Пациент упал. Узнайте, не ударился ли он головой.|Haben Sie sich die Haare geschnitten?|спрашивает про стрижку|Hast du dir den Kopf angeschlagen?|на «ты»",
      "B1|s|Leben Sie allein?|Вы живёте один (одна)?|Vor der Entlassung: Fragen Sie, ob jemand zu Hause helfen kann.|Перед выпиской узнайте, кто может помочь пациенту дома.|Leben Sie in Wien?|спрашивает о городе, а не о том, кто живёт рядом|Lebst du allein?|на «ты»",
      "B2|s|Wen sollen wir im Notfall anrufen?|Кому нам позвонить в экстренном случае?|Bei der Aufnahme brauchen Sie die Telefonnummer eines Angehörigen für den Notfall.|При поступлении узнайте контакт родственника на случай экстренной ситуации.|Wann sollen wir im Notfall anrufen?|спрашивает «когда», а не «кому»|Wen soll ich im Notfall für dich anrufen?|на «ты»"
    ],
    untersuchung: [
      "B1|s|Bitte machen Sie den Oberkörper frei.|Пожалуйста, разденьтесь до пояса.|Vor dem Abhören der Lunge muss der Patient Hemd und Pullover ausziehen.|Перед осмотром лёгких пациенту нужно снять одежду сверху.|Mach bitte den Oberkörper frei.|на «ты»|Bitte machen Sie den Unterkörper frei.|раздеться снизу, а не до пояса",
      "B1|s|Atmen Sie bitte tief ein.|Пожалуйста, глубоко вдохните.|Sie hören die Lunge ab. Bitten Sie den Patienten, tief einzuatmen.|Вы слушаете лёгкие. Попросите пациента глубоко вдохнуть.|Atmen Sie bitte tief aus.|выдох, а не вдох|Atme tief ein!|на «ты» и как приказ",
      "B1|s|Halten Sie bitte kurz die Luft an.|Пожалуйста, ненадолго задержите дыхание.|Beim Lungenröntgen darf der Patient kurz nicht atmen.|На рентгене лёгких пациент должен на секунду не дышать.|Halt mal die Luft an!|на «ты»|Halten Sie bitte kurz die Hand an.|бессмыслица: «придержите руку»",
      "B1|s|Und jetzt bitte ausatmen.|А теперь, пожалуйста, выдохните.|Der Patient hat tief eingeatmet. Jetzt soll er die Luft herauslassen.|Пациент сделал глубокий вдох. Попросите его выдохнуть.|Und jetzt bitte einatmen.|вдох, а не выдох|Jetzt ausatmen, los!|без «bitte» и грубо",
      "B1|s|Legen Sie sich bitte auf den Rücken.|Лягте, пожалуйста, на спину.|Für die Untersuchung des Bauches muss der Patient auf dem Rücken liegen.|Для осмотра живота пациенту нужно лечь на спину.|Legen Sie sich bitte auf den Bauch.|на живот, а не на спину|Leg dich auf den Rücken!|на «ты» и как приказ",
      "B1|s|Drehen Sie sich bitte auf die Seite.|Повернитесь, пожалуйста, на бок.|Sie wollen den Rücken eines bettlägerigen Patienten ansehen. Er soll sich zur Seite drehen.|Вы осматриваете спину лежачего пациента. Попросите его повернуться на бок.|Dreh dich auf die Seite!|на «ты»|Drehen Sie bitte das Licht aus.|просит выключить свет",
      "B1|s|Setzen Sie sich bitte auf die Liege.|Садитесь, пожалуйста, на кушетку.|Der Patient kommt ins Untersuchungszimmer. Bieten Sie ihm einen Platz auf der Liege an.|Пациент вошёл в кабинет осмотра. Предложите ему сесть на кушетку.|Setzen Sie sich bitte auf den Boden.|на пол, а не на кушетку|Setz dich auf die Liege!|на «ты»",
      "B1|s|Stehen Sie bitte langsam auf.|Вставайте, пожалуйста, медленно.|Der Patient hat lange gelegen. Er soll nicht zu schnell aufstehen.|Пациент долго лежал. Попросите его вставать медленно.|Stehen Sie bitte schnell auf.|быстро — может закружиться голова|Steh langsam auf!|на «ты»",
      "B1|s|Öffnen Sie bitte den Mund.|Откройте, пожалуйста, рот.|Sie wollen dem Patienten in den Hals schauen.|Вы осматриваете горло.|Schließen Sie bitte den Mund.|закрыть, а не открыть|Mach den Mund auf!|на «ты» и грубо",
      "B1|s|Strecken Sie bitte die Zunge heraus.|Высуньте, пожалуйста, язык.|Sie untersuchen den Hals. Der Patient soll die Zunge zeigen.|Вы осматриваете горло. Попросите пациента высунуть язык.|Zeigen Sie mir bitte die Zähne.|зубы, а не язык|Streck die Zunge raus!|на «ты»",
      "B1|s|Schauen Sie bitte nach oben.|Посмотрите, пожалуйста, вверх.|Sie untersuchen die Augen. Der Patient soll nach oben blicken.|Вы осматриваете глаза. Попросите пациента посмотреть вверх.|Schauen Sie bitte nach unten.|вниз, а не вверх|Schau nach oben!|на «ты»",
      "B2|s|Folgen Sie bitte mit den Augen meinem Finger.|Следите, пожалуйста, глазами за моим пальцем.|Sie prüfen die Augenbewegungen des Patienten.|Вы проверяете движения глаз.|Folgen Sie bitte mit dem Finger meinen Augen.|слова перепутаны — смысл другой|Folg meinem Finger!|на «ты»",
      "B1|s|Drücken Sie bitte fest meine Hände.|Сожмите, пожалуйста, крепко мои руки.|Sie prüfen die Kraft in den Händen.|Вы проверяете силу в руках.|Waschen Sie bitte Ihre Hände.|просит помыть руки|Drück meine Hände!|на «ты»",
      "B1|s|Tut das weh, wenn ich hier drücke?|Больно, когда я здесь нажимаю?|Sie tasten den Bauch des Patienten ab.|Вы прощупываете живот пациента.|Ist das angenehm, wenn ich hier drücke?|спрашивает, приятно ли — неуместно|Tut das weh, wenn du hier drückst?|на «ты» и «когда ты нажимаешь»",
      "B1|s|Sagen Sie mir bitte, wenn es wehtut.|Скажите мне, пожалуйста, если будет больно.|Vor der Untersuchung: Der Patient soll sich melden, wenn er Schmerzen hat.|Перед осмотром попросите пациента сказать, если станет больно.|Sagen Sie mir bitte, wenn Sie Hunger haben.|про голод, а не про боль|Sag Bescheid, wenn's wehtut.|на «ты»",
      "B1|s|Bitte entspannen Sie sich.|Пожалуйста, расслабьтесь.|Der Patient ist bei der Untersuchung des Bauches ganz angespannt.|Пациент напряжён во время осмотра живота.|Bitte spannen Sie den Bauch an.|напрячь живот — наоборот|Entspann dich mal!|на «ты»",
      "B1|s|Ich messe jetzt Ihren Blutdruck.|Сейчас я измерю ваше давление.|Sie wollen den Blutdruck messen. Sagen Sie es dem Patienten vorher.|Предупредите пациента перед измерением давления.|Ich messe jetzt Ihren Blutzucker.|сахар крови, а не давление|Ich mess jetzt deinen Blutdruck.|на «ты»",
      "B1|s|Bitte machen Sie den Arm frei.|Пожалуйста, освободите руку от одежды.|Der Ärmel stört beim Blutdruckmessen.|Для измерения давления мешает рукав.|Bitte machen Sie das Bein frei.|ногу, а не руку|Mach den Arm frei!|на «ты»",
      "B1|s|Ich nehme Ihnen jetzt Blut ab.|Сейчас я возьму у вас кровь.|Sie wollen Blut abnehmen. Sagen Sie es dem Patienten vorher.|Предупредите пациента о заборе крови.|Ich gebe Ihnen jetzt Blut.|переливание, а не забор крови|Ich nehm dir jetzt Blut ab.|на «ты»",
      "B1|s|Jetzt gibt es einen kleinen Stich.|Сейчас будет небольшой укол.|Gleich kommt die Nadel. Bereiten Sie den Patienten darauf vor.|Предупредите пациента перед уколом.|Jetzt tut es sehr lange weh.|«будет долго больно» — пугает пациента|Gleich sticht's, halt still!|на «ты» и грубо",
      "B1|s|Machen Sie bitte eine Faust.|Сожмите, пожалуйста, кулак.|Vor der Blutabnahme aus der Vene soll der Patient die Finger fest schließen.|Перед забором крови из вены попросите сжать кулак.|Öffnen Sie bitte die Hand.|раскрыть ладонь — наоборот|Mach eine Faust!|на «ты»",
      "B1|s|Bitte drücken Sie hier kurz drauf.|Пожалуйста, прижмите здесь ненадолго.|Nach der Blutabnahme soll der Patient auf den Tupfer drücken.|После забора крови пациент должен прижать ватку.|Bitte kratzen Sie hier kurz.|почесать, а не прижать|Drück da drauf!|на «ты»",
      "B1|s|Ich höre jetzt Ihr Herz ab.|Сейчас я послушаю ваше сердце.|Sie wollen das Herz mit dem Stethoskop abhören. Sagen Sie es vorher.|Предупредите пациента, что будете слушать сердце.|Ich höre jetzt Ihre Musik.|бессмыслица: «послушаю вашу музыку»|Ich hör jetzt dein Herz ab.|на «ты»",
      "B1|s|Husten Sie bitte einmal.|Покашляйте, пожалуйста, один раз.|Sie hören die Lunge ab. Bitten Sie den Patienten zu husten.|Вы слушаете лёгкие. Попросите пациента покашлять.|Niesen Sie bitte einmal.|чихнуть, а не покашлять|Huste mal!|на «ты»",
      "B1|s|Bitte ziehen Sie die Schuhe aus.|Снимите, пожалуйста, обувь.|Vor dem Wiegen muss der Patient die Schuhe ausziehen.|Перед взвешиванием пациент должен снять обувь.|Bitte ziehen Sie die Schuhe an.|надеть, а не снять|Zieh die Schuhe aus!|на «ты»",
      "B1|s|Stellen Sie sich bitte auf die Waage.|Встаньте, пожалуйста, на весы.|Sie müssen den Patienten wiegen.|Нужно взвесить пациента.|Setzen Sie sich bitte auf die Waage.|сесть, а не встать|Stell dich auf die Waage!|на «ты»",
      "B1|s|Können Sie das Bein heben?|Вы можете поднять ногу?|Sie prüfen, ob der Patient das Bein bewegen kann.|Вы проверяете подвижность ноги.|Können Sie das Bein beugen?|согнуть, а не поднять|Kannst du das Bein heben?|на «ты»",
      "B1|s|Beugen Sie bitte das Knie.|Согните, пожалуйста, колено.|Sie untersuchen das Knie des Patienten.|Вы осматриваете колено пациента.|Strecken Sie bitte das Knie.|разогнуть, а не согнуть|Beug das Knie!|на «ты»",
      "B1|s|Können Sie die Zehen bewegen?|Вы можете пошевелить пальцами ног?|Nach einer Verletzung am Fuß prüfen Sie die Beweglichkeit.|После травмы ноги вы проверяете движение.|Können Sie die Finger bewegen?|пальцы рук, а не ног|Kannst du die Zehen bewegen?|на «ты»",
      "B1|s|Spüren Sie das?|Вы это чувствуете?|Sie prüfen das Gefühl auf der Haut.|Вы проверяете чувствительность кожи.|Sehen Sie das?|«видите», а не «чувствуете»|Spürst du das?|на «ты»",
      "B1|s|Schließen Sie bitte die Augen.|Закройте, пожалуйста, глаза.|Für einen Gleichgewichtstest soll der Patient die Augen zumachen.|Для проверки равновесия пациент должен закрыть глаза.|Öffnen Sie bitte die Augen.|открыть, а не закрыть|Mach die Augen zu!|на «ты»",
      "B1|s|Ich schaue mir jetzt Ihre Wunde an.|Сейчас я посмотрю вашу рану.|Sie wollen sich die Wunde ansehen. Sagen Sie es dem Patienten vorher.|Предупредите пациента, что посмотрите рану.|Ich schaue mir jetzt Ihre Wohnung an.|квартиру, а не рану|Ich schau mir jetzt deine Wunde an.|на «ты»",
      "B1|s|Ich messe jetzt Ihr Fieber.|Сейчас я измерю вам температуру.|Sie wollen die Temperatur messen. Sagen Sie es dem Patienten vorher.|Предупредите пациента перед измерением температуры.|Ich messe jetzt Ihren Puls.|пульс, а не температуру|Ich mess jetzt dein Fieber.|на «ты»",
      "B1|s|Bitte bleiben Sie liegen.|Пожалуйста, оставайтесь лежать.|Der Patient will nach dem Eingriff aufstehen, aber er darf noch nicht.|Пациент хочет встать после процедуры, но ещё нельзя.|Bitte bleiben Sie stehen.|стоять, а не лежать|Bleib liegen!|на «ты»",
      "B1|s|Sie können sich wieder anziehen.|Можете снова одеться.|Die Untersuchung ist zu Ende. Der Patient darf seine Kleidung wieder anziehen.|Осмотр закончен. Скажите пациенту, что можно одеться.|Sie können sich wieder ausziehen.|раздеться, а не одеться|Du kannst dich wieder anziehen.|на «ты»",
      "B1|s|Wir machen jetzt ein EKG.|Сейчас мы сделаем ЭКГ.|Gleich wird ein EKG geschrieben. Informieren Sie den Patienten.|Предупредите пациента, что сейчас будет ЭКГ.|Wir machen jetzt ein Foto.|фото, а не ЭКГ|Wir machen jetzt Pause.|перерыв, а не ЭКГ",
      "B1|s|Sie bekommen gleich eine Infusion.|Сейчас вам поставят капельницу.|Gleich hängen Sie eine Infusion an. Informieren Sie den Patienten.|Предупредите пациента о капельнице.|Sie bekommen gleich eine Rechnung.|счёт, а не капельница|Du kriegst gleich eine Infusion.|на «ты»",
      "B1|s|Ich untersuche jetzt Ihren Bauch.|Сейчас я осмотрю ваш живот.|Sie wollen den Bauch untersuchen. Sagen Sie es dem Patienten vorher.|Предупредите пациента, что будете осматривать живот.|Ich untersuche jetzt Ihren Rücken.|спину, а не живот|Ich untersuch jetzt deinen Bauch.|на «ты»",
      "B1|s|Haben Sie noch Fragen zur Untersuchung?|У вас есть вопросы по обследованию?|Vor der Untersuchung: Fragen Sie, ob der Patient noch etwas wissen möchte.|Перед обследованием спросите, есть ли у пациента вопросы.|Hast du noch Fragen?|на «ты»|Haben Sie noch Hunger nach der Untersuchung?|про голод, а не про вопросы",
      "B2|s|Bitte essen und trinken Sie ab Mitternacht nichts mehr.|Пожалуйста, с полуночи больше ничего не ешьте и не пейте.|Morgen früh hat der Patient eine Untersuchung auf nüchternen Magen. Informieren Sie ihn am Abend.|Утром у пациента обследование натощак. Предупредите его вечером.|Bitte essen Sie ab Mitternacht etwas mehr.|«ешьте больше» — наоборот|Iss ab Mitternacht nichts mehr!|на «ты»"
    ],
    fachsprache: [
      "B2|t|die Hypertonie|der hohe Blutdruck|гипертония — высокое давление|Die Patientin hat eine bekannte Hypertonie.|У пациентки известная гипертония.|Sie haben einen hohen Blutdruck.|У вас высокое давление.",
      "B2|t|die Hypotonie|der niedrige Blutdruck|гипотония — низкое давление|Nach dem Aufstehen zeigt er eine Hypotonie.|После вставания у него гипотония.|Ihr Blutdruck ist zu niedrig, bitte bleiben Sie noch sitzen.|У вас слишком низкое давление, пожалуйста, посидите ещё.",
      "B2|t|die Tachykardie|der schnelle Herzschlag|тахикардия — учащённое сердцебиение|Im EKG sieht man eine Tachykardie.|На ЭКГ видна тахикардия.|Ihr Herz schlägt sehr schnell.|Ваше сердце бьётся очень быстро.",
      "B2|t|die Bradykardie|der langsame Herzschlag|брадикардия — редкий пульс|Unter dem Medikament kommt es zu einer Bradykardie.|На фоне лекарства возникает брадикардия.|Ihr Herz schlägt zu langsam.|Ваше сердце бьётся слишком медленно.",
      "B2|t|der Myokardinfarkt|der Herzinfarkt|инфаркт миокарда|Vor zwei Jahren hatte er einen Myokardinfarkt.|Два года назад у него был инфаркт миокарда.|Hatten Sie schon einmal einen Herzinfarkt?|У вас уже был инфаркт?",
      "B2|t|der Apoplex|der Schlaganfall|инсульт|Die Patientin kommt mit Verdacht auf Apoplex.|Пациентку привезли с подозрением на инсульт.|Wir prüfen, ob Sie einen Schlaganfall hatten.|Мы проверяем, не было ли у вас инсульта.",
      "B2|t|der Diabetes mellitus|die Zuckerkrankheit|сахарный диабет|Bekannt ist ein Diabetes mellitus Typ 2.|Известен сахарный диабет 2 типа.|Wegen der Zuckerkrankheit messen wir Ihren Blutzucker.|Из-за диабета мы измеряем вам сахар в крови.",
      "B2|t|die Hyperglykämie|der hohe Blutzucker|гипергликемия — высокий сахар|Nach dem Essen zeigt sie eine Hyperglykämie.|После еды у неё гипергликемия.|Ihr Blutzucker ist zu hoch.|У вас слишком высокий сахар.",
      "B2|t|die Hypoglykämie|der Unterzucker|гипогликемия — низкий сахар|Zittern und Schwitzen können Zeichen einer Hypoglykämie sein.|Дрожь и пот могут быть признаками гипогликемии.|Sie haben Unterzucker, bitte trinken Sie diesen Saft.|У вас низкий сахар, пожалуйста, выпейте этот сок.",
      "B2|t|die Dyspnoe|die Atemnot|одышка|Bei Belastung hat der Patient Dyspnoe.|При нагрузке у пациента одышка.|Bekommen Sie schlecht Luft?|Вам тяжело дышать?",
      "B2|t|die Pneumonie|die Lungenentzündung|пневмония — воспаление лёгких|Das Röntgen bestätigt eine Pneumonie.|Рентген подтверждает пневмонию.|Sie haben eine Lungenentzündung.|У вас воспаление лёгких.",
      "B2|t|der Pruritus|der Juckreiz|зуд|Der Patient klagt über starken Pruritus.|Пациент жалуется на сильный зуд.|Juckt die Haut sehr?|Кожа сильно чешется?",
      "B2|t|die Emesis|das Erbrechen|рвота|In der Nacht kam es zweimal zu Emesis.|Ночью дважды была рвота.|Mussten Sie heute erbrechen?|Вас сегодня рвало?",
      "B2|t|die Nausea|die Übelkeit|тошнота|Nach der Narkose hat sie Nausea.|После наркоза у неё тошнота.|Ist Ihnen schlecht?|Вас тошнит?",
      "B2|t|die Diarrhö|der Durchfall|диарея — понос|Seit drei Tagen besteht eine Diarrhö.|Уже три дня диарея.|Haben Sie Durchfall?|У вас понос?",
      "B2|t|die Obstipation|die Verstopfung|запор|Wegen Obstipation bekommt er ein Abführmittel.|Из-за запора ему дают слабительное.|Haben Sie Verstopfung?|У вас запор?",
      "B2|t|die Miktion|das Wasserlassen|мочеиспускание|Die Miktion ist schmerzhaft.|Мочеиспускание болезненное.|Tut das Wasserlassen weh?|Больно мочиться?",
      "B2|t|die Defäkation|der Stuhlgang|дефекация — стул|Die letzte Defäkation war vor drei Tagen.|Последняя дефекация была три дня назад.|Wann waren Sie zuletzt auf der Toilette, um Stuhl abzusetzen?|Когда у вас последний раз был стул?",
      "B2|t|die Harninkontinenz|die Blasenschwäche|недержание мочи|Wegen Harninkontinenz trägt sie Einlagen.|Из-за недержания мочи она носит прокладки.|Können Sie den Urin gut halten?|Вы хорошо удерживаете мочу?",
      "B2|t|das Ödem|die Wassereinlagerung|отёк|An beiden Beinen sind Ödeme sichtbar.|На обеих ногах видны отёки.|In Ihren Beinen sammelt sich Wasser.|В ваших ногах задерживается вода.",
      "B2|t|das Hämatom|der blaue Fleck|гематома — синяк|Nach dem Sturz hat er ein Hämatom an der Hüfte.|После падения у него гематома на бедре.|Sie haben einen blauen Fleck an der Hüfte.|У вас синяк на бедре.",
      "B1|t|die Fraktur|der Knochenbruch|перелом|Das Röntgen zeigt eine Fraktur des Unterarms.|Рентген показывает перелом предплечья.|Ihr Arm ist gebrochen.|У вас сломана рука.",
      "B2|t|die Kontusion|die Prellung|ушиб|Es handelt sich nur um eine Kontusion.|Это всего лишь ушиб.|Es ist nichts gebrochen, nur geprellt.|Ничего не сломано, просто ушиб.",
      "B2|t|die Distorsion|die Verstauchung|растяжение связок|Diagnose: Distorsion des Sprunggelenks.|Диагноз: растяжение связок голеностопа.|Sie haben sich den Fuß verstaucht.|Вы подвернули ногу.",
      "B2|t|das Exanthem|der Hautausschlag|сыпь (экзантема)|Am Rumpf zeigt sich ein Exanthem.|На туловище видна сыпь.|Haben Sie den Ausschlag schon länger?|Сыпь у вас уже давно?",
      "B2|t|der Dekubitus|das Druckgeschwür|пролежень|Am Steiß hat sich ein Dekubitus gebildet.|На крестце образовался пролежень.|Wir drehen Sie regelmäßig, damit Sie sich nicht wundliegen.|Мы регулярно поворачиваем вас, чтобы не было пролежней.",
      "B2|t|die Thrombose|das Blutgerinnsel|тромбоз — тромб|Die Spritze schützt vor einer Thrombose.|Укол защищает от тромбоза.|Die Spritze schützt vor einem Blutgerinnsel im Bein.|Укол защищает от тромба в ноге.",
      "B2|t|die Anämie|die Blutarmut|анемия — малокровие|Im Labor zeigt sich eine Anämie.|Анализы показывают анемию.|Sie haben zu wenig rote Blutkörperchen.|У вас слишком мало красных кровяных телец.",
      "B2|t|die Zephalgie|die Kopfschmerzen|цефалгия — головная боль|Die Patientin klagt über Zephalgie.|Пациентка жалуется на головную боль.|Haben Sie Kopfschmerzen?|У вас болит голова?",
      "B2|t|die Vertigo|der Schwindel|головокружение|Beim Aufstehen tritt Vertigo auf.|При вставании возникает головокружение.|Ist Ihnen schwindlig?|У вас кружится голова?",
      "B2|t|die Synkope|die Ohnmacht|обморок|Er wurde nach einer Synkope gebracht.|Его привезли после обморока.|Sind Sie ohnmächtig geworden?|Вы теряли сознание?",
      "B2|t|febril|mit Fieber|с температурой (лихорадящий)|Die Patientin ist seit gestern febril.|У пациентки со вчерашнего дня температура.|Sie haben Fieber.|У вас температура.",
      "B2|t|afebril|ohne Fieber|без температуры|Heute ist der Patient afebril.|Сегодня у пациента нет температуры.|Sie haben kein Fieber mehr.|У вас больше нет температуры.",
      "B1|t|die Infusion|der Tropf|инфузия — капельница|Die Infusion läuft noch eine Stunde.|Капельница будет идти ещё час.|Der Tropf ist gleich fertig.|Капельница скоро закончится.",
      "B1|t|die Injektion|die Spritze|инъекция — укол|Die Injektion erfolgt in den Oberarm.|Инъекцию делают в плечо.|Sie bekommen eine Spritze in den Oberarm.|Вам сделают укол в плечо.",
      "B2|t|intravenös|in die Vene|внутривенно|Das Medikament wird intravenös gegeben.|Лекарство вводят внутривенно.|Das Medikament bekommen Sie direkt in die Vene.|Лекарство вам введут прямо в вену.",
      "B2|t|subkutan|unter die Haut|подкожно|Die Spritze wird subkutan in den Bauch gegeben.|Укол делают подкожно в живот.|Die Spritze kommt nur unter die Haut am Bauch.|Укол делают только под кожу на животе.",
      "B2|t|intramuskulär|in den Muskel|внутримышечно|Die Impfung wird intramuskulär verabreicht.|Прививку делают внутримышечно.|Die Impfung geht in den Muskel am Oberarm.|Прививку делают в мышцу плеча.",
      "B2|t|peroral|über den Mund|перорально — через рот|Das Medikament wird peroral eingenommen.|Лекарство принимают перорально.|Diese Tablette schlucken Sie bitte mit Wasser.|Эту таблетку, пожалуйста, проглотите с водой.",
      "B2|t|die Anamnese|die Krankengeschichte|анамнез — история болезни|Bei der Aufnahme erheben wir die Anamnese.|При поступлении мы собираем анамнез.|Ich stelle Ihnen ein paar Fragen zu Ihrer Krankengeschichte.|Я задам вам несколько вопросов о вашей истории болезни.",
      "B2|t|die Sonographie|der Ultraschall|сонография — УЗИ|Morgen ist eine Sonographie des Bauches geplant.|На завтра запланировано УЗИ живота.|Morgen machen wir einen Ultraschall vom Bauch.|Завтра сделаем УЗИ живота.",
      "B2|t|die Gastroskopie|die Magenspiegelung|гастроскопия|Für die Gastroskopie muss sie nüchtern sein.|Для гастроскопии она должна быть натощак.|Vor der Magenspiegelung dürfen Sie nichts essen.|Перед гастроскопией вам нельзя ничего есть.",
      "B2|t|die Koloskopie|die Darmspiegelung|колоноскопия|Vor der Koloskopie wird der Darm gereinigt.|Перед колоноскопией очищают кишечник.|Vor der Darmspiegelung trinken Sie eine Lösung zum Abführen.|Перед колоноскопией вы выпьете раствор для очищения кишечника.",
      "B2|t|die Mobilisation|das Aufstehen mit Hilfe|мобилизация — поднять пациента|Nach der Operation beginnt die Mobilisation am ersten Tag.|После операции мобилизация начинается в первый день.|Heute stehen wir zusammen auf und gehen ein paar Schritte.|Сегодня мы вместе встанем и пройдём несколько шагов.",
      "B2|t|die Prophylaxe|die Vorbeugung|профилактика|Zur Prophylaxe trägt er Kompressionsstrümpfe.|Для профилактики он носит компрессионные чулки.|Die Strümpfe sind zur Vorbeugung gegen Blutgerinnsel.|Чулки нужны для профилактики тромбов.",
      "B2|t|das Analgetikum|das Schmerzmittel|анальгетик — обезболивающее|Sie bekommt bei Bedarf ein Analgetikum.|При необходимости ей дают обезболивающее.|Möchten Sie ein Schmerzmittel?|Хотите обезболивающее?",
      "B2|t|das Antipyretikum|das fiebersenkende Mittel|жаропонижающее|Bei Fieber bekommt er ein Antipyretikum.|При температуре ему дают жаропонижающее.|Gegen das Fieber bekommen Sie eine Tablette.|От температуры вам дадут таблетку.",
      "B2|t|das Sedativum|das Beruhigungsmittel|седативное — успокоительное|Vor der Untersuchung bekommt sie ein Sedativum.|Перед обследованием ей дают успокоительное.|Sie bekommen etwas zur Beruhigung.|Вам дадут что-нибудь успокоительное.",
      "B2|t|das Diuretikum|die Entwässerungstablette|диуретик — мочегонное|Wegen der Ödeme bekommt er ein Diuretikum.|Из-за отёков ему дают мочегонное.|Die Tablette holt das Wasser aus den Beinen.|Таблетка выводит воду из ног.",
      "B2|t|das Laxans|das Abführmittel|слабительное|Bei Obstipation wird ein Laxans gegeben.|При запоре дают слабительное.|Gegen die Verstopfung bekommen Sie ein Abführmittel.|От запора вам дадут слабительное.",
      "B2|t|die Exsikkose|die Austrocknung|эксикоз — обезвоживание|Die alte Dame kommt mit einer Exsikkose.|Пожилую женщину привезли с обезвоживанием.|Sie haben zu wenig getrunken, bitte trinken Sie mehr.|Вы выпили слишком мало, пожалуйста, пейте больше.",
      "B2|t|die Aspiration|das Verschlucken|аспирация — попадание в дыхательные пути|Beim Essen besteht die Gefahr einer Aspiration.|Во время еды есть риск аспирации.|Bitte essen Sie langsam, damit Sie sich nicht verschlucken.|Пожалуйста, ешьте медленно, чтобы не поперхнуться.",
      "B2|t|die Dysphagie|die Schluckstörung|дисфагия — нарушение глотания|Wegen Dysphagie bekommt er pürierte Kost.|Из-за дисфагии ему дают протёртую пищу.|Haben Sie Probleme beim Schlucken?|Вам трудно глотать?",
      "B2|t|die Zyanose|die Blaufärbung der Haut|цианоз — синюшность|An den Lippen zeigt sich eine Zyanose.|На губах виден цианоз.|Ihre Lippen sind blau, ich gebe Ihnen Sauerstoff.|У вас синие губы, я дам вам кислород.",
      "B2|t|die Sepsis|die Blutvergiftung|сепсис — заражение крови|Wegen einer Sepsis kommt der Patient auf die Intensivstation.|Из-за сепсиса пациента переводят в реанимацию.|Sie haben eine schwere Infektion im Blut.|У вас тяжёлая инфекция крови.",
      "B2|t|die Arthrose|der Gelenkverschleiß|артроз — износ сустава|Sie hat eine Arthrose im Knie.|У неё артроз колена.|Das Knie ist abgenützt, deshalb tut es weh.|Колено изношено, поэтому оно болит.",
      "B2|t|die Adipositas|das Übergewicht|ожирение|Bei Adipositas steigt das Risiko für Diabetes.|При ожирении растёт риск диабета.|Ihr Gewicht belastet Ihre Knie.|Ваш вес нагружает колени.",
      "B2|t|die Palpation|das Abtasten|пальпация — прощупывание|Bei der Palpation ist der Bauch weich.|При пальпации живот мягкий.|Ich taste vorsichtig, sagen Sie bitte, wenn es wehtut.|Я осторожно прощупаю, скажите, пожалуйста, если будет больно.",
      "B2|t|die Auskultation|das Abhören|аускультация — выслушивание|Bei der Auskultation hört man Rasselgeräusche.|При аускультации слышны хрипы.|Ich höre jetzt Ihre Lunge ab.|Сейчас я послушаю ваши лёгкие.",
      "B2|t|die Zystitis|die Blasenentzündung|цистит — воспаление мочевого пузыря|Die Patientin hat eine Zystitis.|У пациентки цистит.|Sie haben eine Blasenentzündung, bitte trinken Sie viel.|У вас воспаление мочевого пузыря, пожалуйста, пейте много."
    ]
  };

  var KIND = { v: 'verb', a: 'adj', p: 'phrase', s: 'phrase', t: 'noun' };

  function slug(s) {
    return s.toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }

  /** Card id from its German text; long phrases keep their first words only. */
  function idOf(de) {
    var s = slug(de);
    if (s.length > 44) s = s.slice(0, 44).replace(/_[^_]*$/, '');
    return 'm_' + s;
  }

  function splitArticle(text) {
    var m = /^(der|die|das) (.+)$/.exec(text);
    return m ? { article: m[1], de: m[2] } : { article: '', de: text };
  }

  function extras(text) {
    var out = {};
    (text || '').split(';').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) out[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
    });
    return out;
  }

  function build() {
    var cards = [], seen = {};
    DECKS.forEach(function (d) {
      (RAW[d.id] || []).forEach(function (line) {
        var f = line.split('|'), kind = f[1], c;
        if (kind === 's') {
          c = { de: f[2], article: '', ru: f[3], situation: f[4], situationRu: f[5], wrong: [[f[6], f[7]], [f[8], f[9]]], type: 'situation' };
          Object.assign(c, extras(f[10]));
        } else if (kind === 't') {
          var term = splitArticle(f[2]);
          c = { de: term.de, article: term.article, alltag: f[3], ru: f[4], exDe: f[5] || '', exRu: f[6] || '',
            alEx: f[7] || '', alExRu: f[8] || '', type: 'term' };
          if (!term.article) c.pos = /^[a-zäöüß]/.test(term.de) ? 'adj' : 'noun';
          Object.assign(c, extras(f[9]));
        } else {
          var w = kind === 'n' || kind === 'np' ? splitArticle(f[2]) : { article: '', de: f[2] };
          c = { de: w.de, article: w.article, plural: f[3] || '', ru: f[4] || '', exDe: f[5] || '', exRu: f[6] || '',
            at: f[7] || '', type: kind === 'p' ? 'phrase' : 'word', plOnly: kind === 'np' };
          Object.assign(c, extras(f[8]));
        }
        c.pos = c.pos || (kind === 'n' || kind === 'np' ? 'noun' : KIND[kind]);
        c.plural = c.plural || '';
        c.exDe = c.exDe || '';
        c.exRu = c.exRu || '';
        c.at = c.at || '';
        c.level = f[0];
        c.topic = d.id;
        c.checked = false;
        var id = idOf(c.de);
        if (seen[id]) id += '_' + c.pos;
        seen[id] = true;
        c.id = id;
        cards.push(c);
      });
    });
    return cards;
  }

  /* Pictures in img/ (WebP, about 480 px): Servier Medical Art, CC BY 4.0, cropped and resized.
     name: { src: the original file on smart.servier.com, title: its title there } */
  var IMAGES = {
    herz: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Coeur_beau.png', title: 'coeur' },
    lunge: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/poumons_01.png', title: 'Poumons' },
    leber: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/foie.png', title: 'foie' },
    gallenblase: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/vesiculebil.png', title: 'Vésicule biliaire' },
    magen: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/estomac.png', title: 'estomac' },
    darm: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/intestins_01.png', title: 'intestins' },
    niere: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Rein_beau.png', title: 'Beau rein' },
    blase: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/vessie.png', title: 'Vessie' },
    gehirn: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Cerveau_beau.png', title: 'Cerveau beau' },
    pankreas: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/pancreas.png', title: 'pancréas' },
    schilddruese: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Thyroide_normale.png', title: 'Thyroïde normale' },
    zaehne: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Dents_adultes01.png', title: 'dents adultes' },
    knochen: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/femur_01.png', title: 'Fémur' },
    schaedel: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/crane_01.png', title: 'Crâne' },
    wirbelsaeule: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/colonne_01.png', title: 'Colonne vertébrale' },
    becken: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/bassin_01.png', title: 'Bassin' },
    gelenk: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/articulation_01.png', title: 'Articulation' },
    muskel: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/muscle_01.png', title: 'muscle' },
    zunge: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Langue.png', title: 'langue' }
  };

  var api = { TOPICS: DECKS, WORDS: build(), IMAGES: IMAGES, slug: slug, idOf: idOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WK_DATA = api;
})(this);
