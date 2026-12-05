/* Wortkarten Medizin: the medical decks (B1–B2) for nursing and medical staff in Austria.
   One line per card, fields split by "|":
     words    level|kind|word|plural|Russian|example DE|example RU|Austrian variant|extra
              kind: n = noun (starts with its article), np = plural-only noun, v = verb, a = adjective/adverb, p = phrase
     situation level|s|phrase|Russian|situation (DE)|situation (RU)|wrong 1|why wrong 1|wrong 2|why wrong 2|extra
     term pair level|t|term|word for the patient|Russian|example with the term|its Russian|patient sentence|its Russian|extra
     short     level|k|abbreviation|written out|Russian|example DE|example RU|extra (say=how it is read aloud)
     patients  level|u|what patients say|standard German|Russian|patient sentence|its Russian|extra (pos=verb/adj/phrase)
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
    { id: 'vitalwerte', de: 'Vitalwerte', ru: 'Витальные показатели', about: 'Давление, пульс, температура, сахар' },
    { id: 'medikamente', de: 'Medikamente', ru: 'Лекарства', about: 'Формы лекарств и как их принимать' },
    { id: 'pflege', de: 'Pflege', ru: 'Уход', about: 'Гигиена, положение, вспомогательные средства' },
    { id: 'station', de: 'Station und Dokumentation', ru: 'Отделение и документация', about: 'Смены, обход, поступление и выписка' },
    { id: 'notfall', de: 'Notfall', ru: 'Экстренные ситуации', about: 'Слова и фразы для неотложных случаев' },
    { id: 'fachsprache', de: 'Fachsprache und Alltag', ru: 'Термин ↔ простыми словами', about: 'Как говорят врачи и как сказать пациенту' },
    { id: 'oesterreich', de: 'Österreich', ru: 'Австрия', about: 'Слова австрийской системы здравоохранения' },
    { id: 'abkuerzungen', de: 'Abkürzungen', ru: 'Сокращения', about: 'Как пишут в документации и говорят на смене' },
    { id: 'umgangssprache', de: 'Wie Patienten reden', ru: 'Как говорят пациенты', about: 'Разговорные и австрийские слова, которые вы услышите' },
    { id: 'anatomie', de: 'Anatomie: Fachbegriffe', ru: 'Анатомия: термины', about: 'Латинские названия органов и как сказать пациенту' },
    { id: 'krankheiten', de: 'Krankheitsbilder', ru: 'Диагнозы', about: 'Диагнозы из выписок и как объяснить их пациенту' },
    { id: 'eingriffe', de: 'Diagnostik und Therapie', ru: 'Обследования и лечение', about: 'Исследования, операции и процедуры: термин и простыми словами' }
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
      "B1|n|das Herz|Herzen|сердце|Ich höre jetzt Ihr Herz ab.|Сейчас я послушаю ваше сердце.||img=herz;zone=o_herz",
      "B1|n|die Lunge|Lungen|лёгкие|Ich höre die Lunge ab, bitte tief einatmen.|Я послушаю лёгкие, пожалуйста, глубоко вдохните.||img=lunge;zone=o_lunge",
      "B1|n|die Leber|Lebern|печень|Die Leber ist vergrößert.|Печень увеличена.||img=leber;zone=o_leber",
      "B2|n|die Gallenblase|Gallenblasen|жёлчный пузырь|Morgen wird die Gallenblase entfernt.|Завтра удаляют жёлчный пузырь.||img=gallenblase;zone=o_gallenblase",
      "B1|n|der Magen|Mägen|желудок|Bitte kommen Sie mit leerem Magen.|Пожалуйста, приходите натощак.||img=magen;zone=o_magen",
      "B1|n|der Darm|Därme|кишечник|Vor der Untersuchung muss der Darm leer sein.|Перед обследованием кишечник должен быть пустым.||img=darm;zone=o_darm",
      "B1|n|die Niere|Nieren|почка|Die Nieren arbeiten nicht mehr richtig.|Почки больше не работают как следует.||img=niere;zone=o_niere",
      "B1|n|die Harnblase|Harnblasen|мочевой пузырь|Wir legen einen Katheter in die Harnblase.|Мы поставим катетер в мочевой пузырь.||img=blase;zone=o_blase",
      "B1|n|das Gehirn|Gehirne|головной мозг|Das CT zeigt das Gehirn.|КТ показывает головной мозг.||img=gehirn;zone=o_gehirn",
      "B2|n|die Bauchspeicheldrüse|Bauchspeicheldrüsen|поджелудочная железа|Die Bauchspeicheldrüse ist entzündet.|Поджелудочная железа воспалена.||img=pankreas;zone=o_pankreas",
      "B2|n|die Schilddrüse|Schilddrüsen|щитовидная железа|Ich taste jetzt Ihre Schilddrüse ab.|Сейчас я прощупаю вашу щитовидную железу.||img=schilddruese;zone=o_schilddruese",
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
      "B2|s|Wen sollen wir im Notfall anrufen?|Кому нам позвонить в экстренном случае?|Bei der Aufnahme brauchen Sie die Telefonnummer eines Angehörigen für den Notfall.|При поступлении узнайте контакт родственника на случай экстренной ситуации.|Wann sollen wir im Notfall anrufen?|спрашивает «когда», а не «кому»|Wen soll ich im Notfall für dich anrufen?|на «ты»",
      "B1|s|Haben Sie gut geschlafen?|Вы хорошо спали?|Am Morgen kommen Sie ins Zimmer. Fragen Sie nach der Nacht.|Утром вы заходите в палату. Спросите про ночь.|Hast du gut geschlafen?|на «ты»|Haben Sie gut gegessen?|это вопрос о еде, а не о сне"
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
    vitalwerte: [
      "B1|n|der Blutdruck||кровяное давление|Der Blutdruck ist heute etwas höher.|Давление сегодня немного выше.||",
      "B1|n|der Puls|Pulse|пульс|Der Puls ist regelmäßig.|Пульс ритмичный.||",
      "B1|n|die Temperatur|Temperaturen|температура|Die Temperatur ist wieder normal.|Температура снова нормальная.||",
      "B1|n|die Atmung||дыхание|Die Atmung ist ruhig und gleichmäßig.|Дыхание спокойное и ровное.||",
      "B2|n|die Atemfrequenz|Atemfrequenzen|частота дыхания|Ich zähle die Atemfrequenz eine Minute lang.|Я считаю частоту дыхания в течение минуты.||",
      "B2|n|die Sauerstoffsättigung||сатурация (насыщение крови кислородом)|Die Sauerstoffsättigung ist zu niedrig.|Сатурация слишком низкая.||",
      "B1|n|der Blutzucker||сахар в крови|Vor dem Essen messen wir den Blutzucker.|Перед едой мы измеряем сахар.||",
      "B1|n|das Gewicht|Gewichte|вес|Wir kontrollieren jeden Morgen das Gewicht.|Каждое утро мы проверяем вес.||",
      "B1|n|die Größe|Größen|рост|Ich brauche noch Ihre Größe und Ihr Gewicht.|Мне ещё нужны ваш рост и вес.||",
      "B2|n|das Bewusstsein||сознание|Der Patient ist bei Bewusstsein.|Пациент в сознании.||",
      "B2|n|die Ausscheidung|Ausscheidungen|выделения (моча и стул)|Wir dokumentieren die Ausscheidung genau.|Мы точно записываем выделения.||",
      "B2|n|die Flüssigkeitsbilanz|Flüssigkeitsbilanzen|водный баланс|Bei Herzschwäche führen wir eine Flüssigkeitsbilanz.|При сердечной недостаточности мы ведём водный баланс.||",
      "B1|n|das Blutdruckmessgerät|Blutdruckmessgeräte|тонометр|Das Blutdruckmessgerät liegt im Stationszimmer.|Тонометр лежит в сестринской.||img=blutdruckmessgeraet",
      "B1|n|das Fieberthermometer|Fieberthermometer|градусник|Bitte geben Sie mir das Fieberthermometer.|Пожалуйста, дайте мне градусник.||",
      "B2|n|das Blutzuckermessgerät|Blutzuckermessgeräte|глюкометр|Das Blutzuckermessgerät zeigt den Wert sofort.|Глюкометр сразу показывает значение.||img=blutzuckermessgeraet",
      "B2|n|die Stechhilfe|Stechhilfen|ручка для прокола пальца|Mit der Stechhilfe nehmen wir einen Tropfen Blut.|Ручкой для прокола мы берём каплю крови.||img=stechhilfe",
      "B1|n|die Waage|Waagen|весы|Die Waage steht im Bad.|Весы стоят в ванной.||img=waage",
      "B1|n|das Stethoskop|Stethoskope|стетоскоп|Die Ärztin hört mit dem Stethoskop die Lunge ab.|Врач слушает лёгкие стетоскопом.||img=stethoskop",
      "B1|n|das EKG|EKGs|ЭКГ|Das EKG ist unauffällig.|ЭКГ без особенностей.||img=ekg",
      "B1|v|messen||измерять|Ich messe zweimal am Tag den Blutdruck.|Я измеряю давление два раза в день.||",
      "B1|v|zählen||считать|Ich zähle den Puls eine Minute lang.|Я считаю пульс в течение минуты.||",
      "B1|a|erhöht||повышенный|Der Blutdruck ist leicht erhöht.|Давление немного повышено.||",
      "B1|a|niedrig||низкий|Der Blutzucker ist zu niedrig.|Сахар слишком низкий.||",
      "B1|p|Ihr Blutdruck ist in Ordnung.||Ваше давление в норме.||||",
      "B1|p|Der Blutdruck ist 120 zu 80.||Давление 120 на 80.||||"
    ],
    medikamente: [
      "B1|n|die Tablette|Tabletten|таблетка|Bitte nehmen Sie die Tablette mit einem Glas Wasser.|Пожалуйста, примите таблетку со стаканом воды.||img=tablette",
      "B1|n|die Kapsel|Kapseln|капсула|Die Kapsel bitte ganz schlucken und nicht öffnen.|Капсулу, пожалуйста, глотайте целиком и не открывайте.||img=kapsel",
      "B1|n|die Brausetablette|Brausetabletten|шипучая таблетка|Die Brausetablette lösen Sie in Wasser auf.|Шипучую таблетку растворите в воде.||img=brausetablette",
      "B1|np|die Augentropfen||глазные капли|Ich gebe Ihnen jetzt die Augentropfen.|Сейчас я закапаю вам глазные капли.||img=augentropfen",
      "B1|n|das Spray|Sprays|спрей|Das Spray bitte nur in die Nase sprühen.|Спрей, пожалуйста, распыляйте только в нос.||img=spray",
      "B2|n|der Inhalator|Inhalatoren|ингалятор|Zeigen Sie mir bitte, wie Sie den Inhalator benutzen.|Покажите мне, пожалуйста, как вы пользуетесь ингалятором.||img=inhalator",
      "B1|n|die Salbe|Salben|мазь|Die Salbe tragen Sie dünn auf die Haut auf.|Мазь наносите тонким слоем на кожу.||img=salbe",
      "B1|n|der Saft|Säfte|сироп, жидкое лекарство|Den Saft gibt es mit einem Messlöffel.|Сироп дают мерной ложкой.||img=saft",
      "B1|n|das Zäpfchen|Zäpfchen|свеча (суппозиторий)|Gegen das Fieber bekommt das Kind ein Zäpfchen.|От температуры ребёнку ставят свечу.||img=zaepfchen",
      "B1|n|das Pflaster|Pflaster|пластырь|Das Pflaster klebt auf dem Oberarm.|Пластырь наклеен на плечо.||img=pflaster",
      "B1|np|die Tropfen||капли|Die Tropfen nehmen Sie mit etwas Wasser.|Капли принимайте с небольшим количеством воды.||img=tropfen",
      "B1|n|die Spritze|Spritzen|шприц; укол|Die Spritze ist schon vorbereitet.|Шприц уже подготовлен.||img=spritze",
      "B1|n|die Packung|Packungen|упаковка|Bitte bringen Sie die Packung von zu Hause mit.|Пожалуйста, принесите упаковку из дома.||img=packung",
      "B1|n|das Medikament|Medikamente|лекарство|Das Medikament bekommen Sie am Morgen.|Это лекарство вам дают утром.||",
      "B1|n|das Rezept|Rezepte|рецепт|Für dieses Medikament brauchen Sie ein Rezept.|Для этого лекарства нужен рецепт.||",
      "B1|n|die Apotheke|Apotheken|аптека|Das Rezept lösen Sie in der Apotheke ein.|Рецепт вы отоварите в аптеке.||",
      "B2|n|der Beipackzettel|Beipackzettel|инструкция-вкладыш|Lesen Sie bitte den Beipackzettel.|Пожалуйста, прочитайте инструкцию.||",
      "B1|n|die Nebenwirkung|Nebenwirkungen|побочное действие|Haben Sie Nebenwirkungen bemerkt?|Вы заметили побочные действия?||",
      "B1|n|die Wirkung|Wirkungen|действие, эффект|Die Wirkung tritt nach einer halben Stunde ein.|Действие наступает через полчаса.||",
      "B2|n|die Unverträglichkeit|Unverträglichkeiten|непереносимость|Sie hat eine Unverträglichkeit gegen Penicillin.|У неё непереносимость пенициллина.||",
      "B1|n|das Schmerzmittel|Schmerzmittel|обезболивающее|Das Schmerzmittel wirkt nach etwa einer halben Stunde.|Обезболивающее действует примерно через полчаса.||",
      "B1|n|das Antibiotikum|Antibiotika|антибиотик|Nehmen Sie das Antibiotikum bitte bis zum Ende.|Принимайте, пожалуйста, антибиотик до конца курса.||",
      "B1|n|das Schlafmittel|Schlafmittel|снотворное|Möchten Sie heute ein Schlafmittel?|Хотите сегодня снотворное?||",
      "B2|n|der Blutverdünner|Blutverdünner|средство для разжижения крови|Nehmen Sie einen Blutverdünner?|Вы принимаете препарат для разжижения крови?||",
      "B1|n|das Insulin||инсулин|Das Insulin spritzt sie selbst.|Инсулин она колет себе сама.||",
      "B2|n|die Dosis|Dosen|доза|Die Dosis bestimmt der Arzt.|Дозу определяет врач.||",
      "B2|n|die Einnahme|Einnahmen|приём (лекарства)|Die Einnahme ist vor dem Essen.|Приём — перед едой.||",
      "B2|n|der Wirkstoff|Wirkstoffe|действующее вещество|Beide Tabletten haben denselben Wirkstoff.|У обеих таблеток одно и то же действующее вещество.||",
      "B2|n|der Dispenser|Dispenser|таблетница (диспенсер)|Ich richte die Tabletten im Dispenser her.|Я раскладываю таблетки в таблетницу.||",
      "B1|v|einnehmen||принимать (лекарство)|Nehmen Sie die Tabletten regelmäßig ein?|Вы регулярно принимаете таблетки?||",
      "B1|v|schlucken||глотать|Können Sie die Tablette gut schlucken?|Вы можете проглотить таблетку?||",
      "B2|v|auflösen||растворять|Lösen Sie das Pulver in Wasser auf.|Растворите порошок в воде.||",
      "B2|v|auftragen||наносить|Tragen Sie die Creme auf die trockene Haut auf.|Нанесите крем на сухую кожу.||",
      "B2|v|verschreiben||выписывать (лекарство)|Der Arzt verschreibt Ihnen etwas gegen den Husten.|Врач выпишет вам что-нибудь от кашля.||",
      "B1|v|vertragen||переносить (лекарство)|Vertragen Sie das Medikament gut?|Вы хорошо переносите лекарство?||",
      "B2|v|absetzen||отменять (прекращать приём)|Bitte setzen Sie das Medikament nicht selbst ab.|Пожалуйста, не отменяйте лекарство самостоятельно.||",
      "B1|v|wirken||действовать|Das Schmerzmittel wirkt schon.|Обезболивающее уже действует.||",
      "B1|a|nüchtern||натощак|Die Tablette nehmen Sie nüchtern.|Эту таблетку принимайте натощак.||",
      "B2|a|rezeptpflichtig||отпускается по рецепту|Dieses Medikament ist rezeptpflichtig.|Это лекарство отпускается по рецепту.||",
      "B1|p|Bitte nehmen Sie die Tablette vor dem Essen.||Пожалуйста, примите таблетку перед едой.||||"
    ],
    pflege: [
      "B1|n|die Körperpflege||гигиена тела|Bei der Körperpflege braucht er Hilfe.|При гигиене ему нужна помощь.||",
      "B1|v|waschen||мыть|Darf ich Ihnen den Rücken waschen?|Можно я помою вам спину?||",
      "B1|v|duschen||принимать душ|Möchten Sie heute duschen?|Хотите сегодня принять душ?||",
      "B1|n|die Mundpflege||уход за полостью рта|Nach dem Essen machen wir die Mundpflege.|После еды мы делаем уход за полостью рта.||",
      "B1|n|die Zahnprothese|Zahnprothesen|зубной протез|Bitte nehmen Sie die Zahnprothese heraus.|Пожалуйста, выньте зубной протез.||",
      "B1|n|das Handtuch|Handtücher|полотенце|Hier ist ein frisches Handtuch.|Вот свежее полотенце.||",
      "B1|n|der Waschlappen|Waschlappen|мочалка-рукавичка|Ich gebe Ihnen einen Waschlappen.|Я дам вам мочалку.||",
      "B1|n|das Bettlaken|Bettlaken|простыня|Ich wechsle jetzt das Bettlaken.|Сейчас я поменяю простыню.|das Leintuch|",
      "B1|n|das Kopfkissen|Kopfkissen|подушка|Brauchen Sie noch ein Kopfkissen?|Вам нужна ещё подушка?|der Polster|",
      "B1|n|die Bettdecke|Bettdecken|одеяло|Ist Ihnen kalt? Ich bringe eine zweite Bettdecke.|Вам холодно? Я принесу второе одеяло.|die Tuchent|",
      "B2|n|das Pflegebett|Pflegebetten|функциональная кровать|Das Pflegebett lässt sich elektrisch verstellen.|Функциональную кровать можно регулировать электрически.||",
      "B2|n|das Bettgitter|Bettgitter|бортик кровати|In der Nacht ziehen wir das Bettgitter hoch.|На ночь мы поднимаем бортик кровати.||",
      "B1|n|die Klingel|Klingeln|кнопка вызова|Wenn Sie etwas brauchen, drücken Sie bitte die Klingel.|Если вам что-то нужно, нажмите, пожалуйста, кнопку вызова.||",
      "B2|v|lagern||укладывать (в положение)|Wir lagern Sie jetzt auf die Seite.|Сейчас мы уложим вас на бок.||",
      "B2|n|die Lagerung|Lagerungen|положение тела (смена положения)|Die Lagerung ändern wir regelmäßig.|Положение мы регулярно меняем.||",
      "B1|v|sich aufsetzen||садиться (в кровати)|Können Sie sich im Bett aufsetzen?|Вы можете сесть в кровати?||",
      "B1|v|aufstehen||вставать|Bitte stehen Sie nicht allein auf.|Пожалуйста, не вставайте сами.||",
      "B1|n|der Rollstuhl|Rollstühle|инвалидная коляска|Ich hole Ihnen einen Rollstuhl.|Я привезу вам коляску.||img=rollstuhl",
      "B1|n|das Gehgestell|Gehgestelle|ходунки|Mit dem Gehgestell gehen Sie sicherer.|С ходунками вы ходите увереннее.|der Gehbock|img=gehgestell",
      "B1|n|die Krücke|Krücken|костыль|Mit den Krücken dürfen Sie das Bein nicht belasten.|На костылях нельзя нагружать ногу.||img=kruecken",
      "B2|n|die Armschlinge|Armschlingen|косынка для руки|Die Armschlinge entlastet die Schulter.|Косынка разгружает плечо.||img=armschlinge",
      "B1|n|der Gips|Gipse|гипс|Der Gips muss trocken bleiben.|Гипс должен оставаться сухим.||",
      "B2|n|die Bettpfanne|Bettpfannen|подкладное судно|Brauchen Sie die Bettpfanne?|Вам нужно судно?|die Leibschüssel|",
      "B2|n|die Urinflasche|Urinflaschen|мочеприёмник, «утка»|Die Urinflasche hängt am Bett.|«Утка» висит на кровати.||",
      "B1|n|der Urinbecher|Urinbecher|баночка для мочи|Den Urinbecher stellen Sie bitte ins Bad.|Баночку для мочи поставьте, пожалуйста, в ванную.||img=urinbecher",
      "B1|n|der Katheter|Katheter|катетер|Der Katheter wird morgen entfernt.|Катетер удалят завтра.||",
      "B2|n|die Einlage|Einlagen|прокладка (урологическая)|Soll ich Ihnen eine frische Einlage bringen?|Принести вам свежую прокладку?||",
      "B2|n|die Inkontinenzhose|Inkontinenzhosen|впитывающие трусы для взрослых|Die Inkontinenzhose wechseln wir gleich.|Впитывающие трусы мы сейчас поменяем.||",
      "B1|n|der Verband|Verbände|повязка|Der Verband ist durchgeblutet.|Повязка промокла от крови.||",
      "B1|n|der Verbandswechsel|Verbandswechsel|перевязка|Heute ist Verbandswechsel.|Сегодня перевязка.||",
      "B1|n|die Wunde|Wunden|рана|Die Wunde heilt gut.|Рана хорошо заживает.||",
      "B1|v|desinfizieren||дезинфицировать|Ich desinfiziere zuerst die Haut.|Сначала я продезинфицирую кожу.||",
      "B1|np|die Handschuhe||перчатки|Ich ziehe jetzt Handschuhe an.|Сейчас я надену перчатки.||",
      "B2|n|die Schutzkleidung||защитная одежда|Im Isolierzimmer tragen wir Schutzkleidung.|В изоляторе мы носим защитную одежду.||",
      "B2|n|die Händedesinfektion||дезинфекция рук|Vor jedem Patienten machen wir eine Händedesinfektion.|Перед каждым пациентом мы делаем дезинфекцию рук.||",
      "B1|v|reichen||подавать|Ich reiche Ihnen das Glas.|Я подам вам стакан.||",
      "B2|n|die Trinkmenge|Trinkmengen|количество выпитой жидкости|Wir schreiben die Trinkmenge auf.|Мы записываем, сколько выпито.||",
      "B2|n|die Schnabeltasse|Schnabeltassen|поильник|Mit der Schnabeltasse geht das Trinken leichter.|С поильником пить легче.||",
      "B2|n|die Sonde|Sonden|зонд|Die Nahrung bekommt sie über die Sonde.|Питание она получает через зонд.||",
      "B2|n|die Kost||питание, диета|Er bekommt leichte Kost.|Ему дают лёгкую пищу.||",
      "B2|n|die Sturzgefahr||риск падения|Bei Sturzgefahr bleibt in der Nacht ein Licht an.|При риске падения ночью горит свет.||",
      "B1|n|der Sturz|Stürze|падение|Nach dem Sturz kontrollieren wir den Blutdruck.|После падения мы проверяем давление.||",
      "B1|v|unterstützen||поддерживать, помогать|Ich unterstütze Sie beim Aufstehen.|Я помогу вам встать.||",
      "B1|v|anziehen||одевать(ся)|Soll ich Ihnen beim Anziehen helfen?|Помочь вам одеться?||",
      "B1|v|eincremen||намазывать кремом|Ich creme Ihnen die Beine ein.|Я намажу вам ноги кремом.||",
      "B2|n|die Druckstelle|Druckstellen|покраснение от давления|Wir kontrollieren die Haut auf Druckstellen.|Мы проверяем кожу на покраснения от давления.||",
      "B2|np|die Kompressionsstrümpfe||компрессионные чулки|Die Kompressionsstrümpfe ziehen wir morgens an.|Компрессионные чулки мы надеваем утром.||",
      "B1|n|der Infusionsbeutel|Infusionsbeutel|пакет для капельницы|Der Infusionsbeutel ist fast leer.|Пакет капельницы почти пуст.||img=infusionsbeutel",
      "B2|n|der Infusionsständer|Infusionsständer|штатив для капельницы|Den Infusionsständer können Sie beim Gehen mitnehmen.|Штатив для капельницы можно брать с собой, когда ходите.||img=infusionsstaender",
      "B2|n|die Privatsphäre||личное пространство|Für Ihre Privatsphäre ziehe ich den Vorhang zu.|Чтобы вас никто не видел, я задёрну занавеску.||",
      "B1|s|Brauchen Sie Hilfe beim Waschen?|Вам нужна помощь при умывании?|Die Patientin ist nach der Operation noch schwach. Bieten Sie Hilfe bei der Körperpflege an.|Пациентка после операции ещё слаба. Предложите помощь с гигиеной.|Wasch dich jetzt!|приказ на «ты»|Sie müssen sich allein waschen.|не предлагает помощь, а требует"
    ],
    station: [
      "B1|n|die Station|Stationen|отделение|Auf unserer Station arbeiten zwölf Pflegekräfte.|В нашем отделении работают двенадцать сотрудников по уходу.||",
      "B1|n|das Patientenzimmer|Patientenzimmer|палата|Das Patientenzimmer ist am Ende des Ganges.|Палата в конце коридора.||",
      "B1|n|der Dienst|Dienste|смена, дежурство|Der Dienst beginnt um sechs Uhr.|Смена начинается в шесть часов.||",
      "B1|n|der Frühdienst|Frühdienste|утренняя смена|Im Frühdienst sind wir zu viert.|В утреннюю смену нас четверо.||",
      "B1|n|der Nachtdienst|Nachtdienste|ночная смена|Im Nachtdienst ist es meistens ruhiger.|В ночную смену обычно спокойнее.||",
      "B1|n|die Übergabe|Übergaben|передача смены|Bei der Übergabe besprechen wir alle Patienten.|При передаче смены мы обсуждаем всех пациентов.||",
      "B1|n|die Visite|Visiten|обход|Die Visite ist um zehn Uhr.|Обход в десять часов.||",
      "B1|n|die Aufnahme|Aufnahmen|поступление (приём пациента)|Die Aufnahme dauert etwa eine Stunde.|Оформление при поступлении занимает около часа.||",
      "B1|n|die Entlassung|Entlassungen|выписка|Die Entlassung ist für Freitag geplant.|Выписка запланирована на пятницу.||",
      "B2|n|die Verlegung|Verlegungen|перевод (в другое отделение)|Die Verlegung auf die Intensivstation ist dringend.|Перевод в реанимацию срочный.||",
      "B1|n|die Intensivstation|Intensivstationen|отделение интенсивной терапии, реанимация|Nach der Operation kommt er auf die Intensivstation.|После операции он поступит в реанимацию.||",
      "B1|n|die Notaufnahme|Notaufnahmen|приёмное отделение (неотложка)|In der Notaufnahme ist heute viel los.|В приёмном отделении сегодня много работы.||",
      "B1|n|der OP|OPs|операционная|Der Patient wird gerade in den OP gebracht.|Пациента сейчас везут в операционную.||",
      "B2|n|die Pflegedokumentation|Pflegedokumentationen|документация по уходу|Alles muss in der Pflegedokumentation stehen.|Всё должно быть записано в документации по уходу.||",
      "B1|v|dokumentieren||документировать, записывать|Bitte dokumentieren Sie den Blutdruck sofort.|Пожалуйста, сразу запишите давление.||",
      "B2|n|die Fieberkurve|Fieberkurven|температурный лист|Der Wert steht in der Fieberkurve.|Значение записано в температурном листе.||",
      "B2|n|der Pflegebericht|Pflegeberichte|отчёт по уходу|Ich schreibe noch den Pflegebericht.|Я ещё пишу отчёт по уходу.||",
      "B2|n|die Krankenakte|Krankenakten|медицинская карта|Die Krankenakte liegt im Stationszimmer.|Медицинская карта лежит в сестринской.|die Krankengeschichte|",
      "B1|n|der Befund|Befunde|результат обследования|Der Befund vom Labor ist da.|Результат из лаборатории пришёл.||",
      "B1|n|das Labor|Labors|лаборатория|Die Blutprobe geht ins Labor.|Пробу крови отправляют в лабораторию.||",
      "B1|n|die Blutabnahme|Blutabnahmen|забор крови|Die Blutabnahme ist um sieben Uhr.|Забор крови в семь часов.||",
      "B1|n|die Probe|Proben|проба, образец|Die Probe muss beschriftet werden.|Пробу нужно подписать.||",
      "B2|n|der Arztbrief|Arztbriefe|выписной эпикриз|Den Arztbrief bekommen Sie bei der Entlassung.|Эпикриз вы получите при выписке.||",
      "B2|n|die Anordnung|Anordnungen|назначение (врача)|Ohne ärztliche Anordnung geben wir kein Medikament.|Без назначения врача мы не даём лекарство.||",
      "B1|n|der Stationsarzt|Stationsärzte|врач отделения|Ich rufe den Stationsarzt.|Я позову врача отделения.||",
      "B2|n|die Stationsleitung|Stationsleitungen|старшая медсестра отделения|Die Stationsleitung macht den Dienstplan.|Старшая медсестра составляет график смен.||",
      "B1|n|der Dienstplan|Dienstpläne|график смен|Der Dienstplan für Dezember hängt schon.|График на декабрь уже висит.||",
      "B1|np|die Angehörigen||родственники|Die Angehörigen dürfen bis acht Uhr bleiben.|Родственники могут оставаться до восьми часов.||",
      "B1|n|die Besuchszeit|Besuchszeiten|время посещений|Die Besuchszeit ist von zwei bis sieben.|Время посещений с двух до семи.||",
      "B1|n|das Stationszimmer|Stationszimmer|сестринская, пост|Bitte melden Sie sich im Stationszimmer.|Пожалуйста, обратитесь в сестринскую.||",
      "B1|n|der Termin|Termine|назначенное время, запись|Der Termin für das Röntgen ist morgen.|Рентген назначен на завтра.||",
      "B1|n|das Röntgen||рентген|Nach dem Röntgen bringen wir Sie zurück.|После рентгена мы отвезём вас обратно.||",
      "B2|n|die Einwilligung|Einwilligungen|согласие пациента|Vor der Operation brauchen wir Ihre Einwilligung.|Перед операцией нам нужно ваше согласие.||",
      "B1|v|unterschreiben||подписывать|Bitte unterschreiben Sie hier.|Пожалуйста, подпишите здесь.||",
      "B2|n|das Patientenarmband|Patientenarmbänder|браслет пациента|Das Patientenarmband tragen Sie bitte die ganze Zeit.|Браслет пациента, пожалуйста, носите всё время.||",
      "B2|n|die Isolation||изоляция|Wegen der Infektion liegt er in Isolation.|Из-за инфекции он лежит в изоляции.||",
      "B2|n|die Pflegeplanung|Pflegeplanungen|план ухода|In der Pflegeplanung stehen die Ziele.|В плане ухода записаны цели.||",
      "B2|n|die Rufbereitschaft||дежурство по вызову|Am Wochenende hat die Ärztin Rufbereitschaft.|В выходные у врача дежурство по вызову.||",
      "B1|p|Ich bin heute für Sie zuständig.||Сегодня я отвечаю за вас (ваша медсестра).||||",
      "B1|p|Der Arzt kommt gleich zu Ihnen.||Врач сейчас к вам подойдёт.||||",
      "B1|s|Guten Tag, mein Name ist Anna, ich bin heute Ihre Pflegerin.|Здравствуйте, меня зовут Анна, сегодня я ваша медсестра.|Sie betreten das Zimmer eines neuen Patienten. Stellen Sie sich vor.|Вы входите в палату нового пациента. Представьтесь.|Hallo, ich bin die Anna. Was willst du?|на «ты» и грубо|Guten Tag, Sie sind heute meine Arbeit.|звучит обидно: «вы сегодня моя работа»",
      "B1|s|Darf ich Ihren Namen und Ihr Geburtsdatum kontrollieren?|Можно я проверю ваше имя и дату рождения?|Vor einer Blutabnahme prüfen Sie, ob Sie den richtigen Patienten vor sich haben.|Перед забором крови вы проверяете, тот ли это пациент.|Wie alt bist du?|на «ты», и возраст не заменяет дату рождения|Zeigen Sie mir sofort Ihren Pass!|грубый приказ, паспорт здесь не нужен",
      "B1|s|Das ist Ihr Bett, und hier ist die Klingel.|Вот ваша кровать, а вот кнопка вызова.|Ein neuer Patient kommt ins Zimmer. Zeigen Sie ihm das Bett und den Rufknopf.|Новый пациент заходит в палату. Покажите ему кровать и кнопку вызова.|Das ist dein Bett, klingel nicht so oft.|на «ты» и грубо|Hier ist die Klingel, aber benutzen Sie sie bitte nicht.|сбивает с толку: звонок нужен как раз для того, чтобы звать помощь",
      "B1|s|Wenn Sie etwas brauchen, läuten Sie bitte.|Если вам что-то понадобится, пожалуйста, позвоните.|Sie verlassen das Zimmer. Sagen Sie der Patientin, wie sie Hilfe rufen kann.|Вы выходите из палаты. Скажите пациентке, как позвать помощь.|Wenn du was brauchst, schrei einfach.|на «ты», и кричать не нужно|Bitte rufen Sie uns nur im Notfall.|отпугивает: просить помощь можно всегда",
      "B1|s|Morgen dürfen Sie nach Hause gehen.|Завтра вас выписывают домой.|Der Arzt hat die Entlassung für morgen geplant. Sagen Sie es dem Patienten.|Врач запланировал выписку на завтра. Скажите пациенту.|Morgen musst du raus.|на «ты» и грубо|Morgen schicken wir Sie weg.|звучит так, будто пациента выгоняют",
      "B1|s|Hier ist Ihr Entlassungsbrief für den Hausarzt.|Вот ваша выписка для семейного врача.|Bei der Entlassung geben Sie dem Patienten den Arztbrief.|При выписке вы отдаёте пациенту выписку для врача.|Das ist dein Zettel.|на «ты», и «Zettel» звучит небрежно|Diesen Brief müssen Sie nicht beachten.|неверно: письмо важно для врача и пациента",
      "B1|s|Bitte vereinbaren Sie einen Termin bei Ihrem Hausarzt.|Пожалуйста, запишитесь на приём к своему семейному врачу.|Nach der Entlassung soll der Patient zur Kontrolle zum Hausarzt.|После выписки пациент должен пойти на контроль к семейному врачу.|Geh mal zum Doktor.|на «ты» и слишком неопределённо|Sie brauchen keinen Arzt mehr.|неверно: контроль нужен",
      "B1|s|Haben Sie alle Ihre Sachen?|У вас все ваши вещи с собой?|Vor dem Gehen: Fragen Sie, ob die Patientin nichts vergessen hat.|Перед уходом спросите, не забыла ли пациентка что-нибудь.|Hast du alles?|на «ты»|Ihre Sachen bleiben bei uns.|неверно и пугает: вещи пациента остаются у него",
      "B1|s|Gute Besserung und alles Gute!|Скорейшего выздоровления и всего хорошего!|Der Patient verlässt das Spital. Verabschieden Sie sich freundlich.|Пациент уходит из больницы. Попрощайтесь дружелюбно.|Tschüss, bis zum nächsten Mal!|звучит так, будто вы ждёте, что он снова заболеет|Endlich gehen Sie!|грубо"
    ],
    notfall: [
      "B1|n|der Notfall|Notfälle|экстренный случай|Im Notfall drücken Sie den roten Knopf.|В экстренном случае нажмите красную кнопку.||",
      "B1|n|der Notruf|Notrufe|экстренный вызов|Den Notruf 144 wählen Sie ohne Vorwahl.|Номер экстренного вызова 144 набирайте без кода.||",
      "B1|n|der Rettungswagen|Rettungswagen|машина скорой помощи|Der Rettungswagen bringt die Patientin ins Spital.|Скорая везёт пациентку в больницу.|die Rettung|img=rettungswagen",
      "B2|n|der Defibrillator|Defibrillatoren|дефибриллятор|Holen Sie bitte sofort den Defibrillator!|Принесите, пожалуйста, срочно дефибриллятор!||img=defibrillator",
      "B1|n|die Trage|Tragen|носилки|Wir legen den Patienten vorsichtig auf die Trage.|Мы осторожно кладём пациента на носилки.||img=trage",
      "B2|n|der Notfallkoffer|Notfallkoffer|чемодан экстренной помощи|Der Notfallkoffer steht neben der Tür.|Чемодан экстренной помощи стоит у двери.||img=notfallkoffer",
      "B2|n|die Wiederbelebung|Wiederbelebungen|реанимация (сердечно-лёгочная)|Sofort mit der Wiederbelebung beginnen!|Немедленно начинайте реанимацию!||",
      "B1|a|bewusstlos||без сознания|Der Patient ist bewusstlos.|Пациент без сознания.||",
      "B2|n|die stabile Seitenlage||устойчивое боковое положение|Bringen Sie ihn in die stabile Seitenlage.|Уложите его в устойчивое боковое положение.||",
      "B2|n|der Herzstillstand|Herzstillstände|остановка сердца|Bei Herzstillstand zählt jede Minute.|При остановке сердца важна каждая минута.||",
      "B1|s|Können Sie mich hören?|Вы меня слышите?|Eine Patientin liegt auf dem Boden und reagiert kaum. Prüfen Sie, ob sie Sie hört.|Пациентка лежит на полу и почти не реагирует. Проверьте, слышит ли она вас.|Kannst du mich hören?|на «ты»|Können Sie mich sehen?|спрашивает, видит ли, а не слышит ли",
      "B1|s|Bleiben Sie bitte ruhig liegen.|Пожалуйста, лежите спокойно.|Ein Patient ist gestürzt und will sofort aufstehen.|Пациент упал и хочет сразу встать.|Stehen Sie bitte schnell auf.|наоборот: «быстро вставайте»|Bleib liegen!|на «ты» и резко",
      "B1|s|Ich bin bei Ihnen, Hilfe kommt gleich.|Я с вами, помощь сейчас придёт.|Die Patientin hat Angst. Beruhigen Sie sie, bis der Arzt kommt.|Пациентка боится. Успокойте её, пока не придёт врач.|Ich gehe jetzt, Hilfe kommt vielleicht.|«я ухожу, помощь, может быть, придёт» — пугает|Keine Panik, ich bin bei dir.|на «ты»",
      "B1|s|Haben Sie Schmerzen in der Brust?|У вас боль в груди?|Ein Patient ist blass und schwitzt. Fragen Sie nach Schmerzen in der Brust.|Пациент бледный и потеет. Спросите о боли в груди.|Haben Sie Schmerzen im Bein?|спрашивает про ногу, а не про грудь|Tut dir die Brust weh?|на «ты»",
      "B1|s|Atmen Sie ruhig und langsam.|Дышите спокойно и медленно.|Der Patient atmet sehr schnell und hat Angst.|Пациент дышит очень часто и боится.|Atmen Sie schnell und tief.|«дышите быстро» — наоборот|Atme ruhig!|на «ты»",
      "B1|s|Wie heißen Sie?|Как вас зовут?|Ein verwirrter Patient wird gebracht. Fragen Sie nach seinem Namen.|Привезли растерянного пациента. Спросите, как его зовут.|Wie heißt du?|на «ты»|Wie alt sind Sie?|спрашивает возраст, а не имя",
      "B2|s|Wissen Sie, wo Sie gerade sind?|Вы знаете, где вы сейчас находитесь?|Prüfen Sie nach einem Sturz die Orientierung des Patienten.|После падения проверьте ориентацию пациента.|Wissen Sie, wann Sie gestürzt sind?|спрашивает время падения, а не ориентацию|Weißt du, wo du bist?|на «ты»",
      "B1|s|Können Sie beide Arme heben?|Вы можете поднять обе руки?|Sie vermuten einen Schlaganfall. Prüfen Sie die Kraft in den Armen.|Вы подозреваете инсульт. Проверьте силу в руках.|Können Sie beide Beine heben?|про ноги, а не руки|Heb mal die Arme!|на «ты» и грубо",
      "B1|s|Bitte lächeln Sie einmal.|Пожалуйста, улыбнитесь.|Sie vermuten einen Schlaganfall und wollen das Gesicht prüfen.|Вы подозреваете инсульт и хотите проверить лицо.|Bitte weinen Sie einmal.|«поплачьте» — не то|Lach mal!|на «ты»",
      "B1|s|Sprechen Sie mir bitte nach: Heute ist ein schöner Tag.|Повторите за мной, пожалуйста: «Сегодня хороший день».|Beim Verdacht auf Schlaganfall prüfen Sie die Sprache.|При подозрении на инсульт вы проверяете речь.|Schreiben Sie mir bitte: Heute ist ein schöner Tag.|просит написать, а не сказать|Sag mal: Heute ist ein schöner Tag.|на «ты»",
      "B1|s|Ich rufe sofort einen Arzt.|Я сейчас же позову врача.|Der Zustand des Patienten wird schlechter. Sagen Sie ihm, was Sie jetzt tun.|Состояние пациента ухудшается. Скажите ему, что вы сейчас сделаете.|Ich rufe morgen einen Arzt.|«завтра» — слишком поздно|Ich ruf dir einen Arzt.|на «ты»",
      "B2|s|Hat er Medikamente oder Drogen genommen?|Он принимал лекарства или наркотики?|Ein junger Mann ist bewusstlos. Fragen Sie seine Freundin, was er genommen hat.|Молодой человек без сознания. Спросите его подругу, что он принимал.|Hat er heute schon gegessen?|про еду, а не про лекарства|Hast du ihm Drogen gegeben?|на «ты» и с обвинением",
      "B1|s|Bitte drücken Sie fest auf die Wunde.|Пожалуйста, сильно прижмите рану.|Eine Wunde blutet stark. Der Angehörige soll helfen, bis Sie Material holen.|Рана сильно кровоточит. Родственник должен помочь, пока вы принесёте материал.|Bitte waschen Sie die Wunde mit Seife.|мыть рану — не то, её нужно прижать|Drück fest drauf!|на «ты»",
      "B1|s|Haben Sie sich verschluckt?|Вы поперхнулись?|Ein Patient hustet beim Essen plötzlich stark und bekommt schlecht Luft.|Пациент во время еды вдруг сильно кашляет и плохо дышит.|Haben Sie sich verletzt?|спрашивает о травме, а не о том, поперхнулся ли|Hast du dich verschluckt?|на «ты»",
      "B1|s|Seit wann ist Ihr Vater so verwirrt?|С какого времени ваш отец в таком состоянии?|Die Tochter bringt ihren Vater. Er ist verwirrt. Fragen Sie, seit wann.|Дочь привела отца. Он растерян и не ориентируется. Спросите, с какого времени.|Warum ist Ihr Vater so verwirrt?|спрашивает «почему», а не «с какого времени»|Seit wann ist dein Vater so?|на «ты»"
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
    ],
    oesterreich: [
      "B1|n|das Spital|Spitäler|больница (в Германии — das Krankenhaus)|Sie liegt seit Montag im Spital.|Она с понедельника лежит в больнице.||",
      "B1|n|die Ordination|Ordinationen|кабинет врача, приём (в Германии — die Praxis)|Die Ordination ist am Freitag geschlossen.|В пятницу кабинет врача закрыт.||",
      "B1|n|die e-card|e-cards|карточка медицинского страхования|Bitte zeigen Sie Ihre e-card.|Пожалуйста, покажите вашу карточку e-card.||",
      "B2|n|die ÖGK||Австрийская касса медицинского страхования|Die ÖGK zahlt die Behandlung.|Касса ÖGK оплачивает лечение.||",
      "B1|n|der Krankenstand||больничный (в Германии — die Krankschreibung)|Wie lange sind Sie schon im Krankenstand?|Как долго вы уже на больничном?||",
      "B2|n|der Kassenarzt|Kassenärzte|врач, работающий со страховой кассой|Beim Kassenarzt zahlen Sie nichts extra.|У врача по страховке вы ничего дополнительно не платите.||",
      "B2|n|der Wahlarzt|Wahlärzte|частный врач (без договора с кассой)|Beim Wahlarzt bekommen Sie nur einen Teil zurück.|У частного врача вам вернут только часть денег.||",
      "B1|n|die Zuweisung|Zuweisungen|направление (в Германии — die Überweisung)|Für das Röntgen brauchen Sie eine Zuweisung.|Для рентгена нужно направление.||",
      "B1|n|die Ambulanz|Ambulanzen|амбулатория при больнице|Morgen kommen Sie zur Kontrolle in die Ambulanz.|Завтра вы придёте на контроль в амбулаторию.||",
      "B2|n|der Primararzt|Primarärzte|заведующий отделением|Der Primararzt macht heute die Visite.|Сегодня обход делает заведующий отделением.||",
      "B2|n|das Pflegegeld||пособие по уходу|Für ihre Mutter beantragen sie Pflegegeld.|Для матери они подают заявление на пособие по уходу.||",
      "B2|n|die Pflegestufe|Pflegestufen|степень ухода (уровень пособия)|Ihr Vater hat Pflegestufe drei.|У вашего отца третья степень ухода.||",
      "B1|n|die Heimhilfe|Heimhilfen|помощница на дому|Die Heimhilfe kommt jeden Morgen.|Помощница на дому приходит каждое утро.||",
      "B2|n|die Rezeptgebühr|Rezeptgebühren|сбор за рецепт|Für jedes Medikament zahlen Sie die Rezeptgebühr.|За каждое лекарство вы платите сбор за рецепт.||",
      "B1|n|der praktische Arzt||врач общей практики (семейный врач)|Der praktische Arzt hat Sie zu uns geschickt.|Семейный врач направил вас к нам.||",
      "B1|n|die Gesundheitshotline 1450||телефон здоровья 1450|Die Gesundheitshotline 1450 berät Sie rund um die Uhr.|Телефон здоровья 1450 консультирует круглосуточно.||",
      "B1|n|das Pensionistenheim|Pensionistenheime|дом престарелых|Sie wohnt seit einem Jahr im Pensionistenheim.|Она уже год живёт в доме престарелых.||",
      "B1|n|die Sozialversicherungsnummer|Sozialversicherungsnummern|номер социального страхования|Wie ist Ihre Sozialversicherungsnummer?|Какой у вас номер социального страхования?||",
      "B2|n|die Pflegeassistenz||профессия ассистента по уходу|Die Ausbildung zur Pflegeassistenz dauert ein Jahr.|Обучение на ассистента по уходу длится год.||",
      "B2|n|die Nostrifikation|Nostrifikationen|признание иностранного диплома|Für die Arbeit brauchen Sie die Nostrifikation Ihres Diploms.|Для работы вам нужно признание вашего диплома.||"
    ],
    abkuerzungen: [
      "B1|k|RR|der Blutdruck|артериальное давление (по Рива-Роччи)|Der RR ist heute stabil.|Давление сегодня стабильное.|say=R R",
      "B1|k|HF|die Herzfrequenz|частота сердечных сокращений, ЧСС|Die HF liegt bei 88.|ЧСС около 88.|say=H F",
      "B1|k|AF|die Atemfrequenz|частота дыхания|Die AF ist deutlich erhöht.|Частота дыхания заметно повышена.|say=A F",
      "B1|k|BZ|der Blutzucker|сахар в крови|Bitte messen Sie vor dem Essen den BZ.|Пожалуйста, измерьте сахар перед едой.|say=B Z",
      "B2|k|SpO2|die Sauerstoffsättigung|сатурация, насыщение крови кислородом|Die SpO2 ist auf 90 Prozent gefallen.|Сатурация упала до 90 процентов.|say=S P O 2",
      "B1|k|i.v.|intravenös, in die Vene|внутривенно|Die Infusion läuft i.v.|Инфузия идёт внутривенно.|say=I V",
      "B1|k|i.m.|intramuskulär, in den Muskel|внутримышечно|Die Impfung wird i.m. gegeben.|Прививку делают внутримышечно.|say=I M",
      "B1|k|s.c.|subkutan, unter die Haut|подкожно|Die Thromboseprophylaxe bekommt sie s.c.|Профилактику тромбоза она получает подкожно.|say=S C",
      "B1|k|p.o.|per os, über den Mund|через рот, перорально|Die Tabletten nimmt er p.o.|Таблетки он принимает через рот.|say=P O",
      "B1|k|b.B.|bei Bedarf|при необходимости|Das Schmerzmittel bekommt sie b.B.|Обезболивающее она получает при необходимости.|say=bei Bedarf",
      "B1|k|tgl.|täglich|ежедневно|Der Verband wird tgl. gewechselt.|Повязку меняют ежедневно.|say=täglich",
      "B1|k|Tbl.|die Tablette|таблетка|Er hat die Tbl. am Abend nicht genommen.|Вечером он не принял таблетку.|say=Tablette",
      "B1|k|VW|der Verbandswechsel|смена повязки, перевязка|Der VW ist für morgen geplant.|Перевязка запланирована на завтра.|say=V W",
      "B2|k|ZVK|der zentrale Venenkatheter|центральный венозный катетер, ЦВК|Der ZVK liegt seit drei Tagen.|ЦВК стоит три дня.|say=Z V K",
      "B1|k|DK|der Dauerkatheter|постоянный мочевой катетер|Der DK wurde heute entfernt.|Мочевой катетер сегодня удалили.|say=D K",
      "B2|k|PEG|die perkutane endoskopische Gastrostomie|гастростома, зонд для питания через брюшную стенку|Die Ernährung läuft über die PEG.|Питание идёт через гастростому.|say=Peg",
      "B1|k|Rö|das Röntgen|рентген|Morgen ist ein Rö-Thorax geplant.|На завтра запланирован рентген грудной клетки.|say=Röntgen",
      "B1|k|BB|das Blutbild|анализ крови (общий)|Das BB ist unauffällig.|Анализ крови без отклонений.|say=B B",
      "B2|k|Hb|das Hämoglobin|гемоглобин|Das Hb ist seit gestern gesunken.|Гемоглобин со вчерашнего дня снизился.|say=H B",
      "B2|k|CRP|das C-reaktive Protein|С-реактивный белок, СРБ|Das CRP ist deutlich erhöht.|СРБ заметно повышен.|say=C R P",
      "B1|k|AZ|der Allgemeinzustand|общее состояние|Der AZ ist reduziert.|Общее состояние снижено.|say=A Z",
      "B2|k|EZ|der Ernährungszustand|состояние питания|Der EZ ist schlecht, sie hat abgenommen.|Питание плохое, она похудела.|say=E Z",
      "B2|k|Z.n.|Zustand nach|состояние после|Z.n. Hüftoperation vor zwei Wochen.|Состояние после операции на бедре две недели назад.|say=Zustand nach",
      "B2|k|V.a.|Verdacht auf|подозрение на|Er kommt mit V.a. Lungenentzündung.|Он поступает с подозрением на пневмонию.|say=Verdacht auf",
      "B2|k|o.B.|ohne Befund|без патологии, норма|Das Röntgen war o.B.|Рентген без патологии.|say=ohne Befund",
      "B1|k|bds.|beidseits|с обеих сторон|Die Beine sind bds. geschwollen.|Обе ноги отёчны.|say=beidseits",
      "B1|k|re.|rechts|справа|Die Schmerzen sind im Bauch re. unten.|Боль в животе справа внизу.|say=rechts",
      "B1|k|li.|links|слева|Die Schwäche ist li. stärker.|Слабость сильнее слева.|say=links",
      "B1|k|amb.|ambulant|амбулаторно, без госпитализации|Die Kontrolle erfolgt amb.|Контроль проводится амбулаторно.|say=ambulant",
      "B1|k|DGKP|die diplomierte Gesundheits- und Krankenpflegeperson|дипломированная медсестра или медбрат (Австрия)|Die DGKP übernimmt die Wundversorgung.|Дипломированная медсестра берёт на себя обработку раны.|say=D G K P",
      "B1|k|PFA|die Pflegefachassistenz|специалист-ассистент по уходу (Австрия)|Die PFA misst am Morgen die Vitalwerte.|Ассистент по уходу утром измеряет показатели.|say=P F A",
      "B2|k|MRSA|der multiresistente Staphylococcus aureus|MRSA, золотистый стафилококк, устойчивый к антибиотикам|Wegen MRSA liegt er im Einzelzimmer.|Из-за MRSA он лежит в одноместной палате.|say=M R S A",
      "B2|k|NAW|der Notarztwagen|машина скорой помощи с врачом (Австрия)|Der NAW ist in fünf Minuten da.|Машина с врачом будет через пять минут.|say=N A W"
    ],
    umgangssprache: [
      "B1|u|sich verkühlen|sich erkälten|простудиться (австр.)|Im Garten habe ich mich verkühlt.|Я простыл в саду.|pos=verb",
      "B1|u|das Kreuzweh|die Kreuzschmerzen|боль в пояснице (разг.)|Seit dem Umzug habe ich so ein Kreuzweh.|После переезда у меня так болит поясница.|",
      "B1|u|das Halsweh|die Halsschmerzen|боль в горле (разг.)|Beim Schlucken habe ich Halsweh.|Мне больно глотать, болит горло.|",
      "B1|u|marod|krank, angeschlagen|приболевший, разбитый (австр.)|Ich bin schon seit einer Woche marod.|Я уже неделю болею.|pos=adj",
      "B1|u|das Gnack|der Nacken|шея сзади, загривок (австр.)|Mein Gnack ist ganz steif.|У меня совсем затекла шея.|",
      "B1|u|die Haxen|die Beine|ноги (разг.)|Meine Haxen sind ganz geschwollen.|У меня совсем отекли ноги.|plOnly=1",
      "B2|u|das Ohrwaschel|die Ohrmuschel, das Ohr|ухо, ушная раковина (австр.)|Mein Ohrwaschel tut weh, wenn ich darauf liege.|У меня болит ухо, когда я на нём лежу.|",
      "B1|u|speiben|sich übergeben, erbrechen|рвать, тошнить (австр.)|In der Nacht habe ich zweimal gespieben.|Ночью меня дважды вырвало.|pos=verb",
      "B1|u|das Speibsackerl|der Spuckbeutel|пакет для рвоты (австр.)|Bitte geben Sie mir schnell ein Speibsackerl!|Пожалуйста, дайте мне скорее пакет!|",
      "B2|u|damisch|schwindlig, benommen|в голове туман, кружится голова (австр.)|Nach dem Aufstehen ist mir ganz damisch.|Когда я встаю, у меня всё плывёт.|pos=adj",
      "B1|u|die Fieberblase|der Lippenherpes|герпес на губе (австр.)|Ich habe wieder eine Fieberblase an der Lippe.|У меня опять герпес на губе.|",
      "B1|u|das Wimmerl|der Pickel|прыщ (австр.)|Am Rücken habe ich ein entzündetes Wimmerl.|На спине у меня воспалённый прыщ.|",
      "B1|u|der Dippel|die Beule|шишка (австр.)|Seit dem Sturz habe ich einen Dippel am Kopf.|После падения у меня шишка на голове.|",
      "B1|u|das Häusl|die Toilette|туалет (австр.)|Ich muss dringend aufs Häusl.|Мне срочно нужно в туалет.|",
      "B1|u|grantig|schlecht gelaunt|раздражённый, ворчливый (австр.)|Entschuldigung, ich bin heute so grantig.|Извините, я сегодня такой раздражённый.|pos=adj",
      "B2|u|patschert|ungeschickt|неловкий, неуклюжий (австр.)|Ich war patschert und bin gestolpert.|Я был неловким и споткнулся.|pos=adj",
      "B1|u|sich anhauen|sich stoßen|удариться (австр.)|Ich habe mir das Knie am Tisch angehaut.|Я ударился коленом о стол.|pos=verb",
      "B2|u|sich den Fuß übertreten|mit dem Fuß umknicken|подвернуть ногу (австр.)|Ich habe mir auf der Stiege den Fuß übertreten.|Я подвернул ногу на лестнице.|pos=phrase",
      "B1|u|der Gelsenstich|der Mückenstich|укус комара (австр.)|Der Gelsenstich juckt furchtbar.|Укус комара ужасно чешется.|",
      "B1|u|heuer|dieses Jahr|в этом году (австр.)|Heuer war ich schon zweimal im Spital.|В этом году я уже дважды лежал в больнице.|pos=adj",
      "B1|u|der Sessel|der Stuhl|стул (в Австрии; в Германии Sessel — кресло)|Darf ich mich auf den Sessel setzen?|Можно мне сесть на стул?|",
      "B1|u|das Gewand|die Kleidung|одежда (австр.)|Wo ist mein Gewand? Ich will mich anziehen.|Где моя одежда? Я хочу одеться.|",
      "B1|u|die Patschen|die Hausschuhe|тапочки (австр.)|Meine Patschen stehen unter dem Bett.|Мои тапочки стоят под кроватью.|plOnly=1",
      "B1|u|der Kasten|der Schrank|шкаф (австр.)|Meine Sachen sind im Kasten.|Мои вещи в шкафу.|",
      "B1|u|die Stiege|die Treppe|лестница (австр.)|Ich bin auf der Stiege ausgerutscht.|Я поскользнулся на лестнице.|",
      "B1|u|der Jänner|der Januar|январь (австр.)|Im Jänner hatte ich eine Lungenentzündung.|В январе у меня была пневмония.|",
      "B1|u|der Feber|der Februar|февраль (австр.)|Die Operation war im Feber.|Операция была в феврале.|",
      "B1|u|ein bisserl|ein bisschen|немножко (австр.)|Es tut nur ein bisserl weh.|Болит только немножко.|pos=adj",
      "B1|u|sich niederlegen|sich hinlegen|прилечь (австр.)|Ich möchte mich ein bisserl niederlegen.|Я хотел бы немного прилечь.|pos=verb",
      "B1|u|zwicken|leicht stechen|покалывать, пощипывать|Im Bauch zwickt es immer wieder.|В животе то и дело покалывает.|pos=verb",
      "B1|u|Mir tut der ganze Fuß weh.|Mir tut das ganze Bein weh.|У меня болит вся нога (в Австрии Fuß часто значит всю ногу)|||pos=phrase",
      "B1|u|Ich habe Zucker.|Ich habe Diabetes.|У меня диабет (разг.)|Mein Mann hat auch Zucker.|У моего мужа тоже диабет.|pos=phrase",
      "B1|u|Ich habe Wasser in den Beinen.|Ich habe Ödeme in den Beinen.|У меня отёки на ногах (разг.)|||pos=phrase",
      "B1|u|Mein Kreislauf spielt verrückt.|Mir ist schwindlig und schwach.|«Скачет давление», мне дурно (разг.)|||pos=phrase",
      "B2|u|schlecht beieinander sein|in schlechtem Zustand sein|плохо себя чувствовать, быть слабым (австр.)|Die Oma ist heute schlecht beieinander.|Бабушка сегодня совсем слабая.|pos=phrase",
      "B1|u|Grüß Gott!|Guten Tag!|Здравствуйте! (австр.)|Grüß Gott, Frau Doktor!|Здравствуйте, доктор!|pos=phrase"
    ],
    anatomie: [
      "B2|t|der Larynx|der Kehlkopf|гортань|Der Larynx ist gerötet und geschwollen.|Гортань покрасневшая и отёчная.|Ich schaue mir jetzt Ihren Kehlkopf an.|Сейчас я осмотрю вашу гортань.|img=kehlkopf",
      "B2|t|die Trachea|die Luftröhre|трахея|Der Tubus liegt korrekt in der Trachea.|Трубка правильно стоит в трахее.|Der Schlauch kommt in die Luftröhre, damit Sie genug Luft bekommen.|Трубка войдёт в трахею, чтобы вам хватало воздуха.|",
      "C1|t|der Ösophagus|die Speiseröhre|пищевод|Im Ösophagus zeigt sich eine Entzündung.|В пищеводе видно воспаление.|Die Kamera geht durch die Speiseröhre in den Magen.|Камера пройдёт через пищевод в желудок.|",
      "B2|t|die Bronchien|die Luftwege in der Lunge|бронхи|Die Bronchien sind verengt.|Бронхи сужены.|Das Spray macht die Luftwege in der Lunge weiter.|Спрей расширяет дыхательные пути в лёгких.|plOnly=1",
      "B2|t|die Aorta|die Hauptschlagader|аорта|Die Aorta ist im Bauchraum erweitert.|Аорта в брюшной полости расширена.|Die Hauptschlagader ist das größte Blutgefäß im Körper.|Аорта — самый крупный кровеносный сосуд в теле.|",
      "C1|t|der Ventrikel|die Herzkammer|желудочек сердца|Der linke Ventrikel pumpt schwächer als normal.|Левый желудочек качает слабее нормы.|Die linke Herzkammer pumpt das Blut in den Körper.|Левый желудочек качает кровь в тело.|img=herzkammer",
      "C1|t|das Atrium|der Vorhof|предсердие|Im linken Atrium sieht man ein Gerinnsel.|В левом предсердии виден тромб.|Im Vorhof des Herzens ist ein kleines Gerinnsel.|В предсердии есть маленький сгусток крови.|",
      "B2|t|das Myokard|der Herzmuskel|миокард, сердечная мышца|Das Myokard ist nach dem Infarkt geschädigt.|После инфаркта миокард повреждён.|Ihr Herzmuskel hat beim Infarkt gelitten.|Ваша сердечная мышца пострадала при инфаркте.|",
      "C1|t|das Hepar|die Leber|печень|Das Hepar ist deutlich vergrößert.|Печень заметно увеличена.|Ihre Leber ist etwas größer als normal.|Ваша печень немного больше нормы.|",
      "C1|t|der Lien|die Milz|селезёнка|Lien und Pankreas sind sonographisch unauffällig.|Селезёнка и поджелудочная железа на УЗИ без особенностей.|Ihre Milz ist im Ultraschall normal groß.|На УЗИ ваша селезёнка нормального размера.|img=milz",
      "C1|t|das Duodenum|der Zwölffingerdarm|двенадцатиперстная кишка|Im Duodenum findet sich ein Ulkus.|В двенадцатиперстной кишке обнаружена язва.|Der Zwölffingerdarm kommt direkt nach dem Magen.|Двенадцатиперстная кишка идёт сразу после желудка.|img=zwoelffingerdarm",
      "B2|t|das Kolon|der Dickdarm|толстая кишка|Im Kolon wurden zwei Polypen entfernt.|В толстой кишке удалили два полипа.|Bei der Darmspiegelung schauen wir in den Dickdarm.|При колоноскопии мы смотрим в толстую кишку.|img=dickdarm",
      "B2|t|die Appendix|der Wurmfortsatz|аппендикс, червеобразный отросток|Die Appendix ist entzündet und muss entfernt werden.|Аппендикс воспалён, его нужно удалить.|Der Wurmfortsatz am Blinddarm ist entzündet.|Червеобразный отросток слепой кишки воспалён.|",
      "C1|t|der Ureter|der Harnleiter|мочеточник|Ein Stein blockiert den rechten Ureter.|Камень перекрывает правый мочеточник.|Ein kleiner Stein steckt im Harnleiter.|Маленький камень застрял в мочеточнике.|",
      "C1|t|die Urethra|die Harnröhre|мочеиспускательный канал, уретра|Der Katheter wird über die Urethra eingeführt.|Катетер вводят через уретру.|Der Schlauch geht durch die Harnröhre in die Blase.|Трубка проходит через мочеиспускательный канал в мочевой пузырь.|",
      "B2|t|die Prostata|die Vorsteherdrüse|предстательная железа|Die Prostata ist vergrößert.|Предстательная железа увеличена.|Ihre Vorsteherdrüse ist etwas größer als normal.|Ваша предстательная железа немного больше нормы.|",
      "B2|t|der Uterus|die Gebärmutter|матка|Der Uterus ist sonographisch unauffällig.|Матка на УЗИ без особенностей.|Ihre Gebärmutter sieht im Ultraschall normal aus.|На УЗИ ваша матка выглядит нормально.|img=gebaermutter",
      "C1|t|das Ovar|der Eierstock|яичник|Am linken Ovar zeigt sich eine Zyste.|На левом яичнике видна киста.|Am linken Eierstock ist eine kleine Zyste.|На левом яичнике есть маленькая киста.|",
      "C1|t|das Zerebellum|das Kleinhirn|мозжечок|Die Blutung liegt im Zerebellum.|Кровоизлияние находится в мозжечке.|Das Kleinhirn ist wichtig für das Gleichgewicht.|Мозжечок важен для равновесия.|img=kleinhirn",
      "B2|t|die Retina|die Netzhaut|сетчатка|Die Retina ist durch den Diabetes geschädigt.|Сетчатка повреждена из-за диабета.|Der Augenarzt untersucht Ihre Netzhaut.|Окулист осмотрит вашу сетчатку.|img=netzhaut",
      "C1|t|die Patella|die Kniescheibe|надколенник|Nach dem Sturz ist die Patella gebrochen.|После падения надколенник сломан.|Ihre Kniescheibe ist gebrochen.|У вас сломан надколенник.|",
      "C1|t|die Klavikula|das Schlüsselbein|ключица|Die Klavikula ist links gebrochen.|Левая ключица сломана.|Ihr linkes Schlüsselbein ist gebrochen.|У вас сломана левая ключица.|",
      "C1|t|das Sternum|das Brustbein|грудина|Bei der Herzdruckmassage drückt man auf das Sternum.|При непрямом массаже сердца давят на грудину.|Ich drücke kurz auf Ihr Brustbein. Tut das weh?|Я ненадолго надавлю на грудину. Больно?|",
      "C1|t|das Femur|der Oberschenkelknochen|бедренная кость|Das Femur ist im oberen Drittel gebrochen.|Бедренная кость сломана в верхней трети.|Ihr Oberschenkelknochen ist oben gebrochen.|Ваша бедренная кость сломана в верхней части.|",
      "B2|t|das Diaphragma|das Zwerchfell|диафрагма|Das Diaphragma steht rechts höher als links.|Справа диафрагма стоит выше, чем слева.|Das Zwerchfell ist der wichtigste Atemmuskel.|Диафрагма — главная дыхательная мышца.|",
      "B2|t|der Thorax|der Brustkorb|грудная клетка|Wir machen ein Röntgen vom Thorax.|Мы сделаем рентген грудной клетки.|Ich höre jetzt Ihren Brustkorb ab.|Сейчас я послушаю вашу грудную клетку.|",
      "B2|t|das Abdomen|der Bauch|живот|Das Abdomen ist weich, ohne Druckschmerz.|Живот мягкий, безболезненный при пальпации.|Ihr Bauch ist weich, das ist gut.|Ваш живот мягкий, это хорошо.|",
      "B2|t|die Extremitäten|die Arme und Beine|конечности|Alle Extremitäten werden frei bewegt.|Все конечности двигаются свободно.|Können Sie Arme und Beine gut bewegen?|Вы хорошо можете двигать руками и ногами?|plOnly=1",
      "C1|t|die Tonsillen|die Mandeln|миндалины|Die Tonsillen sind gerötet und vergrößert.|Миндалины покрасневшие и увеличенные.|Ihre Mandeln sind entzündet.|Ваши миндалины воспалены.|plOnly=1"
    ],
    krankheiten: [
      "B2|t|die Herzinsuffizienz|die Herzschwäche|сердечная недостаточность|Der Patient hat eine bekannte Herzinsuffizienz.|У пациента известная сердечная недостаточность.|Ihr Herz pumpt zu schwach, das nennt man Herzschwäche.|Ваше сердце качает слишком слабо, это называют сердечной недостаточностью.|",
      "B2|t|die Arrhythmie|der unregelmäßige Herzschlag|аритмия|Am Monitor zeigt sich eine Arrhythmie.|На мониторе видна аритмия.|Ihr Herz schlägt unregelmäßig.|Ваше сердце бьётся неравномерно.|",
      "C1|t|die Angina pectoris|die Brustenge|стенокардия|Bei Belastung hat sie typische Angina pectoris.|При нагрузке у неё типичная стенокардия.|Spüren Sie beim Gehen ein Engegefühl in der Brust?|Вы чувствуете сдавление в груди при ходьбе?|",
      "C1|t|die Arteriosklerose|die Arterienverkalkung|атеросклероз|Die Arteriosklerose betrifft vor allem die Beinarterien.|Атеросклероз поражает прежде всего артерии ног.|Ihre Blutgefäße sind verkalkt und eng.|Ваши сосуды обызвествлены и сужены.|",
      "B2|t|die Lungenembolie|das Blutgerinnsel in der Lunge|тромбоэмболия лёгочной артерии|Bei Verdacht auf Lungenembolie machen wir sofort eine Computertomographie.|При подозрении на ТЭЛА мы сразу делаем КТ.|Ein Blutgerinnsel ist in die Lunge gewandert.|Сгусток крови попал в лёгкие.|img=lungenembolie",
      "B2|t|die Bronchitis|die Entzündung der Bronchien|бронхит|Er hat eine akute Bronchitis.|У него острый бронхит.|Ihre Bronchien sind entzündet, deshalb husten Sie.|Ваши бронхи воспалены, поэтому вы кашляете.|img=bronchitis",
      "C1|t|das Bronchialkarzinom|der Lungenkrebs|рак лёгкого|Die Biopsie bestätigt ein Bronchialkarzinom.|Биопсия подтвердила рак лёгкого.|Leider ist es Lungenkrebs.|К сожалению, это рак лёгкого.|img=lungenkrebs",
      "C1|t|der Pneumothorax|die zusammengefallene Lunge|пневмоторакс|Im Röntgen sieht man einen Pneumothorax rechts.|На рентгене виден пневмоторакс справа.|Ein Teil Ihrer Lunge ist zusammengefallen.|Часть вашего лёгкого спалась.|img=pneumothorax",
      "B2|t|die Niereninsuffizienz|die Nierenschwäche|почечная недостаточность|Die Niereninsuffizienz hat sich verschlechtert.|Почечная недостаточность ухудшилась.|Ihre Nieren arbeiten nicht mehr richtig.|Ваши почки работают уже не так, как надо.|",
      "C1|t|die Leberzirrhose|die Schrumpfleber|цирроз печени|Die Leberzirrhose ist durch Alkohol entstanden.|Цирроз печени развился из-за алкоголя.|Ihre Leber ist vernarbt und geschrumpft.|Ваша печень покрыта рубцами и сморщилась.|img=zirrhose",
      "B2|t|die Hepatitis|die Leberentzündung|гепатит|Die Laborwerte sprechen für eine Hepatitis.|Анализы указывают на гепатит.|Ihre Leber ist entzündet.|Ваша печень воспалена.|",
      "B2|t|die Gastritis|die Magenschleimhautentzündung|гастрит|Die Gastroskopie zeigt eine Gastritis.|Гастроскопия показала гастрит.|Ihre Magenschleimhaut ist entzündet.|Слизистая вашего желудка воспалена.|",
      "C1|t|das Ulcus ventriculi|das Magengeschwür|язва желудка|In der Gastroskopie zeigt sich ein Ulcus ventriculi.|При гастроскопии видна язва желудка.|Sie haben ein Geschwür im Magen.|У вас язва в желудке.|img=magengeschwuer",
      "B2|t|die Refluxkrankheit|das ständige Sodbrennen|рефлюксная болезнь|Die Refluxkrankheit wird mit Säureblockern behandelt.|Рефлюксную болезнь лечат препаратами, снижающими кислотность.|Die Magensäure steigt in die Speiseröhre, deshalb haben Sie Sodbrennen.|Желудочная кислота поднимается в пищевод, поэтому у вас изжога.|img=reflux",
      "B2|t|die Appendizitis|die Blinddarmentzündung|аппендицит|Der Verdacht auf Appendizitis hat sich bestätigt.|Подозрение на аппендицит подтвердилось.|Sie haben eine Blinddarmentzündung.|У вас аппендицит.|",
      "C1|t|die Cholelithiasis|die Gallensteine|желчнокаменная болезнь|Im Ultraschall zeigt sich eine Cholelithiasis.|На УЗИ видна желчнокаменная болезнь.|In Ihrer Gallenblase sind Steine.|В вашем жёлчном пузыре камни.|img=gallensteine",
      "C1|t|die Pankreatitis|die Bauchspeicheldrüsenentzündung|панкреатит|Bei einer Pankreatitis ist die Lipase stark erhöht.|При панкреатите липаза сильно повышена.|Ihre Bauchspeicheldrüse ist entzündet.|Ваша поджелудочная железа воспалена.|",
      "C1|t|der Ileus|der Darmverschluss|кишечная непроходимость|Der Patient wird wegen eines Ileus operiert.|Пациента оперируют из-за кишечной непроходимости.|Ihr Darm ist verschlossen, der Stuhl kommt nicht durch.|Ваш кишечник непроходим, стул не проходит.|",
      "C1|t|der Morbus Crohn|die chronische Darmentzündung|болезнь Крона|Sie leidet seit Jahren an Morbus Crohn.|Она много лет болеет болезнью Крона.|Ihr Darm ist immer wieder entzündet.|Ваш кишечник снова и снова воспаляется.|img=crohn",
      "C1|t|die Hiatushernie|der Zwerchfellbruch|грыжа пищеводного отверстия диафрагмы|Die Hiatushernie verursacht den Reflux.|Грыжа пищеводного отверстия вызывает рефлюкс.|Ein Teil des Magens ist durch das Zwerchfell nach oben gerutscht.|Часть желудка сместилась вверх через диафрагму.|img=hiatushernie",
      "B2|t|die Osteoporose|der Knochenschwund|остеопороз|Bei Osteoporose ist jeder Sturz besonders gefährlich.|При остеопорозе любое падение особенно опасно.|Ihre Knochen sind dünn und brechen leichter.|Ваши кости истончены и легче ломаются.|img=osteoporose",
      "B2|t|die Arthritis|die Gelenkentzündung|артрит|Die Arthritis betrifft beide Handgelenke.|Артрит поражает оба лучезапястных сустава.|Ihre Gelenke sind entzündet.|Ваши суставы воспалены.|img=arthritis",
      "C1|t|der Diskusprolaps|der Bandscheibenvorfall|грыжа межпозвонкового диска|Die Magnetresonanztomographie zeigt einen Diskusprolaps.|МРТ показывает грыжу диска.|Sie haben einen Bandscheibenvorfall im unteren Rücken.|У вас грыжа диска в пояснице.|img=bandscheibenvorfall",
      "C1|t|die Skoliose|die verkrümmte Wirbelsäule|сколиоз|Die Skoliose ist seit der Jugend bekannt.|Сколиоз известен с юности.|Ihre Wirbelsäule ist seitlich verkrümmt.|Ваш позвоночник искривлён вбок.|img=skoliose",
      "C1|t|die Schenkelhalsfraktur|der Bruch am Oberschenkelhals|перелом шейки бедра|Nach dem Sturz wurde eine Schenkelhalsfraktur festgestellt.|После падения обнаружили перелом шейки бедра.|Ihre Hüfte ist gebrochen, genau am Oberschenkelhals.|У вас перелом в области бедра, а именно шейки бедра.|",
      "C1|t|der Hirninfarkt|der Schlaganfall durch ein Gerinnsel|ишемический инсульт|Die Computertomographie zeigt einen frischen Hirninfarkt.|КТ показывает свежий ишемический инсульт.|Ein Blutgerinnsel hat ein Gefäß im Gehirn verschlossen.|Сгусток крови закупорил сосуд в мозге.|img=hirninfarkt",
      "C1|t|die intrazerebrale Blutung|die Hirnblutung|внутримозговое кровоизлияние|Die Bildgebung zeigt eine intrazerebrale Blutung.|Визуализация показывает внутримозговое кровоизлияние.|Im Gehirn ist ein Blutgefäß geplatzt.|В мозге лопнул кровеносный сосуд.|img=hirnblutung",
      "B2|t|die Commotio cerebri|die Gehirnerschütterung|сотрясение мозга|Nach dem Sturz besteht der Verdacht auf Commotio cerebri.|После падения есть подозрение на сотрясение мозга.|Sie haben wahrscheinlich eine Gehirnerschütterung.|У вас, вероятно, сотрясение мозга.|",
      "C1|t|die Hemiparese|die halbseitige Lähmung|гемипарез, слабость одной стороны тела|Seit dem Schlaganfall besteht eine Hemiparese rechts.|После инсульта сохраняется правосторонний гемипарез.|Ihre rechte Körperseite ist geschwächt.|Правая сторона вашего тела ослаблена.|",
      "C1|t|die Aphasie|die Sprachstörung|афазия|Die Patientin hat eine Aphasie und versteht nur einfache Sätze.|У пациентки афазия, она понимает только простые предложения.|Nach dem Schlaganfall fällt Ihnen das Sprechen schwer.|После инсульта вам трудно говорить.|",
      "B2|t|die Demenz|der geistige Abbau|деменция|Der Patient hat eine fortgeschrittene Demenz.|У пациента выраженная деменция.|Ihr Vater wird immer vergesslicher.|Ваш отец становится всё более забывчивым.|img=demenz",
      "C1|t|das Delir|die akute Verwirrtheit|делирий, острая спутанность сознания|Nach der Operation entwickelte er ein Delir.|После операции у него развился делирий.|Ihre Mutter ist nach der Operation plötzlich verwirrt.|Ваша мама после операции внезапно стала спутанной.|",
      "B2|t|die Epilepsie|das Krampfleiden|эпилепсия|Er nimmt Medikamente gegen seine Epilepsie.|Он принимает лекарства от эпилепсии.|Haben Sie manchmal Krampfanfälle?|У вас бывают судорожные припадки?|",
      "C1|t|die Hypothyreose|die Schilddrüsenunterfunktion|гипотиреоз|Die Hypothyreose wird mit Hormontabletten behandelt.|Гипотиреоз лечат гормональными таблетками.|Ihre Schilddrüse arbeitet zu langsam.|Ваша щитовидная железа работает слишком медленно.|",
      "C1|t|die Hyperthyreose|die Schilddrüsenüberfunktion|гипертиреоз|Bei einer Hyperthyreose ist der Puls oft schnell.|При гипертиреозе пульс часто быстрый.|Ihre Schilddrüse arbeitet zu stark.|Ваша щитовидная железа работает слишком активно.|",
      "B2|t|das Karzinom|der Krebs|карцинома, рак|Die Biopsie zeigt ein Karzinom.|Биопсия показала карциному.|Die Gewebeprobe hat leider Krebs gezeigt.|Анализ ткани, к сожалению, показал рак.|",
      "C1|t|die Metastase|die Tochtergeschwulst|метастаз|In der Leber findet sich eine Metastase.|В печени обнаружен метастаз.|Der Krebs hat sich in die Leber ausgebreitet.|Рак распространился на печень.|",
      "C1|t|die Nephrolithiasis|die Nierensteine|мочекаменная болезнь|Er kommt mit Koliken bei bekannter Nephrolithiasis.|Он поступил с коликами при известной мочекаменной болезни.|Sie haben Steine in der Niere.|У вас камни в почке.|",
      "C1|t|die Pyelonephritis|die Nierenbeckenentzündung|пиелонефрит|Die Pyelonephritis wird mit Antibiotika in die Vene behandelt.|Пиелонефрит лечат антибиотиками внутривенно.|Ihr Nierenbecken ist entzündet.|Ваша почечная лоханка воспалена.|",
      "C1|t|das Erysipel|die Wundrose|рожа, рожистое воспаление|Am Unterschenkel besteht ein Erysipel.|На голени рожистое воспаление.|Die Haut am Bein ist rot, heiß und entzündet.|Кожа на ноге красная, горячая и воспалённая.|",
      "B2|t|der Herpes zoster|die Gürtelrose|опоясывающий лишай|Der Herpes zoster zeigt sich rechts am Rumpf.|Опоясывающий лишай справа на туловище.|Sie haben eine Gürtelrose.|У вас опоясывающий лишай.|",
      "B2|t|die Insomnie|die Schlaflosigkeit|бессонница|Die Patientin klagt über Insomnie.|Пациентка жалуется на бессонницу.|Können Sie nachts schlecht schlafen?|Вам плохо спится по ночам?|",
      "C1|t|die Inappetenz|die Appetitlosigkeit|отсутствие аппетита|Seit einer Woche besteht Inappetenz.|Уже неделю нет аппетита.|Haben Sie keinen Hunger?|Вам не хочется есть?|"
    ],
    eingriffe: [
      "B2|t|die Computertomographie|die Röntgen-Schichtaufnahme|компьютерная томография|Für heute ist eine Computertomographie vom Kopf geplant.|На сегодня запланирована КТ головы.|Wir machen Schichtbilder von Ihrem Kopf mit Röntgenstrahlen.|Мы сделаем послойные снимки вашей головы рентгеновскими лучами.|img=ct",
      "B2|t|die Magnetresonanztomographie|die Untersuchung in der Röhre|магнитно-резонансная томография|Die Magnetresonanztomographie dauert etwa dreißig Minuten.|МРТ длится около тридцати минут.|Sie liegen in einer Röhre. Es ist laut, aber es tut nicht weh.|Вы лежите в трубе. Будет шумно, но не больно.|img=mrt",
      "B2|t|das Thoraxröntgen|das Röntgenbild der Lunge|рентген грудной клетки|Das Thoraxröntgen zeigt keine Pneumonie.|Рентген грудной клетки пневмонию не показал.|Auf dem Röntgenbild ist Ihre Lunge frei.|На рентгеновском снимке ваши лёгкие чистые.|img=thoraxroentgen",
      "C1|t|die Echokardiographie|der Herzultraschall|эхокардиография|Die Echokardiographie zeigt eine gute Pumpfunktion.|ЭхоКГ показывает хорошую насосную функцию.|Wir schauen uns Ihr Herz mit Ultraschall an.|Мы посмотрим ваше сердце с помощью УЗИ.|img=echokardiographie",
      "B2|t|die Endoskopie|die Spiegelung|эндоскопия|Für die Endoskopie muss der Patient nüchtern sein.|Для эндоскопии пациент должен быть натощак.|Wir schauen mit einem dünnen Schlauch und einer Kamera hinein.|Мы заглянем внутрь тонкой трубкой с камерой.|img=endoskop",
      "C1|t|die Spirometrie|der Lungenfunktionstest|спирометрия|Die Spirometrie zeigt eine Verengung der Atemwege.|Спирометрия показывает сужение дыхательных путей.|Bitte atmen Sie tief ein und dann so fest wie möglich aus.|Пожалуйста, глубоко вдохните, а потом выдохните как можно сильнее.|",
      "C1|t|die Bronchoskopie|die Lungenspiegelung|бронхоскопия|Bei der Bronchoskopie wird eine Probe entnommen.|При бронхоскопии берут пробу.|Wir schauen mit einer Kamera in Ihre Luftwege.|Мы посмотрим камерой в ваши дыхательные пути.|",
      "C1|t|die Zystoskopie|die Blasenspiegelung|цистоскопия|Die Zystoskopie ist für morgen geplant.|Цистоскопия запланирована на завтра.|Morgen schauen wir mit einer kleinen Kamera in Ihre Blase.|Завтра мы посмотрим маленькой камерой в ваш мочевой пузырь.|",
      "C1|t|die Laparoskopie|die Bauchspiegelung|лапароскопия|Die Operation erfolgt per Laparoskopie.|Операцию проводят лапароскопически.|Wir operieren durch kleine Schnitte mit einer Kamera.|Мы оперируем через маленькие разрезы с камерой.|",
      "B2|t|die Biopsie|die Gewebeprobe|биопсия|Bei der Magenspiegelung wurde eine Biopsie entnommen.|При гастроскопии взяли биопсию.|Wir nehmen ein kleines Stück Gewebe zur Untersuchung.|Мы возьмём маленький кусочек ткани для исследования.|",
      "B2|t|die Punktion|der Einstich mit einer Nadel|пункция|Die Punktion des Kniegelenks erfolgt steril.|Пункция коленного сустава проводится стерильно.|Ich steche mit einer dünnen Nadel in das Gelenk.|Я введу тонкую иглу в сустав.|",
      "C1|t|die Koronarangiographie|die Herzkatheteruntersuchung|коронарография|Die Koronarangiographie zeigt eine Engstelle.|Коронарография показывает сужение.|Wir schieben einen dünnen Schlauch von der Leiste bis zum Herzen.|Мы проведём тонкую трубку от паха до сердца.|img=herzkatheter",
      "C1|t|die Stentimplantation|das Einsetzen einer Gefäßstütze|установка стента|Nach der Stentimplantation ist das Gefäß wieder offen.|После установки стента сосуд снова проходим.|Wir setzen eine kleine Stütze ein, damit das Gefäß offen bleibt.|Мы поставим маленькую опору, чтобы сосуд оставался открытым.|img=stent",
      "C1|t|die Schrittmacherimplantation|das Einsetzen eines Herzschrittmachers|имплантация кардиостимулятора|Die Schrittmacherimplantation verlief ohne Komplikationen.|Имплантация кардиостимулятора прошла без осложнений.|Wir setzen Ihnen einen Herzschrittmacher unter die Haut.|Мы установим вам кардиостимулятор под кожу.|img=schrittmacher",
      "B2|t|die Anästhesie|die Betäubung|анестезия, обезболивание|Vor der Operation kommt die Anästhesie zum Aufklärungsgespräch.|Перед операцией анестезиолог придёт для разъяснительной беседы.|Sie bekommen eine Betäubung und spüren nichts.|Вам сделают обезболивание, и вы ничего не почувствуете.|",
      "C1|t|die Periduralanästhesie|die Betäubung über einen Schlauch im Rücken|эпидуральная анестезия|Nach der Operation bekommt sie eine Periduralanästhesie gegen die Schmerzen.|После операции ей проводят эпидуральную анестезию от боли.|Über einen dünnen Schlauch im Rücken bekommen Sie das Schmerzmittel.|Через тонкую трубку в спине вы получаете обезболивающее.|img=pda",
      "C1|t|die Intubation|das Einführen des Beatmungsschlauchs|интубация|Nach der Intubation wird der Patient beatmet.|После интубации пациента подключают к ИВЛ.|Während der Narkose atmen Sie über einen Schlauch.|Во время наркоза вы дышите через трубку.|",
      "B2|t|die Transfusion|die Blutübertragung|переливание крови|Wegen des niedrigen Hämoglobins ist eine Transfusion geplant.|Из-за низкого гемоглобина запланировано переливание.|Sie bekommen heute eine Blutkonserve.|Сегодня вам перельют донорскую кровь.|",
      "B2|t|die Dialyse|die Blutwäsche|диализ|Er geht dreimal pro Woche zur Dialyse.|Он ходит на диализ три раза в неделю.|Das Gerät reinigt Ihr Blut, weil die Nieren das nicht mehr schaffen.|Аппарат очищает вашу кровь, потому что почки больше не справляются.|img=dialyse",
      "C1|t|die Appendektomie|die Blinddarmoperation|аппендэктомия|Die Appendektomie verlief ohne Komplikationen.|Аппендэктомия прошла без осложнений.|Wir entfernen Ihren entzündeten Blinddarm.|Мы удалим ваш воспалённый аппендикс.|",
      "C1|t|die Cholezystektomie|die Entfernung der Gallenblase|холецистэктомия|Die Cholezystektomie ist für Donnerstag geplant.|Холецистэктомия запланирована на четверг.|Wir nehmen Ihre Gallenblase mit den Steinen heraus.|Мы удалим ваш жёлчный пузырь вместе с камнями.|",
      "C1|t|die Endoprothese|das künstliche Gelenk|эндопротез|Nach der Endoprothese der Hüfte beginnt die Mobilisation am ersten Tag.|После эндопротезирования тазобедренного сустава мобилизация начинается в первый день.|Sie bekommen ein künstliches Hüftgelenk.|Вам поставят искусственный тазобедренный сустав.|img=endoprothese",
      "C1|t|die Osteosynthese|die Verschraubung des Knochens|остеосинтез|Die Fraktur wurde mit einer Osteosynthese versorgt.|Перелом лечили остеосинтезом.|Der Knochen wird mit einer Platte und Schrauben fixiert.|Кость фиксируют пластиной и винтами.|",
      "B2|t|die Amputation|die Abnahme eines Körperteils|ампутация|Wegen der Durchblutungsstörung war eine Amputation nötig.|Из-за нарушения кровообращения понадобилась ампутация.|Leider musste die Zehe entfernt werden.|К сожалению, палец ноги пришлось удалить.|",
      "C1|t|die Inzision|der Schnitt|разрез|Der Abszess wurde durch eine Inzision eröffnet.|Абсцесс вскрыли разрезом.|Wir machen einen kleinen Schnitt, damit der Eiter abfließt.|Мы сделаем маленький разрез, чтобы гной вытек.|",
      "B2|t|die Drainage|der Ableitungsschlauch|дренаж|Über die Drainage kommt nur wenig Wundsekret.|По дренажу отходит немного раневого отделяемого.|Über diesen Schlauch läuft Wundflüssigkeit ab.|По этой трубке оттекает раневая жидкость.|",
      "C1|t|die Tracheotomie|der Luftröhrenschnitt|трахеотомия|Nach langer Beatmung wurde eine Tracheotomie gemacht.|После длительной ИВЛ сделали трахеотомию.|Sie atmen über eine Öffnung am Hals.|Вы дышите через отверстие на шее.|",
      "C1|t|die Antikoagulation|die Blutverdünnung|антикоагуляция, разжижение крови|Vor der Operation wird die Antikoagulation pausiert.|Перед операцией антикоагулянты временно отменяют.|Der Arzt sagt Ihnen, wann Sie den Blutverdünner pausieren.|Врач скажет вам, когда сделать перерыв в приёме разжижающего кровь средства.|",
      "B2|t|die Chemotherapie|die Behandlung mit Krebsmedikamenten|химиотерапия|Der nächste Zyklus der Chemotherapie beginnt am Montag.|Следующий курс химиотерапии начинается в понедельник.|Sie bekommen Medikamente gegen den Krebs über die Vene.|Вы получаете лекарства против рака через вену.|",
      "C1|t|die Radiatio|die Bestrahlung|лучевая терапия|Nach der Operation folgt eine Radiatio.|После операции следует лучевая терапия.|Nach der Operation bekommen Sie eine Bestrahlung.|После операции вам проведут облучение.|",
      "B2|t|die Physiotherapie|die Krankengymnastik|физиотерапия, лечебная физкультура|Die Physiotherapie kommt täglich zur Mobilisation.|Физиотерапевт приходит ежедневно для мобилизации.|Heute kommt die Krankengymnastin und übt mit Ihnen das Gehen.|Сегодня придёт инструктор ЛФК и потренирует с вами ходьбу.|",
      "B2|t|die Ergotherapie|das Training für den Alltag|эрготерапия|Die Ergotherapie übt nach dem Schlaganfall das Anziehen.|После инсульта эрготерапевт тренирует одевание.|Wir üben, wie Sie sich wieder selbst anziehen.|Мы потренируемся, как снова самостоятельно одеваться.|",
      "C1|t|die Logopädie|die Sprachtherapie|логопедия|Wegen der Aphasie bekommt sie täglich Logopädie.|Из-за афазии она ежедневно занимается с логопедом.|Die Sprachtherapeutin übt mit Ihnen das Sprechen und Schlucken.|Логопед тренирует с вами речь и глотание.|"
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
        } else if (kind === 'u') {
          var said = splitArticle(f[2]);
          c = { de: said.de, article: said.article, alltag: f[3], ru: f[4], exDe: f[5] || '', exRu: f[6] || '', type: 'colloq',
            pos: said.article ? 'noun' : 'colloq' };
          Object.assign(c, extras(f[7]));
          c.plOnly = !!c.plOnly;
        } else if (kind === 'k') {
          c = { de: f[2], article: '', alltag: f[3], ru: f[4], exDe: f[5] || '', exRu: f[6] || '', type: 'abbr', pos: 'abbr' };
          Object.assign(c, extras(f[7]));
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
    zunge: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Langue.png', title: 'langue' },
    blutdruckmessgeraet: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Tensiometre_01.png', title: 'Tensiomètre' },
    blutzuckermessgeraet: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/glucometre.png', title: 'Glucomètre' },
    stechhilfe: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/autopiqueur.png', title: 'Autopiqueur' },
    waage: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Pese_personnes.png', title: 'Pèse-personnes' },
    stethoskop: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/stethoscope.png', title: 'Stéthoscope' },
    ekg: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/ECG_enregistreur.png', title: 'ECG enregistreur' },
    tablette: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/comprime1.png', title: 'Comprimé' },
    kapsel: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/gelule.png', title: 'Gélule' },
    brausetablette: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/effervescent.png', title: 'Effervescent' },
    augentropfen: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Collyre.png', title: 'Collyre' },
    spray: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Spray.png', title: 'Spray' },
    inhalator: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Inhalateur.png', title: 'Inhalateur' },
    salbe: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/pommade.png', title: 'Pommade' },
    saft: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/sirop.png', title: 'Sirop' },
    zaepfchen: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/suppo.png', title: 'Suppositoire' },
    pflaster: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/patch.png', title: 'Patch' },
    tropfen: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/pipette.png', title: 'Pipette' },
    spritze: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Seringue2.png', title: 'Seringue' },
    packung: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/blister.png', title: 'Blister' },
    rollstuhl: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/fauteuil_roulant.png', title: 'Fauteuil roulant' },
    gehgestell: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Deambulateur.png', title: 'Déambulateur' },
    kruecken: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Bequilles.png', title: 'Béquilles' },
    armschlinge: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Echarpe_bras_platre.png', title: 'Bras dans le plâtre' },
    urinbecher: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Flacon_urine.png', title: 'Flacon urine' },
    infusionsbeutel: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Perfusion_poche.png', title: 'Perfusion poche' },
    infusionsstaender: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Perfusion_pied.png', title: 'Perfusion pied' },
    defibrillator: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/defibrillateur.png', title: 'Défibrillateur' },
    rettungswagen: { src: 'https://smart.servier.com/wp-content/uploads/2025/06/Ambulance.png', title: 'Ambulance' },
    trage: { src: 'https://smart.servier.com/wp-content/uploads/2025/06/Stretcher.png', title: 'Stretcher' },
    notfallkoffer: { src: 'https://smart.servier.com/wp-content/uploads/2025/06/Emergency-kit.png', title: 'Emergency kit' },
    kehlkopf: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Larynx.png', title: 'larynx' },
    herzkammer: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/ventricule_01.png', title: 'Ventricule' },
    milz: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/rate.png', title: 'rate' },
    zwoelffingerdarm: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/duodenum.png', title: 'duodenum' },
    dickdarm: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/colon.png', title: 'colon' },
    gebaermutter: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/uterus_1.png', title: 'Utérus' },
    kleinhirn: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Cervelet1.png', title: 'Cervelet' },
    netzhaut: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Oeil_retino1.png', title: 'Oeil' },
    lungenembolie: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Embolie_pulmonaire_01.png', title: 'Embolie pulmonaire' },
    bronchitis: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/bronche_infla.png', title: 'Inflammation des bronches' },
    lungenkrebs: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Cancer_poumons.png', title: 'cancer du poumon' },
    pneumothorax: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Pneumothorax1.png', title: 'Pneumothorax' },
    zirrhose: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Foie_cirrhotique-2048x1275.png', title: 'foie cirrhotique' },
    magengeschwuer: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/ulcere_estomac.png', title: 'ulcère de l\'estomac' },
    reflux: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/RGO1.png', title: 'Reflux gastrointestinal' },
    gallensteine: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Lithiase1.png', title: 'lithiase' },
    crohn: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Colon_Crohn.png', title: 'colon (maladie de Crohn)' },
    hiatushernie: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Hernie_hiatale.png', title: 'hernie hiatale' },
    osteoporose: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Osteoporose01.png', title: 'Ostéoporose' },
    arthritis: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Articulation_arthrite.png', title: 'Articulation arthrite' },
    bandscheibenvorfall: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Hernie_discale.png', title: 'Hernie discale' },
    skoliose: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Colonne_scoliose.png', title: 'Colonne vertébrale scoliose' },
    hirninfarkt: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/AVC_thrombo.png', title: 'AVC' },
    hirnblutung: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/AVC_hemo.png', title: 'AVC hemo' },
    demenz: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Alzheimer1.png', title: 'Alzheimer' },
    ct: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/scanner.png', title: 'Scanner' },
    mrt: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/IRM.png', title: 'IRM' },
    thoraxroentgen: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Radio_thorax.png', title: 'Radiographie thorax' },
    echokardiographie: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Echographie.png', title: 'Echographie' },
    endoskop: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Endoscopie1.png', title: 'Endoscopie' },
    herzkatheter: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/catheter_01.png', title: 'Angioplastie' },
    stent: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/catheter_03.png', title: 'Angioplastie' },
    schrittmacher: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/pacemaker_01.png', title: 'Pacemaker' },
    pda: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Espace_epidural.png', title: 'Espace épidural' },
    dialyse: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/dialyse.png', title: 'Dialyse' },
    endoprothese: { src: 'https://smart.servier.com/wp-content/uploads/2016/10/Prothese_totale_hanche.png', title: 'Prothèse totale hanche' }
  };

  /* Numbers by ear: a value is read aloud and typed in digits.
     kind|what is said|answer (variants split by ";")|Russian|how to read it, if not as written|a note
     kinds: rr, puls, temp, spo2, bz, af, zeit, nummer, gewicht, groesse, datum */
  var NUMBERS_RAW = [
    "rr|Der Blutdruck ist 135 zu 85.|135/85|Давление 135 на 85.",
    "rr|Der Blutdruck ist 160 zu 95, ich informiere den Arzt.|160/95|Давление 160 на 95, я сообщу врачу.",
    "rr|Der Blutdruck liegt bei 110 zu 70.|110/70|Давление около 110 на 70.",
    "rr|Der Blutdruck war heute früh 128 zu 76.|128/76|Сегодня утром давление было 128 на 76.",
    "rr|Sie hat einen Blutdruck von 95 zu 60.|95/60|У неё давление 95 на 60.",
    "rr|Der Blutdruck ist auf 180 zu 100 gestiegen.|180/100|Давление поднялось до 180 на 100.",
    "rr|Der Blutdruck ist 122 zu 82.|122/82|Давление 122 на 82.",
    "rr|Der Blutdruck ist 140 zu 88.|140/88|Давление 140 на 88.",
    "puls|Der Puls ist 92.|92|Пульс 92.",
    "puls|Der Puls liegt bei 58.|58|Пульс около 58.",
    "puls|Der Puls ist 104 und unregelmäßig.|104|Пульс 104, неритмичный.",
    "puls|Sein Puls ist 76.|76|Его пульс 76.",
    "puls|Der Puls ist auf 120 gestiegen.|120|Пульс поднялся до 120.",
    "puls|Der Puls ist 67.|67|Пульс 67.",
    "temp|Die Temperatur ist 38,4 Grad.|38,4|Температура 38,4 градуса.",
    "temp|Sie hat 39,2 Grad Fieber.|39,2|У неё температура 39,2.",
    "temp|Die Temperatur ist 36,8 Grad.|36,8|Температура 36,8 градуса.",
    "temp|Die Temperatur ist mit 37,5 Grad leicht erhöht.|37,5|Температура немного повышена: 37,5 градуса.",
    "temp|Er hat nur 35,9 Grad.|35,9|У него всего 35,9 градуса.",
    "temp|Die Temperatur ist auf 40,1 Grad gestiegen.|40,1|Температура поднялась до 40,1 градуса.",
    "spo2|Die Sättigung ist 94 Prozent.|94|Сатурация 94 процента.",
    "spo2|Die Sauerstoffsättigung liegt bei 88 Prozent.|88|Насыщение кислородом около 88 процентов.",
    "spo2|Die Sättigung ist 97 Prozent.|97|Сатурация 97 процентов.",
    "spo2|Die Sättigung ist auf 91 Prozent gefallen.|91|Сатурация упала до 91 процента.",
    "bz|Der Blutzucker ist 186.|186|Сахар в крови 186.",
    "bz|Der Blutzucker ist nur 64.|64|Сахар в крови всего 64.",
    "bz|Der Blutzucker vor dem Essen ist 112.|112|Сахар в крови перед едой 112.",
    "bz|Der Blutzucker ist 243.|243|Сахар в крови 243.",
    "bz|Der Nüchternblutzucker ist 98.|98|Сахар натощак 98.",
    "af|Die Atemfrequenz ist 22 pro Minute.|22|Частота дыхания 22 в минуту.",
    "af|Er atmet 16 Mal pro Minute.|16|Он делает 16 вдохов в минуту.",
    "af|Die Atemfrequenz ist 28, die Patientin ist kurzatmig.|28|Частота дыхания 28, у пациентки одышка.",
    "zeit|Die Visite ist um halb drei.|2:30;14:30|Обход в половине третьего.||halb drei = 2:30: половина до трёх",
    "zeit|Das Frühstück kommt um Viertel nach sieben.|7:15;19:15|Завтрак будет в четверть восьмого.",
    "zeit|Die Operation beginnt um dreiviertel neun.|8:45;20:45|Операция начинается без четверти девять.||dreiviertel neun = 8:45, так говорят в Австрии",
    "zeit|Die Übergabe ist um Viertel vor zwei.|1:45;13:45|Передача смены без четверти два.",
    "zeit|Der Nachtdienst beginnt um 19 Uhr.|19:00|Ночная смена начинается в 19 часов.",
    "zeit|Der Termin ist um 10 Uhr 20.|10:20|Приём в 10:20.",
    "zeit|Kommen Sie bitte um halb acht nüchtern.|7:30;19:30|Приходите, пожалуйста, в половине восьмого натощак.||nüchtern = натощак",
    "zeit|Die Besuchszeit endet um 20 Uhr.|20:00|Время посещений заканчивается в 20 часов.",
    "zeit|Die Infusion läuft bis Viertel nach elf.|11:15;23:15|Капельница идёт до четверти двенадцатого.",
    "zeit|Um viertel zwölf kommt das Mittagessen.|11:15;23:15|В четверть двенадцатого будет обед.||viertel zwölf = 11:15, так говорят в Австрии",
    "nummer|Der Patient liegt in Zimmer 214.|214|Пациент лежит в палате 214.",
    "nummer|Bitte gehen Sie in Zimmer 307.|307|Пожалуйста, пройдите в палату 307.",
    "nummer|Die Durchwahl der Station ist 4718.|4718|Добавочный номер отделения 4718.|Die Durchwahl der Station ist vier, sieben, eins, acht.",
    "nummer|Die Rettung erreichen Sie unter 144.|144|Скорую помощь можно вызвать по номеру 144.",
    "nummer|Die Gesundheitshotline hat die Nummer 1450.|1450|У горячей линии здоровья номер 1450.",
    "nummer|Frau Gruber liegt im Bett 3.|3|Госпожа Грубер лежит на кровати 3.",
    "gewicht|Sie wiegt 68 Kilo.|68|Она весит 68 килограммов.",
    "gewicht|Er hat 4 Kilo abgenommen.|4|Он похудел на 4 килограмма.",
    "gewicht|Das Gewicht ist 82,5 Kilo.|82,5|Вес 82,5 килограмма.",
    "groesse|Er ist 1,82 Meter groß.|1,82|Его рост 1,82 метра.|Er ist ein Meter zweiundachtzig groß.",
    "groesse|Sie ist 1,65 Meter groß.|1,65|Её рост 1,65 метра.|Sie ist eins fünfundsechzig groß.",
    "datum|Ich bin am 14. März 1956 geboren.|14.3.1956|Я родилась 14 марта 1956 года.|Ich bin am vierzehnten März neunzehnhundertsechsundfünfzig geboren.",
    "datum|Geboren bin ich am 3. Jänner 1948.|3.1.1948|Я родился 3 января 1948 года.|Geboren bin ich am dritten Jänner neunzehnhundertachtundvierzig.|Jänner = Januar, так говорят в Австрии",
    "datum|Mein Geburtsdatum ist der 27. Juli 1971.|27.7.1971|Моя дата рождения 27 июля 1971 года.|Mein Geburtsdatum ist der siebenundzwanzigste Juli neunzehnhunderteinundsiebzig.",
    "datum|Ich bin am 9. Feber 1939 geboren.|9.2.1939|Я родилась 9 февраля 1939 года.|Ich bin am neunten Feber neunzehnhundertneununddreißig geboren.|Feber = Februar, так говорят в Австрии"
  ];

  function buildNumbers() {
    return NUMBERS_RAW.map(function (line) {
      var f = line.split('|');
      return { id: idOf(f[1]).replace(/^m_/, 'n_'), kind: f[0], de: f[1], answer: f[2], ru: f[3], say: f[4] || '', note: f[5] || '' };
    });
  }

  /* Dialogues: a conversation step by step. P = what the patient says (German|Russian|how to read
     it aloud, if not as written), S = your turn: the phrase of a situation card|what happens (DE)|(RU).
     The choices of a step are the card's right phrase and its two wrong variants. */
  var DIALOGS_RAW = [
    { id: 'aufnahme', de: 'Aufnahme auf der Station', ru: 'Поступление в отделение', about: 'Знакомство, проверка данных, аллергии, кнопка вызова', lines: [
      "P|Grüß Gott. Ich soll heute hier aufgenommen werden.|Здравствуйте. Меня сегодня должны здесь положить.",
      "S|Guten Tag, mein Name ist Anna, ich bin heute Ihre Pflegerin.|Ein neuer Patient steht an der Tür. Stellen Sie sich vor.|Новый пациент стоит у двери. Представьтесь.",
      "P|Freut mich. Ich heiße Karl Huber.|Очень приятно. Меня зовут Карл Хубер.",
      "S|Darf ich Ihren Namen und Ihr Geburtsdatum kontrollieren?|Für das Patientenarmband prüfen Sie Name und Geburtsdatum.|Для браслета пациента вы проверяете имя и дату рождения.",
      "P|Karl Huber, geboren am 3. Jänner 1948.|Карл Хубер, родился 3 января 1948 года.|Karl Huber, geboren am dritten Jänner neunzehnhundertachtundvierzig.",
      "S|Das ist Ihr Bett, und hier ist die Klingel.|Zeigen Sie Herrn Huber sein Bett und den Rufknopf.|Покажите господину Хуберу его кровать и кнопку вызова.",
      "P|Danke. Das Zimmer ist schön hell.|Спасибо. Палата очень светлая.",
      "S|Haben Sie Allergien?|Für die Aufnahme fragen Sie nach Allergien.|Для оформления вы спрашиваете об аллергиях.",
      "P|Ja, gegen Penicillin.|Да, на пенициллин.",
      "S|Nehmen Sie regelmäßig Medikamente?|Fragen Sie, ob Herr Huber jeden Tag Medikamente nimmt.|Спросите, принимает ли господин Хубер лекарства каждый день.",
      "P|Ja, jeden Morgen eine Tablette für den Blutdruck.|Да, каждое утро таблетку от давления.",
      "S|Wen sollen wir im Notfall anrufen?|Sie brauchen noch eine Kontaktperson.|Вам ещё нужно контактное лицо.",
      "P|Meine Tochter. Ihre Nummer steht auf dem Zettel.|Мою дочь. Её номер на этом листке.",
      "S|Wenn Sie etwas brauchen, läuten Sie bitte.|Sie gehen hinaus. Sagen Sie, wie er Hilfe rufen kann.|Вы уходите. Скажите, как он может позвать помощь.",
      "P|Vielen Dank, Sie sind sehr freundlich.|Большое спасибо, вы очень любезны."
    ] },
    { id: 'morgen', de: 'Morgens im Zimmer', ru: 'Утром в палате', about: 'Самочувствие, сон, боль, давление, помощь с умыванием', lines: [
      "S|Wie geht es Ihnen heute?|Sie kommen morgens zu Frau Berger ins Zimmer.|Утром вы заходите в палату к госпоже Бергер.",
      "P|Ach, es geht so. Ich bin noch müde.|Да так себе. Я ещё не проснулась.",
      "S|Haben Sie gut geschlafen?|Fragen Sie nach der Nacht.|Спросите про ночь.",
      "P|Nicht so gut. In der Nacht hat mein Bauch wehgetan.|Не очень. Ночью у меня болел живот.",
      "S|Wo genau tut es weh?|Fragen Sie genau nach der Stelle.|Спросите, где именно болит.",
      "P|Hier unten, rechts neben dem Nabel.|Здесь внизу, справа от пупка.",
      "S|Wie würden Sie den Schmerz beschreiben?|Fragen Sie nach der Art der Schmerzen.|Спросите, какая это боль.",
      "P|Eher dumpf, aber manchmal sticht es.|Скорее тупая, но иногда колет.",
      "S|Ich messe jetzt Ihren Blutdruck.|Sie wollen die Vitalwerte messen. Sagen Sie es vorher.|Вы хотите измерить показатели. Скажите об этом заранее.",
      "P|Ist gut, machen Sie nur.|Хорошо, делайте.",
      "S|Ich messe jetzt Ihr Fieber.|Jetzt kommt die Temperatur.|Теперь температура.",
      "P|Mir ist auch ein bisschen kalt.|Мне ещё и немного холодно.",
      "S|Brauchen Sie Hilfe beim Waschen?|Frau Berger ist noch schwach. Bieten Sie Hilfe bei der Körperpflege an.|Госпожа Бергер ещё слаба. Предложите помощь с гигиеной.",
      "P|Ja, beim Rücken wäre das sehr nett.|Да, со спиной было бы очень хорошо."
    ] },
    { id: 'blut', de: 'Blutabnahme', ru: 'Забор крови', about: 'Объяснить, проверить пациента, кулак, укол, прижать', lines: [
      "S|Ich nehme Ihnen jetzt Blut ab.|Die Ärztin hat Laborwerte angeordnet. Sagen Sie Herrn Novak, was Sie jetzt machen.|Врач назначила анализы. Скажите господину Новаку, что вы сейчас будете делать.",
      "P|Oje, ich habe ein bisschen Angst vor Nadeln.|Ой, я немного боюсь иголок.",
      "S|Darf ich Ihren Namen und Ihr Geburtsdatum kontrollieren?|Prüfen Sie vorher, ob es der richtige Patient ist.|Сначала проверьте, тот ли это пациент.",
      "P|Peter Novak, geboren am 14. März 1956.|Петер Новак, родился 14 марта 1956 года.|Peter Novak, geboren am vierzehnten März neunzehnhundertsechsundfünfzig.",
      "S|Bitte machen Sie den Arm frei.|Der Ärmel vom Pullover ist im Weg.|Рукав свитера мешает.",
      "P|So, passt das?|Так подойдёт?",
      "S|Machen Sie bitte eine Faust.|Die Vene ist schlecht zu sehen.|Вену плохо видно.",
      "P|Gut, so?|Хорошо, так?",
      "S|Jetzt gibt es einen kleinen Stich.|Gleich kommt die Nadel.|Сейчас будет игла.",
      "P|Au! Na ja, war nicht so schlimm.|Ай! Ну, было не так страшно.",
      "S|Bitte drücken Sie hier kurz drauf.|Die Nadel ist draußen. Herr Novak soll auf den Tupfer drücken.|Игла вынута. Господин Новак должен прижать тампон.",
      "P|Danke, das haben Sie gut gemacht.|Спасибо, вы хорошо справились."
    ] },
    { id: 'bauch', de: 'Bauchschmerzen in der Notaufnahme', ru: 'Боль в животе в приёмном отделении', about: 'Причина, начало, иррадиация, тошнота, еда, позвать врача', lines: [
      "S|Was führt Sie zu uns?|Eine Frau kommt in die Notaufnahme und hält sich den Bauch.|Женщина приходит в приёмное отделение, держась за живот.",
      "P|Ich habe seit heute früh starke Bauchschmerzen.|С сегодняшнего утра у меня сильно болит живот.",
      "S|Haben die Schmerzen plötzlich angefangen?|Fragen Sie, wie die Schmerzen begonnen haben.|Спросите, как началась боль.",
      "P|Ja, ganz plötzlich, beim Frühstück.|Да, совсем внезапно, за завтраком.",
      "S|Strahlen die Schmerzen aus?|Fragen Sie, ob der Schmerz in eine andere Stelle zieht.|Спросите, отдаёт ли боль куда-то ещё.",
      "P|Ja, bis in den Rücken.|Да, отдаёт в спину.",
      "S|Ist Ihnen übel?|Die Patientin ist blass.|Пациентка бледная.",
      "P|Ja, und ich habe schon zweimal erbrochen.|Да, и меня уже дважды вырвало.",
      "S|Haben Sie schon etwas gegen die Schmerzen genommen?|Fragen Sie nach einem Schmerzmittel.|Спросите про обезболивающее.",
      "P|Nein, noch nichts.|Нет, пока ничего.",
      "S|Wann haben Sie zuletzt etwas gegessen?|Vielleicht braucht sie eine Untersuchung auf nüchternen Magen.|Возможно, ей понадобится обследование натощак.",
      "P|Um sieben Uhr, ein Butterbrot.|В семь часов, бутерброд.",
      "S|Ich rufe sofort einen Arzt.|Die Schmerzen werden stärker. Sagen Sie, was Sie jetzt tun.|Боль усиливается. Скажите, что вы сейчас сделаете.",
      "P|Danke, bitte beeilen Sie sich.|Спасибо, пожалуйста, поторопитесь."
    ] },
    { id: 'sturz', de: 'Sturz im Zimmer', ru: 'Падение в палате', about: 'Не вставать, голова, ориентация, руки, успокоить', lines: [
      "P|Hilfe! Ich bin gestürzt!|Помогите! Я упал!",
      "S|Bleiben Sie bitte ruhig liegen.|Herr Gruber liegt neben dem Bett und will sofort aufstehen.|Господин Грубер лежит возле кровати и хочет сразу встать.",
      "P|Mein Kopf tut weh.|У меня болит голова.",
      "S|Haben Sie sich den Kopf angeschlagen?|Fragen Sie, ob er mit dem Kopf aufgeschlagen ist.|Спросите, ударился ли он головой.",
      "P|Ich glaube schon, an der Bettkante.|Кажется, да, об край кровати.",
      "S|Wissen Sie, wo Sie gerade sind?|Prüfen Sie, ob er orientiert ist.|Проверьте, ориентируется ли он.",
      "P|Im Spital, in Zimmer zwölf.|В больнице, в палате двенадцать.",
      "S|Können Sie beide Arme heben?|Prüfen Sie die Kraft in den Armen.|Проверьте силу в руках.",
      "P|Ja, das geht. Aber mein Herz klopft so schnell!|Да, могу. Но сердце так быстро стучит!",
      "S|Atmen Sie ruhig und langsam.|Herr Gruber atmet schnell vor Aufregung.|Господин Грубер часто дышит от волнения.",
      "P|Gut. Bleiben Sie bitte bei mir.|Хорошо. Пожалуйста, побудьте со мной.",
      "S|Ich bin bei Ihnen, Hilfe kommt gleich.|Beruhigen Sie ihn, bis die Ärztin kommt.|Успокойте его, пока не придёт врач.",
      "P|Danke, jetzt geht es schon besser.|Спасибо, мне уже лучше."
    ] },
    { id: 'entlassung', de: 'Entlassung', ru: 'Выписка', about: 'Сообщить о выписке, помощь дома, письмо врачу, вещи, прощание', lines: [
      "S|Morgen dürfen Sie nach Hause gehen.|Die Ärztin hat die Entlassung von Frau Wagner für morgen geplant.|Врач запланировала выписку госпожи Вагнер на завтра.",
      "P|Endlich! Ich freue mich so.|Наконец-то! Я так рада.",
      "S|Leben Sie allein?|Fragen Sie, ob jemand zu Hause helfen kann.|Спросите, может ли кто-нибудь помочь дома.",
      "P|Ja, aber meine Tochter wohnt in der Nähe.|Да, но моя дочь живёт рядом.",
      "S|Hier ist Ihr Entlassungsbrief für den Hausarzt.|Am nächsten Morgen geben Sie Frau Wagner den Arztbrief.|На следующее утро вы отдаёте госпоже Вагнер выписку.",
      "P|Was mache ich mit dem Brief?|Что мне делать с этим письмом?",
      "S|Bitte vereinbaren Sie einen Termin bei Ihrem Hausarzt.|Erklären Sie, dass sie zur Kontrolle zum Hausarzt soll.|Объясните, что ей нужно на контроль к семейному врачу.",
      "P|Gut, ich rufe gleich morgen an.|Хорошо, я позвоню прямо завтра.",
      "S|Haben Sie alle Ihre Sachen?|Frau Wagner ist fertig angezogen.|Госпожа Вагнер уже оделась.",
      "P|Ja, alles in der Tasche.|Да, всё в сумке.",
      "S|Gute Besserung und alles Gute!|Frau Wagner geht. Verabschieden Sie sich.|Госпожа Вагнер уходит. Попрощайтесь.",
      "P|Danke für alles! Auf Wiederschauen.|Спасибо за всё! До свидания."
    ] }
  ];

  /** Steps of the dialogues: each turn of yours with the patient's lines before it; ids of the
      patient's lines (d_<dialogue>_<n>) name their recordings. */
  function buildDialogs(words) {
    var byDe = {};
    words.forEach(function (w) { if (w.type === 'situation') byDe[w.de] = w.id; });
    return DIALOGS_RAW.map(function (d) {
      var steps = [], before = [];
      d.lines.forEach(function (line, i) {
        var f = line.split('|');
        if (f[0] === 'P') before.push({ id: 'd_' + d.id + '_' + (i + 1), de: f[1], ru: f[2], say: f[3] || '' });
        else { steps.push({ card: byDe[f[1]] || '', de: f[1], ctx: f[2], ctxRu: f[3], before: before }); before = []; }
      });
      return { id: d.id, de: d.de, ru: d.ru, about: d.about, steps: steps, after: before };
    });
  }

  /* Pflegebericht: short nursing reports with gaps. {right|wrong|wrong}: the first word is right. */
  var REPORTS_RAW = [
    { id: 'nacht', de: 'Nachtdienst', ru: 'Ночная смена',
      text: 'Herr Novak hat die ganze Nacht {durchgeschlafen|ausgeschlafen|eingeschlafen}, nur um 2 Uhr hat er {geläutet|gegessen|gewaschen}, weil er auf die Toilette musste. ' +
        'Ich habe ihn zur Toilette {begleitet|begleitete|begleiten}. Beim Gehen war er leicht {unsicher|ungesund|unbekannt}. ' +
        'Die Vitalwerte waren {unauffällig|unaufmerksam|unvorsichtig}. Der Patient hat keine {Schmerzen|Schmerz|Schmerzens} angegeben.',
      textRu: 'Господин Новак проспал всю ночь, только в 2 часа он позвонил, потому что ему нужно было в туалет. Я проводила его в туалет. ' +
        'При ходьбе он был немного неустойчив. Показатели были в норме. Боли пациент не отмечал.' },
    { id: 'pflege', de: 'Frühdienst: Körperpflege und Mobilisation', ru: 'Утренняя смена: гигиена и мобилизация',
      text: 'Frau Berger wurde am Waschbecken {gewaschen|gewascht|gewaschte}. Beim Waschen des Rückens habe ich {geholfen|gehelft|helfen}. ' +
        'Danach wurde sie {mobilisiert|mobil|mobilisieren} und ist mit dem Rollator bis zum Fenster gegangen. ' +
        'Sie war {kreislaufstabil|kreislaufrund|kreislauflos}, ihr war nicht schwindlig. Die Haut am Steiß ist {intakt|intakte|intakten}. ' +
        'Zur Dekubitusprophylaxe wird sie alle zwei Stunden {gelagert|gelagern|lagerte}.',
      textRu: 'Госпожу Бергер умыли у раковины. Со спиной я помогла. Затем её мобилизовали, и она дошла с ходунками до окна. ' +
        'Кровообращение было стабильным, голова не кружилась. Кожа в области копчика целая. Для профилактики пролежней её каждые два часа перекладывают.' },
    { id: 'sturz', de: 'Sturz im Zimmer', ru: 'Падение в палате',
      text: 'Um 14 Uhr wurde Herr Gruber {neben|seit|bis} dem Bett auf dem Boden gefunden. Er war wach und {orientiert|orientierte|orientieren}. ' +
        'Er gab an, beim Aufstehen {ausgerutscht|ausgerutschen|ausrutschte} zu sein. Am Hinterkopf hat er eine kleine {Beule|Beutel|Bulle}. ' +
        'Die Ärztin wurde sofort {verständigt|verstanden|verständlich}. Die Vitalwerte werden in den nächsten Stunden {engmaschig|großzügig|maschinell} kontrolliert.',
      textRu: 'В 14 часов господина Грубера нашли на полу рядом с кроватью. Он был в сознании и ориентировался. ' +
        'Он сказал, что поскользнулся, когда вставал. На затылке у него небольшая шишка. Врача сразу известили. Показатели в ближайшие часы контролируют часто.' },
    { id: 'wunde', de: 'Verbandswechsel', ru: 'Перевязка',
      text: 'Der Verband am rechten Unterschenkel wurde {gewechselt|gewechselte|wechseln}. Die Wunde wurde mit Kochsalzlösung {gereinigt|gereinigte|reinigen}. ' +
        'Die Wundränder sind {reizlos|reizvoll|reizbar}. Es gibt keine Zeichen einer {Infektion|Injektion|Inspektion}. ' +
        'Die Patientin hatte beim Verbandswechsel nur {leichte|leicht|leichten} Schmerzen. Der nächste Verbandswechsel ist {übermorgen|vorgestern|gestern} geplant.',
      textRu: 'Повязку на правой голени сменили. Рану промыли физраствором. Края раны без раздражения. Признаков инфекции нет. ' +
        'Во время перевязки у пациентки была только лёгкая боль. Следующая перевязка запланирована на послезавтра.' },
    { id: 'aufnahme', de: 'Aufnahme', ru: 'Поступление',
      text: 'Herr Huber wurde um 10 Uhr auf der Station {aufgenommen|angenommen|abgenommen}. Er kommt mit {Verdacht|Verdachts|verdächtig} auf Lungenentzündung. ' +
        'Er ist allergisch {gegen|für|mit} Penicillin. Mit dem Rollator ist er {mobil|mobile|mobilen}. ' +
        'Die Tochter wurde als Kontaktperson {angegeben|abgegeben|aufgegeben}. Er wurde über die Klingel und die Abläufe auf der Station {informiert|informierte|informieren}.',
      textRu: 'Господина Хубера приняли в отделение в 10 часов. Он поступает с подозрением на пневмонию. У него аллергия на пенициллин. ' +
        'С ходунками он передвигается самостоятельно. Дочь указана как контактное лицо. Его проинформировали о кнопке вызова и порядке в отделении.' }
  ];

  /** A report as text pieces and gaps; the full text has the right words. */
  function buildReports() {
    return REPORTS_RAW.map(function (r) {
      var parts = [], gaps = [], full = '';
      r.text.split(/\{([^}]+)\}/).forEach(function (piece, i) {
        if (i % 2 === 0) { if (piece) parts.push(piece); full += piece; return; }
        var opts = piece.split('|');
        parts.push(gaps.length);
        gaps.push(opts);
        full += opts[0];
      });
      return { id: r.id, de: r.de, ru: r.ru, parts: parts, gaps: gaps, full: full, textRu: r.textRu };
    });
  }

  var WORDS = build();
  var api = { TOPICS: DECKS, WORDS: WORDS, IMAGES: IMAGES, NUMBERS: buildNumbers(), DIALOGS: buildDialogs(WORDS), REPORTS: buildReports(), slug: slug, idOf: idOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WK_DATA = api;
})(this);
