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
    { id: 'anamnese', de: 'Anamnese', ru: 'Анамнез', about: 'Вопросы пациенту при приёме' },
    { id: 'untersuchung', de: 'Untersuchung', ru: 'Обследование и указания', about: 'Просьбы и команды во время осмотра' }
  ];

  var RAW = {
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
  var IMAGES = {};

  var api = { TOPICS: DECKS, WORDS: build(), IMAGES: IMAGES, slug: slug, idOf: idOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WK_DATA = api;
})(this);
