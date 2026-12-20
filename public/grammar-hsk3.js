function topic(id, title, symbol, subtitle, rule, pattern, mistake, exercises) {
  const examples = exercises.trim().split('\n').map(line => line.split('|'));
  return {
    id: 'hsk3-' + id, title, symbol, subtitle, rule, pattern, mistake, examples,
    exampleLevels: examples.map((_, index) => index < 5 ? 'easy' : 'harder'),
  };
}

export const hsk3GrammarTopics = [
  topic('ba', 'Mit 把 sagen, was mit einer Sache passiert', '把', 'Etwas ablegen, mitnehmen oder fertig machen',
    '把 stellt die betroffene Sache vor das Verb. Danach sagst du, wo sie landet oder was mit ihr passiert.',
    ['Person', '把', 'bekannte Sache', 'Verb + Ergebnis oder Ziel'],
    'Nach 把 reicht ein bloßes Verb meist nicht. In 把门关上 sagt 上, dass die Tür anschließend zu ist.', `
把门关上。|Bǎ mén guānshàng.|Mach die Tür zu.
把书放在桌子上。|Bǎ shū fàng zài zhuōzi shàng.|Leg das Buch auf den Tisch.
我把作业做完了。|Wǒ bǎ zuòyè zuòwán le.|Ich habe die Hausaufgaben fertig gemacht.
请把书给我。|Qǐng bǎ shū gěi wǒ.|Gib mir bitte das Buch.
你把水带走吧。|Nǐ bǎ shuǐ dàizǒu ba.|Nimm das Wasser mit.
请把你的名字写在这里。|Qǐng bǎ nǐ de míngzi xiě zài zhèlǐ.|Schreib deinen Namen bitte hierhin.
我把衣服放到椅子上了。|Wǒ bǎ yīfu fàng dào yǐzi shàng le.|Ich habe die Kleidung auf den Stuhl gelegt.
你能把这封信带给老师吗？|Nǐ néng bǎ zhè fēng xìn dài gěi lǎoshī ma?|Kannst du diesen Brief der Lehrkraft bringen?
我还没把今天的作业做完。|Wǒ hái méi bǎ jīntiān de zuòyè zuòwán.|Ich habe die heutigen Hausaufgaben noch nicht fertig gemacht.
出门以前，请把窗户关上。|Chūmén yǐqián, qǐng bǎ chuānghu guānshàng.|Mach bitte das Fenster zu, bevor du rausgehst.
`),
  topic('bei', 'Mit 被 sagen, was jemandem oder etwas passiert ist', '被', 'Die betroffene Person oder Sache steht vorn',
    'Mit 被 beschreibst du, was der Person oder Sache am Satzanfang passiert ist. Wer gehandelt hat, kann nach 被 stehen.',
    ['betroffene Sache / Person', '被', 'handelnde Person (optional)', 'Verb + Ergänzung'],
    'Wenn du nicht weißt, wer etwas getan hat, kannst du die handelnde Person weglassen, etwa 我的书被拿走了。', `
我的书被拿走了。|Wǒ de shū bèi názǒu le.|Mein Buch wurde mitgenommen.
门被他关上了。|Mén bèi tā guānshàng le.|Die Tür wurde von ihm geschlossen.
信被送到了。|Xìn bèi sòngdào le.|Der Brief wurde zugestellt.
菜被吃完了。|Cài bèi chīwán le.|Das Essen wurde aufgegessen.
他被老师叫走了。|Tā bèi lǎoshī jiàozǒu le.|Er wurde von der Lehrkraft weggerufen.
桌子上的书被我弟弟拿走了。|Zhuōzi shàng de shū bèi wǒ dìdi názǒu le.|Mein jüngerer Bruder hat das Buch auf dem Tisch mitgenommen.
我刚买的菜被他吃完了。|Wǒ gāng mǎi de cài bèi tā chīwán le.|Er hat das Essen aufgegessen, das ich gerade gekauft habe.
我的自行车被别人骑走了。|Wǒ de zìxíngchē bèi biérén qízǒu le.|Jemand anderes ist mit meinem Fahrrad weggefahren.
我回家的时候，窗户已经被关上了。|Wǒ huí jiā de shíhou, chuānghu yǐjīng bèi guānshàng le.|Als ich nach Hause kam, war das Fenster schon geschlossen.
我还没喝，那杯茶就被他喝完了。|Wǒ hái méi hē, nà bēi chá jiù bèi tā hēwán le.|Ich hatte noch nichts davon getrunken, da hatte er den Tee schon ausgetrunken.
`),
  topic('potential', 'Kann ich es verstehen? Möglichkeiten mit 得 und 不', '得', 'Ergebnis oder Richtung erreichen können',
    'Setze 得 oder 不 zwischen das Verb und seine Ergänzung. 听得懂 heißt, dass du Gehörtes verstehen kannst. 听不懂 heißt, dass es nicht klappt.',
    ['Verb', '得 / 不', 'Ergebnis / Richtung'],
    '没听懂 beschreibt, dass du es in diesem Fall nicht verstanden hast. 听不懂 beschreibt, dass du es unter den gegebenen Umständen nicht verstehen kannst.', `
我听得懂。|Wǒ tīngdedǒng.|Ich kann es verstehen.
我看不清。|Wǒ kànbuqīng.|Ich kann es nicht deutlich sehen.
你找得到吗？|Nǐ zhǎodedào ma?|Kannst du es finden?
我进不去。|Wǒ jìnbuqù.|Ich komme nicht hinein.
他拿得动。|Tā nádedòng.|Er kann es tragen.
你说慢一点，我就听得懂。|Nǐ shuō màn yìdiǎn, wǒ jiù tīngdedǒng.|Wenn du etwas langsamer sprichst, kann ich dich verstehen.
这里太远了，我看不清那个字。|Zhèlǐ tài yuǎn le, wǒ kànbuqīng nà ge zì.|Von hier aus kann ich das Zeichen nicht deutlich sehen.
这碗饭太多，我一个人吃不完。|Zhè wǎn fàn tài duō, wǒ yí ge rén chībuwán.|Das ist zu viel Reis. Ich schaffe die Schüssel allein nicht.
这本书不难，你一定看得懂。|Zhè běn shū bù nán, nǐ yídìng kàndedǒng.|Dieses Buch ist einfach. Du wirst es bestimmt verstehen können.
我今天走不开，明天再去吧。|Wǒ jīntiān zǒubukāi, míngtiān zài qù ba.|Ich komme heute nicht weg. Lass uns morgen hingehen.
`),
  topic('sequence', 'Zuerst und danach mit 先, 再 und 然后', '先', 'Mehrere Schritte in die richtige Reihenfolge bringen',
    'Mit 先 nennst du den ersten Schritt. 再 oder 然后 leitet den nächsten Schritt ein. Das funktioniert in Anleitungen und bei Plänen.',
    ['先', 'erster Schritt', '再 / 然后', 'nächster Schritt'],
    'Das zweite Verb kommt nach 再 oder 然后. In 先吃饭，再出门 geht es erst nach dem Essen los.', `
先吃饭，再出门。|Xiān chīfàn, zài chūmén.|Iss zuerst und geh danach raus.
我先洗澡，然后睡觉。|Wǒ xiān xǐzǎo, ránhòu shuìjiào.|Ich dusche zuerst und gehe dann schlafen.
先看，再说。|Xiān kàn, zài shuō.|Schau erst einmal, dann reden wir weiter.
我们先喝水吧。|Wǒmen xiān hē shuǐ ba.|Lass uns zuerst Wasser trinken.
你先写名字，然后坐下。|Nǐ xiān xiě míngzi, ránhòu zuòxià.|Schreib erst deinen Namen und setz dich dann.
我们先去银行，再去买菜。|Wǒmen xiān qù yínháng, zài qù mǎi cài.|Wir gehen erst zur Bank und danach Lebensmittel einkaufen.
你先看一遍，然后读给我听。|Nǐ xiān kàn yí biàn, ránhòu dú gěi wǒ tīng.|Lies es erst einmal durch und lies es mir dann vor.
我想先回家拿书，再去学校。|Wǒ xiǎng xiān huí jiā ná shū, zài qù xuéxiào.|Ich möchte erst nach Hause, um das Buch zu holen, und danach zur Schule gehen.
请先把门关上，再开音乐。|Qǐng xiān bǎ mén guānshàng, zài kāi yīnyuè.|Mach bitte zuerst die Tür zu und dann die Musik an.
我们先在这儿等一会儿，然后一起过去。|Wǒmen xiān zài zhèr děng yíhuìr, ránhòu yìqǐ guòqù.|Wir warten erst kurz hier und gehen dann gemeinsam rüber.
`),
  topic('if', 'Wenn–dann mit 如果 und 的话', '就', 'Einen Plan von einer Bedingung abhängig machen',
    'Wenn die Bedingung vor der Folge steht, kannst du sie mit 如果 beginnen oder mit 的话 abschließen. Die Folge beginnt oft mit 就.',
    ['如果 + Bedingung / Bedingung + 的话', '就', 'Folge'],
    'Bei der Variante mit 的话 steht 的话 am Ende der Bedingung, etwa 下雨的话，我们就不去了。', `
如果下雨，我就不去。|Rúguǒ xiàyǔ, wǒ jiù bú qù.|Wenn es regnet, gehe ich nicht hin.
你有空的话，就来吧。|Nǐ yǒu kòng dehuà, jiù lái ba.|Wenn du Zeit hast, komm vorbei.
如果太贵，我就不买。|Rúguǒ tài guì, wǒ jiù bù mǎi.|Wenn es zu teuer ist, kaufe ich es nicht.
你累的话，就休息一下。|Nǐ lèi dehuà, jiù xiūxi yíxià.|Wenn du müde bist, ruh dich kurz aus.
如果不懂，就问我。|Rúguǒ bù dǒng, jiù wèn wǒ.|Wenn du es nicht verstehst, frag mich.
如果明天天气好，我们就去公园。|Rúguǒ míngtiān tiānqì hǎo, wǒmen jiù qù gōngyuán.|Wenn morgen gutes Wetter ist, gehen wir in den Park.
你今天没空的话，我们就明天见。|Nǐ jīntiān méi kòng dehuà, wǒmen jiù míngtiān jiàn.|Wenn du heute keine Zeit hast, sehen wir uns morgen.
如果你找不到这家店，就给我打电话。|Rúguǒ nǐ zhǎobudào zhè jiā diàn, jiù gěi wǒ dǎ diànhuà.|Wenn du den Laden nicht findest, ruf mich an.
这班车人太多的话，我们就等下一班。|Zhè bān chē rén tài duō dehuà, wǒmen jiù děng xià yì bān.|Wenn dieser Bus zu voll ist, warten wir auf den nächsten.
如果这家店没有你想买的书，我们就去别的店。|Rúguǒ zhè jiā diàn méiyǒu nǐ xiǎng mǎi de shū, wǒmen jiù qù bié de diàn.|Wenn dieser Laden das Buch nicht hat, das du kaufen möchtest, gehen wir in einen anderen.
`),
  topic('conditions', 'Notwendig oder ausreichend? 只有…才 und 只要…就', '才', 'Eine Voraussetzung von einer ausreichenden Bedingung unterscheiden',
    '只有 zusammen mit 才 nennt etwas, ohne das die Folge nicht möglich ist. 只要 zusammen mit 就 sagt, dass eine Bedingung ausreicht.',
    ['只有 + notwendige Bedingung', '才 + Folge', 'oder', '只要 + ausreichende Bedingung', '就 + Folge'],
    '只有你来，我才去 heißt „Ich gehe nur, wenn du kommst“. 只要你来，我就去 heißt „Wenn du kommst, gehe ich auf jeden Fall“.', `
只要有水，我就可以做饭。|Zhǐyào yǒu shuǐ, wǒ jiù kěyǐ zuòfàn.|Solange es Wasser gibt, kann ich kochen.
只有你来，我才去。|Zhǐyǒu nǐ lái, wǒ cái qù.|Ich gehe nur, wenn du kommst.
只要不下雨，我们就去。|Zhǐyào bú xiàyǔ, wǒmen jiù qù.|Solange es nicht regnet, gehen wir hin.
只有工作做完了，才能走。|Zhǐyǒu gōngzuò zuòwán le, cái néng zǒu.|Erst wenn die Arbeit fertig ist, kann man gehen.
只要你愿意，我就教你。|Zhǐyào nǐ yuànyì, wǒ jiù jiāo nǐ.|Wenn du möchtest, bringe ich es dir bei.
只有带了票，你才能进去。|Zhǐyǒu dài le piào, nǐ cái néng jìnqù.|Du kommst nur hinein, wenn du deine Eintrittskarte dabeihast.
只要你说慢一点，我就听得懂。|Zhǐyào nǐ shuō màn yìdiǎn, wǒ jiù tīngdedǒng.|Du brauchst nur etwas langsamer zu sprechen, dann verstehe ich dich.
只有到了车站，我才知道是哪一班车。|Zhǐyǒu dào le chēzhàn, wǒ cái zhīdào shì nǎ yì bān chē.|Erst wenn ich am Bahnhof bin, weiß ich, welche Verbindung es ist.
只要明天早一点出门，我们就能坐第一班车。|Zhǐyào míngtiān zǎo yìdiǎn chūmén, wǒmen jiù néng zuò dì yī bān chē.|Wenn wir morgen etwas früher losgehen, schaffen wir die erste Verbindung.
只有先找到那封信，我才可以给你看。|Zhǐyǒu xiān zhǎodào nà fēng xìn, wǒ cái kěyǐ gěi nǐ kàn.|Erst wenn ich den Brief gefunden habe, kann ich ihn dir zeigen.
`),
  topic('compare', 'Gleich, noch mehr und je … desto …', '越', 'Vergleiche mit 一样, 更 und 越…越…',
    '跟……一样 bezeichnet Gleichheit. 更 verstärkt einen Vergleich. Mit zwei 越 verknüpfst du zwei Veränderungen.',
    ['A + 跟 + B + 一样', 'A + 比 + B + 更 + Eigenschaft', '越 + A + 越 + B'],
    '越快越好 bedeutet „je schneller, desto besser“. Für zwei gleich schnelle Dinge verwendest du 一样快.', `
我跟他一样高。|Wǒ gēn tā yíyàng gāo.|Ich bin genauso groß wie er.
今天比昨天更冷。|Jīntiān bǐ zuótiān gèng lěng.|Heute ist es noch kälter als gestern.
越快越好。|Yuè kuài yuè hǎo.|Je schneller, desto besser.
这两本书一样大。|Zhè liǎng běn shū yíyàng dà.|Die beiden Bücher sind gleich groß.
天气越来越热。|Tiānqì yuèláiyuè rè.|Es wird immer heißer.
这家店的茶比那家店的更好喝。|Zhè jiā diàn de chá bǐ nà jiā diàn de gèng hǎohē.|Der Tee in diesem Laden schmeckt noch besser als der in jenem.
我跟妹妹一样喜欢在家看书。|Wǒ gēn mèimei yíyàng xǐhuan zài jiā kànshū.|Ich lese genauso gern zu Hause wie meine jüngere Schwester.
中文越学越有意思。|Zhōngwén yuè xué yuè yǒuyìsi.|Je mehr Chinesisch ich lerne, desto interessanter finde ich es.
今天我比你早到十分钟。|Jīntiān wǒ bǐ nǐ zǎo dào shí fēnzhōng.|Heute bin ich zehn Minuten früher angekommen als du.
这件衣服不比那件贵，我想买这件。|Zhè jiàn yīfu bù bǐ nà jiàn guì, wǒ xiǎng mǎi zhè jiàn.|Dieses Kleidungsstück ist nicht teurer als das andere. Ich möchte dieses kaufen.
`),
  topic('purpose', 'Ein Ziel ausdrücken mit 为了', '为', 'Sagen, wozu du etwas tust',
    'Mit 为了 nennst du das Ziel, das du durch eine Handlung erreichen möchtest. Das Ziel steht häufig am Satzanfang.',
    ['为了', 'Ziel', 'Person + Handlung'],
    '为了 beantwortet „wozu?“. 因为 nennt einen Grund, der erklärt, warum etwas passiert.', `
为了学中文，我每天练习。|Wèile xué Zhōngwén, wǒ měitiān liànxí.|Um Chinesisch zu lernen, übe ich jeden Tag.
为了早点到，我坐车去。|Wèile zǎodiǎn dào, wǒ zuò chē qù.|Um früher da zu sein, fahre ich hin.
为了省钱，我在家做饭。|Wèile shěng qián, wǒ zài jiā zuòfàn.|Um Geld zu sparen, koche ich zu Hause.
为了身体好，我常常走路。|Wèile shēntǐ hǎo, wǒ chángcháng zǒulù.|Um gesund zu bleiben, gehe ich oft zu Fuß.
为了看你，我今天来了。|Wèile kàn nǐ, wǒ jīntiān lái le.|Ich bin heute gekommen, um dich zu sehen.
为了听懂老师的话，我每天听一会儿中文。|Wèile tīngdǒng lǎoshī de huà, wǒ měitiān tīng yíhuìr Zhōngwén.|Damit ich die Lehrkraft verstehe, höre ich jeden Tag ein bisschen Chinesisch.
为了早点回家，我们吃完饭就走。|Wèile zǎodiǎn huí jiā, wǒmen chīwán fàn jiù zǒu.|Damit wir früher nach Hause kommen, gehen wir gleich nach dem Essen.
为了买到票，我们明天早一点去车站。|Wèile mǎidào piào, wǒmen míngtiān zǎo yìdiǎn qù chēzhàn.|Damit wir Fahrkarten bekommen, gehen wir morgen etwas früher zum Bahnhof.
为了多跟家人说说话，我晚上早点回家。|Wèile duō gēn jiārén shuōshuo huà, wǒ wǎnshang zǎodiǎn huí jiā.|Damit ich mehr mit meiner Familie reden kann, komme ich abends früher nach Hause.
为了让你看得清楚，我把字写大一点。|Wèile ràng nǐ kànde qīngchu, wǒ bǎ zì xiě dà yìdiǎn.|Damit du es gut lesen kannst, schreibe ich die Zeichen etwas größer.
`),
  topic('elapsed', 'Wie lange ist es her? Dauer seit einem Ereignis', '久', 'Seit wann etwas gilt oder wie lange etwas zurückliegt',
    'Nach einem abgeschlossenen Ereignis kannst du die verstrichene Zeit nennen. In 他走了两个小时了 zeigt das abschließende 了, dass seit seiner Abreise zwei Stunden vergangen sind. Bei einem andauernden Zustand zeigt das letzte 了, wie lange er bis jetzt besteht.',
    ['Ereignis + 了', 'Dauer', '了'],
    '他走了两个小时 kann „Er ist zwei Stunden gelaufen“ heißen. Bei 走了两个小时了 entscheidet der Kontext, ob er seit zwei Stunden unterwegs oder seit zwei Stunden weg ist.', `
他到家十分钟了。|Tā dào jiā shí fēnzhōng le.|Er ist seit zehn Minuten zu Hause.
我在这儿住三年了。|Wǒ zài zhèr zhù sān nián le.|Ich wohne seit drei Jahren hier.
我们认识五年了。|Wǒmen rènshi wǔ nián le.|Wir kennen uns seit fünf Jahren.
她结婚两年了。|Tā jiéhūn liǎng nián le.|Sie ist seit zwei Jahren verheiratet.
我来台湾一个星期了。|Wǒ lái Táiwān yí ge xīngqī le.|Ich bin seit einer Woche in Taiwan.
他离开学校已经半个小时了。|Tā líkāi xuéxiào yǐjīng bàn ge xiǎoshí le.|Er hat die Schule vor einer halben Stunde verlassen.
那班车开走已经十分钟了。|Nà bān chē kāizǒu yǐjīng shí fēnzhōng le.|Der Bus ist schon vor zehn Minuten abgefahren.
我在这儿工作两年了，妹妹才来一个月。|Wǒ zài zhèr gōngzuò liǎng nián le, mèimei cái lái yí ge yuè.|Ich arbeite seit zwei Jahren hier. Meine jüngere Schwester ist erst seit einem Monat hier.
电影开始半个小时了，我们来晚了。|Diànyǐng kāishǐ bàn ge xiǎoshí le, wǒmen lái wǎn le.|Der Film läuft seit einer halben Stunde. Wir sind zu spät.
我们好久没见面了，什么时候一起吃饭？|Wǒmen hǎo jiǔ méi jiànmiàn le, shénme shíhou yìqǐ chīfàn?|Wir haben uns lange nicht gesehen. Wann essen wir mal zusammen?
`),
  topic('parallel', 'Gleichzeitig handeln mit 一边…一边 und 着', '边', 'Zwei Tätigkeiten verbinden oder eine Begleithandlung beschreiben',
    '一边 steht vor beiden Tätigkeiten. Verb + 着 beschreibt, wie die zweite Tätigkeit begleitet wird, etwa 笑着说.',
    ['一边 + Tätigkeit A', '一边 + Tätigkeit B', 'oder', 'Verb + 着 + Hauptverb'],
    'Eine abgeschlossene Abfolge braucht 先 und 再. Für gleichzeitig ablaufende Handlungen kannst du 一边 verwenden.', `
她一边做饭，一边听音乐。|Tā yìbiān zuòfàn, yìbiān tīng yīnyuè.|Sie hört Musik, während sie kocht.
他笑着说。|Tā xiàozhe shuō.|Er spricht lächelnd.
我们一边走，一边聊天。|Wǒmen yìbiān zǒu, yìbiān liáotiān.|Wir unterhalten uns beim Gehen.
我坐着看书。|Wǒ zuòzhe kànshū.|Ich lese im Sitzen.
她一边喝茶，一边看书。|Tā yìbiān hē chá, yìbiān kànshū.|Sie liest beim Teetrinken.
弟弟站着吃早饭，因为他快迟到了。|Dìdi zhànzhe chī zǎofàn, yīnwèi tā kuài chídào le.|Mein jüngerer Bruder frühstückt im Stehen, weil er sich gleich verspätet.
我一边等车，一边给朋友写消息。|Wǒ yìbiān děng chē, yìbiān gěi péngyou xiě xiāoxi.|Während ich auf den Bus warte, schreibe ich einem Freund eine Nachricht.
她拿着一本书走进了教室。|Tā názhe yì běn shū zǒujìn le jiàoshì.|Sie ging mit einem Buch in der Hand ins Klassenzimmer.
回家的路上，我们一边走，一边说今天的事。|Huí jiā de lùshang, wǒmen yìbiān zǒu, yìbiān shuō jīntiān de shì.|Auf dem Heimweg reden wir beim Gehen darüber, was heute passiert ist.
他笑着说，他已经找到那本书了。|Tā xiàozhe shuō, tā yǐjīng zhǎodào nà běn shū le.|Er sagt lächelnd, dass er das Buch schon gefunden hat.
`),
  topic('addition', 'Zusätzliches mit 不但…而且 und 除了…还', '且', 'Einen zweiten Punkt hervorheben oder zu einer Auswahl hinzufügen',
    '不但 nennt den ersten Punkt, 而且 fügt einen weiteren hinzu. Bei 除了 mit 还 oder 也 wird der zuerst genannte Punkt mitgezählt. Bei 都 kann 除了 dagegen eine Ausnahme markieren.',
    ['不但 + A', '而且 + B', 'oder', '除了 + A', '还 / 也 + B'],
    '除了周一，我每天都工作 bedeutet, dass Montag die Ausnahme ist. 除了周一，我周二也工作 nennt zwei Arbeitstage.', `
他不但会说中文，而且会说英语。|Tā búdàn huì shuō Zhōngwén, érqiě huì shuō Yīngyǔ.|Er spricht nicht nur Chinesisch, sondern auch Englisch.
除了茶，我还想买水果。|Chúle chá, wǒ hái xiǎng mǎi shuǐguǒ.|Außer Tee möchte ich auch Obst kaufen.
这家店不但便宜，而且很近。|Zhè jiā diàn búdàn piányi, érqiě hěn jìn.|Dieser Laden ist nicht nur günstig, sondern auch ganz in der Nähe.
除了周一，我每天都工作。|Chúle zhōuyī, wǒ měitiān dōu gōngzuò.|Außer montags arbeite ich jeden Tag.
除了我，大家都到了。|Chúle wǒ, dàjiā dōu dào le.|Außer mir sind alle angekommen.
这本书不但不贵，而且很容易看懂。|Zhè běn shū búdàn bú guì, érqiě hěn róngyì kàndǒng.|Dieses Buch ist nicht nur günstig, sondern auch leicht zu verstehen.
除了买车票，我还得去买明天的早饭。|Chúle mǎi chēpiào, wǒ hái děi qù mǎi míngtiān de zǎofàn.|Neben dem Fahrschein muss ich noch das Frühstück für morgen kaufen.
她不但帮我找到了书，而且把书带给了我。|Tā búdàn bāng wǒ zhǎodào le shū, érqiě bǎ shū dài gěi le wǒ.|Sie hat mir nicht nur geholfen, das Buch zu finden, sondern es mir auch gebracht.
除了今天下午，其他时间我都有空。|Chúle jīntiān xiàwǔ, qítā shíjiān wǒ dōu yǒu kòng.|Außer heute Nachmittag habe ich zu allen anderen Zeiten Zeit.
除了星期五，他星期六也来这儿学中文。|Chúle xīngqīwǔ, tā xīngqīliù yě lái zhèr xué Zhōngwén.|Er kommt außer am Freitag auch am Samstag hierher, um Chinesisch zu lernen.
`),
  topic('approximation', 'Schätzen mit 大概 und benachbarten Zahlen', '概', 'Ungefähr, zwei oder drei, fast so viel',
    '大概 steht vor der Schätzung. Zwei benachbarte Zahlen wie 两三 vor einem Zähleinheitswort geben einen ungefähren Bereich an. 差不多 betont, dass der tatsächliche Wert nahe am genannten liegt.',
    ['大概 + Menge / Zeit', 'oder', 'benachbarte Zahlen + Zähleinheitswort'],
    '两三本书 heißt „zwei oder drei Bücher“. Bei einer exakten Zahl wie 二十三本书 ist die Reihenfolge anders.', `
大概三十分钟。|Dàgài sānshí fēnzhōng.|Ungefähr dreißig Minuten.
我买了两三本书。|Wǒ mǎi le liǎng sān běn shū.|Ich habe zwei oder drei Bücher gekauft.
这儿有四五个人。|Zhèr yǒu sì wǔ ge rén.|Hier sind vier oder fünf Leute.
差不多八点了。|Chàbuduō bā diǎn le.|Es ist fast acht Uhr.
他大概明天回来。|Tā dàgài míngtiān huílai.|Er kommt wahrscheinlich morgen zurück.
从这儿走到车站大概需要十分钟。|Cóng zhèr zǒu dào chēzhàn dàgài xūyào shí fēnzhōng.|Von hier zum Bahnhof braucht man zu Fuß ungefähr zehn Minuten.
我还得等两三天才能拿到票。|Wǒ hái děi děng liǎng sān tiān cái néng nádào piào.|Ich muss noch zwei oder drei Tage warten, bis ich die Karte bekomme.
这两家店差不多一样远，我们去那家吧。|Zhè liǎng jiā diàn chàbuduō yíyàng yuǎn, wǒmen qù nà jiā ba.|Die beiden Läden sind ungefähr gleich weit weg. Gehen wir in den da.
我们大概六点到，你不用等我们吃饭。|Wǒmen dàgài liù diǎn dào, nǐ búyòng děng wǒmen chīfàn.|Wir kommen ungefähr um sechs an. Du brauchst mit dem Essen nicht auf uns zu warten.
桌子上还有三四个苹果，你可以拿一个。|Zhuōzi shàng hái yǒu sān sì ge píngguǒ, nǐ kěyǐ ná yí ge.|Auf dem Tisch liegen noch drei oder vier Äpfel. Du kannst einen nehmen.
`),
  topic('directions-extended', 'Anfangen, fortsetzen und festhalten mit Richtungsformen', '起', '起来, 下去 und 下来 in übertragener Bedeutung',
    '起来 kann den Beginn einer Handlung bezeichnen, 下去 ihre Fortsetzung und 下来 ein Festhalten. 出, 起 und 下 können auch angeben, dass ein Ergebnis erreicht wird.',
    ['Verb + 起来', 'Verb + 下去', 'Verb + 下来'],
    '坐下来 beschreibt eine Bewegung. 写下来 heißt dagegen, etwas schriftlich festzuhalten. Die Bedeutung hängt vom Verb ab.', `
他笑起来了。|Tā xiàoqǐlai le.|Er fing an zu lachen.
请说下去。|Qǐng shuōxiàqu.|Sprich bitte weiter.
请把名字写下来。|Qǐng bǎ míngzi xiěxiàlai.|Schreib den Namen bitte auf.
我想起来了。|Wǒ xiǎngqǐlai le.|Jetzt fällt es mir wieder ein.
我认出他了。|Wǒ rènchū tā le.|Ich habe ihn erkannt.
听到这个消息，大家都笑起来了。|Tīngdào zhè ge xiāoxi, dàjiā dōu xiàoqǐlai le.|Als alle die Nachricht hörten, fingen sie an zu lachen.
你说慢一点，我想把这句话记下来。|Nǐ shuō màn yìdiǎn, wǒ xiǎng bǎ zhè jù huà jìxiàlai.|Sprich etwas langsamer. Ich möchte den Satz notieren.
虽然中文不容易，我还是想学下去。|Suīrán Zhōngwén bù róngyì, wǒ háishi xiǎng xuéxiàqu.|Obwohl Chinesisch schwierig ist, möchte ich weiterlernen.
他说得很快，可是我还是听出了他的意思。|Tā shuō de hěn kuài, kěshì wǒ háishi tīngchū le tā de yìsi.|Er sprach sehr schnell, aber ich habe trotzdem verstanden, was er meinte.
她一开口，我就听出来是她了。|Tā yì kāikǒu, wǒ jiù tīngchūlai shì tā le.|Sobald sie anfing zu sprechen, erkannte ich sie an der Stimme.
`),
  topic('results-extended', 'Ergebnisse mit 到, 住, 走 und 上', '到', 'Erreichen, festhalten, wegnehmen und schließen',
    'Die Ergänzung nach dem Verb nennt das erreichte Ergebnis. 找到 bedeutet finden, 记住 sich merken, 拿走 mitnehmen und 关上 schließen.',
    ['Verb', '到 / 住 / 走 / 上', 'erreichtes Ergebnis'],
    '找 bedeutet suchen. 找到 bedeutet, dass die Suche erfolgreich war. Du kannst lange suchen, ohne etwas zu finden.', `
我找到票了。|Wǒ zhǎodào piào le.|Ich habe die Karte gefunden.
我记住了。|Wǒ jìzhù le.|Ich habe es mir gemerkt.
他把书拿走了。|Tā bǎ shū názǒu le.|Er hat das Buch mitgenommen.
请关上窗户。|Qǐng guānshàng chuānghu.|Mach bitte das Fenster zu.
我买到车票了。|Wǒ mǎidào chēpiào le.|Ich habe eine Fahrkarte bekommen.
我找了很久，终于找到那封信了。|Wǒ zhǎo le hěn jiǔ, zhōngyú zhǎodào nà fēng xìn le.|Ich habe lange gesucht und den Brief endlich gefunden.
请记住这个名字，下次你就知道找谁了。|Qǐng jìzhù zhè ge míngzi, xià cì nǐ jiù zhīdào zhǎo shéi le.|Merk dir bitte diesen Namen. Dann weißt du nächstes Mal, nach wem du fragen musst.
你先把门关上，再把桌子上的书拿走。|Nǐ xiān bǎ mén guānshàng, zài bǎ zhuōzi shàng de shū názǒu.|Mach erst die Tür zu und nimm dann das Buch vom Tisch mit.
那家店没有票，我在车站买到了。|Nà jiā diàn méiyǒu piào, wǒ zài chēzhàn mǎidào le.|In dem Laden gab es keine Karten. Am Bahnhof habe ich eine bekommen.
我一听到这个名字，就想起了以前的事。|Wǒ yì tīngdào zhè ge míngzi, jiù xiǎngqǐ le yǐqián de shì.|Sobald ich den Namen hörte, erinnerte ich mich an früher.
`),
  topic('classifiers', 'Dinge und Handlungen zählen', '遍', 'Zähleinheiten für Dinge, den ganzen Durchgang und einzelne Aktionen',
    'Zähleinheitswörter passen zum Gegenstand oder zur Handlung: 张 zu flachen Dingen, 封 zu Briefen und 遍 zu einem vollständigen Durchgang. In 一口一口 beschreibt die Wiederholung einzelne Schritte.',
    ['Zahl + Zähleinheit + Sache', 'oder', 'Verb + Zahl + 遍 / 声 / 口 / 回'],
    '次 zählt allgemein, wie oft etwas geschieht. 遍 zählt, wie oft etwas von Anfang bis Ende gemacht wird.', `
我买了一双鞋。|Wǒ mǎi le yì shuāng xié.|Ich habe ein Paar Schuhe gekauft.
请再读一遍。|Qǐng zài dú yí biàn.|Lies es bitte noch einmal ganz durch.
他喝了一口水。|Tā hē le yì kǒu shuǐ.|Er trank einen Schluck Wasser.
这儿有一封信。|Zhèr yǒu yì fēng xìn.|Hier ist ein Brief.
她叫了我一声。|Tā jiào le wǒ yì shēng.|Sie rief mich einmal.
我买了两张票，咱们一起去吧。|Wǒ mǎi le liǎng zhāng piào, zánmen yìqǐ qù ba.|Ich habe zwei Karten gekauft. Lass uns zusammen hingehen.
看完这一页，我们再读下面那一段。|Kànwán zhè yí yè, wǒmen zài dú xiàmiàn nà yí duàn.|Wenn wir diese Seite fertig haben, lesen wir den nächsten Abschnitt.
桌上有一碗饭和一盘菜，都是给你的。|Zhuō shàng yǒu yì wǎn fàn hé yì pán cài, dōu shì gěi nǐ de.|Auf dem Tisch stehen eine Schüssel Reis und ein Teller Essen, beides ist für dich.
这些学生个个都会读这段话。|Zhèxiē xuéshēng gègè dōu huì dú zhè duàn huà.|Diese Schülerinnen und Schüler können alle diesen Abschnitt lesen.
她把信一封一封地放在桌子上。|Tā bǎ xìn yì fēng yì fēng de fàng zài zhuōzi shàng.|Sie legte die Briefe einen nach dem anderen auf den Tisch.
`),
  topic('word-building', 'Wortbausteine 老, 家, 子 und 员', '员', 'Personen und Dinge an häufigen Wortbausteinen erkennen',
    '老 kann in festen Bezeichnungen wie 老师 und 老王 stehen. 家 und 员 bezeichnen in vielen Wörtern eine Person mit einer Rolle. 子 bildet in Wörtern wie 椅子 und 杯子 ein Nomen und ist dort unbetont.',
    ['老 + Bezeichnung / Nachname', 'oder', 'Stamm + 家 / 子 / 员'],
    '作家 ist ein festes Wort für eine Person, die Bücher schreibt. Ein Wort mit 家 oder 员 lässt sich nicht beliebig aus jedem Verb bilden.', `
他是老师。|Tā shì lǎoshī.|Er ist Lehrer.
她是作家。|Tā shì zuòjiā.|Sie ist Schriftstellerin.
这是一把椅子。|Zhè shì yì bǎ yǐzi.|Das ist ein Stuhl.
服务员，请过来一下。|Fúwùyuán, qǐng guòlai yíxià.|Entschuldigung, kommen Sie bitte kurz her.
老王今天不在。|Lǎo Wáng jīntiān bú zài.|Lao Wang ist heute nicht da.
那位作家写的书，我已经看完了。|Nà wèi zuòjiā xiě de shū, wǒ yǐjīng kànwán le.|Das Buch dieser Schriftstellerin habe ich schon fertig gelesen.
服务员把茶放在我们桌子上。|Fúwùyuán bǎ chá fàng zài wǒmen zhuōzi shàng.|Die Bedienung stellt den Tee auf unseren Tisch.
这两个杯子，一个给老师，一个给你。|Zhè liǎng ge bēizi, yí ge gěi lǎoshī, yí ge gěi nǐ.|Einer dieser beiden Becher ist für die Lehrkraft und einer für dich.
我旁边的那位运动员正在休息。|Wǒ pángbiān de nà wèi yùndòngyuán zhèngzài xiūxi.|Der Sportler neben mir ruht sich gerade aus.
老王把新买的椅子搬到门口了。|Lǎo Wáng bǎ xīn mǎi de yǐzi bān dào ménkǒu le.|Lao Wang hat den neuen Stuhl zum Eingang gebracht.
`),
  topic('space', 'Himmelsrichtungen und Orte mit 向 und 中间', '向', 'Wege beschreiben und einen Ort genauer benennen',
    '东、南、西、北 bezeichnen die Himmelsrichtungen. 向 kann die Bewegungsrichtung oder den Adressaten einer Handlung einleiten. 中间 steht nach dem Ort oder den beiden Bezugspunkten.',
    ['向 + Richtung / Person + Verb', 'oder', 'A 和 B 中间'],
    '向东 bedeutet „nach Osten“. 在东边 bezeichnet dagegen eine Lage im Osten.', `
请向东走。|Qǐng xiàng dōng zǒu.|Geh bitte nach Osten.
他住在南方。|Tā zhù zài nánfāng.|Er wohnt im Süden.
太阳从东方出来。|Tàiyáng cóng dōngfāng chūlai.|Die Sonne kommt im Osten heraus.
桌子在房间中间。|Zhuōzi zài fángjiān zhōngjiān.|Der Tisch steht mitten im Zimmer.
你可以向老师问好。|Nǐ kěyǐ xiàng lǎoshī wènhǎo.|Du kannst die Lehrkraft grüßen.
车站在学校和银行中间。|Chēzhàn zài xuéxiào hé yínháng zhōngjiān.|Der Bahnhof liegt zwischen der Schule und der Bank.
出车站以后，先向西走，再向北走。|Chū chēzhàn yǐhòu, xiān xiàng xī zǒu, zài xiàng běi zǒu.|Geh nach dem Verlassen des Bahnhofs erst nach Westen und dann nach Norden.
我们从北方来到南方，觉得这里更热。|Wǒmen cóng běifāng láidào nánfāng, juéde zhèlǐ gèng rè.|Wir sind vom Norden in den Süden gekommen und finden es hier heißer.
如果不清楚，你可以向那位服务员问路。|Rúguǒ bù qīngchu, nǐ kěyǐ xiàng nà wèi fúwùyuán wènlù.|Wenn du dir unsicher bist, kannst du die Bedienung dort nach dem Weg fragen.
我在这张照片中间，你看得清吗？|Wǒ zài zhè zhāng zhàopiàn zhōngjiān, nǐ kàndeqīng ma?|Ich bin in der Mitte dieses Fotos. Kannst du mich gut erkennen?
`),
  topic('obligation', 'Brauchen, sollen und wollen', '该', '需要, 应该, 得 (děi), 愿意 und 不用 unterscheiden',
    '需要 nennt einen Bedarf, 应该 eine Empfehlung oder Erwartung, 得 eine Notwendigkeit und 愿意 die Bereitschaft. 不用 und 不必 bedeuten, dass etwas nicht nötig ist. 该……了 zeigt, dass es Zeit für etwas ist.',
    ['Person', '需要 / 应该 / 得 / 愿意 / 不用', 'Handlung'],
    '不用去 bedeutet „du brauchst nicht hinzugehen“. 不要去 wäre ein Verbot oder die Aufforderung, nicht hinzugehen.', `
我需要休息。|Wǒ xūyào xiūxi.|Ich brauche Ruhe.
你应该多喝水。|Nǐ yīnggāi duō hē shuǐ.|Du solltest mehr Wasser trinken.
我得回家了。|Wǒ děi huí jiā le.|Ich muss nach Hause.
你愿意帮我吗？|Nǐ yuànyì bāng wǒ ma?|Würdest du mir helfen?
你不用等我。|Nǐ búyòng děng wǒ.|Du brauchst nicht auf mich zu warten.
天快黑了，我们该回家了。|Tiān kuài hēi le, wǒmen gāi huí jiā le.|Es wird bald dunkel. Wir sollten jetzt nach Hause gehen.
你不必今天做完，明天给我就行。|Nǐ búbì jīntiān zuòwán, míngtiān gěi wǒ jiù xíng.|Du brauchst es nicht heute fertig zu machen. Morgen reicht.
为了坐第一班车，我明天得早一点起床。|Wèile zuò dì yī bān chē, wǒ míngtiān děi zǎo yìdiǎn qǐchuáng.|Um die erste Verbindung zu nehmen, muss ich morgen etwas früher aufstehen.
如果你愿意，我们可以一起练习中文。|Rúguǒ nǐ yuànyì, wǒmen kěyǐ yìqǐ liànxí Zhōngwén.|Wenn du möchtest, können wir zusammen Chinesisch üben.
你还需要买什么吗？我正要出门。|Nǐ hái xūyào mǎi shénme ma? Wǒ zhèng yào chūmén.|Musst du noch etwas kaufen? Ich bin gerade auf dem Sprung.
`),
  topic('separable-advanced', 'Sich treffen, duschen und heiraten', '见', 'Ergänzungen in trennbaren Verben platzieren',
    'Bei Verbindungen aus Verb und Objekt wie 见面, 洗澡, 结婚 und 放假 stehen viele Ergänzungen zwischen den Teilen. Bei einem Verb mit Ergebnis wie 完成 oder 分开 steht 了 normalerweise hinter der ganzen Verbindung.',
    ['Verbteil + 了 / Zahl + Objektteil', 'oder', 'Verb + Ergebnis + 了'],
    'Für „jemanden treffen“ sagst du 跟某人见面. Die Person steht nicht als zweites direktes Objekt nach 见面.', `
我洗了个澡。|Wǒ xǐ le ge zǎo.|Ich habe geduscht.
我们见过面。|Wǒmen jiànguo miàn.|Wir haben uns schon einmal getroffen.
他们结婚了。|Tāmen jiéhūn le.|Sie haben geheiratet.
学校放假了。|Xuéxiào fàngjià le.|Die Schulferien haben angefangen.
他离开了北京。|Tā líkāi le Běijīng.|Er hat Peking verlassen.
我们昨天跟老师见了一次面。|Wǒmen zuótiān gēn lǎoshī jiàn le yí cì miàn.|Wir haben uns gestern einmal mit der Lehrkraft getroffen.
我想先洗个澡，再跟你一起出去吃饭。|Wǒ xiǎng xiān xǐ ge zǎo, zài gēn nǐ yìqǐ chūqu chīfàn.|Ich möchte erst duschen und dann mit dir essen gehen.
她去年结的婚，现在住在台北。|Tā qùnián jié de hūn, xiànzài zhù zài Táiběi.|Sie hat letztes Jahr geheiratet und wohnt jetzt in Taipeh.
我们把工作完成了，然后一起回家。|Wǒmen bǎ gōngzuò wánchéng le, ránhòu yìqǐ huí jiā.|Wir haben die Arbeit abgeschlossen und sind dann zusammen nach Hause gegangen.
这两种票不一样，请把它们分开。|Zhè liǎng zhǒng piào bù yíyàng, qǐng bǎ tāmen fēnkāi.|Diese beiden Kartenarten sind unterschiedlich. Trenn sie bitte.
`),
  topic('pronouns', 'Wer auch immer, irgendetwas und die anderen', '谁', 'Fragewörter ohne Frage und Personen im Gespräch',
    'Mit 都 nach einem Fragewort kannst du jede passende Person oder Sache meinen. Ohne 都 kann ein Fragewort etwas Unbestimmtes bezeichnen. 别人 bezeichnet andere Leute, 别的 und 其他 andere Dinge oder Personen. 咱们 schließt die angesprochene Person ein.',
    ['Fragewort + 都 + Aussage', 'oder', 'Fragewort + passende Wiederaufnahme'],
    '你想去哪儿？ ist eine Frage. 你想去哪儿，我就去哪儿 nennt keinen festen Ort und bedeutet, dass ich mitkomme.', `
谁都可以来。|Shéi dōu kěyǐ lái.|Jeder kann kommen.
我想吃点儿什么。|Wǒ xiǎng chī diǎnr shénme.|Ich möchte irgendetwas essen.
咱们走吧。|Zánmen zǒu ba.|Lass uns gehen.
你有别的书吗？|Nǐ yǒu bié de shū ma?|Hast du ein anderes Buch?
我不认识其他人。|Wǒ bú rènshi qítā rén.|Ich kenne die anderen Leute nicht.
你想去哪儿，我就去哪儿。|Nǐ xiǎng qù nǎr, wǒ jiù qù nǎr.|Wo du auch hinwillst, da gehe ich mit.
这两家店去哪家都可以。|Zhè liǎng jiā diàn qù nǎ jiā dōu kěyǐ.|Wir können in jeden der beiden Läden gehen.
你想喝什么，我就给你买什么。|Nǐ xiǎng hē shénme, wǒ jiù gěi nǐ mǎi shénme.|Was du trinken möchtest, kaufe ich dir.
你先别告诉别人，我想自己跟她说。|Nǐ xiān bié gàosu biérén, wǒ xiǎng zìjǐ gēn tā shuō.|Sag es erst niemandem. Ich möchte es ihr selbst sagen.
这件不合适，咱们看看别的吧。|Zhè jiàn bù héshì, zánmen kànkan bié de ba.|Das Stück passt nicht. Schauen wir uns andere an.
`),
  topic('how-questions', 'Wie etwas geht und rhetorisch nachfragen', '样', '怎样, 不是…吗 und X什么啊 in Gesprächen',
    '怎样 vor einem Verb fragt nach der Art und Weise. 不是……吗 kann an etwas Bekanntes erinnern. Mit X什么啊 kann man je nach Tonfall einen Einwand ausdrücken.',
    ['怎样 + Verb', 'oder', '不是 + bekannte Aussage + 吗'],
    '不是……吗 ist oft eine Erinnerung, keine neutrale Informationsfrage. Für eine höfliche neue Frage ist 不好意思，请问…… eine sichere Einleitung.', `
这个字怎样写？|Zhè ge zì zěnyàng xiě?|Wie schreibt man dieses Zeichen?
这道菜怎样做？|Zhè dào cài zěnyàng zuò?|Wie macht man dieses Gericht?
你不是有票吗？|Nǐ bú shì yǒu piào ma?|Du hast doch eine Karte, oder?
着急什么啊？|Zháojí shénme a?|Warum die Eile?
这件衣服不怎么样。|Zhè jiàn yīfu bù zěnmeyàng.|Dieses Kleidungsstück ist nicht besonders gut.
从这儿要怎样走才能到车站？|Cóng zhèr yào zěnyàng zǒu cái néng dào chēzhàn?|Wie komme ich von hier zum Bahnhof?
你不是说明天有空吗？|Nǐ bú shì shuō míngtiān yǒu kòng ma?|Hast du nicht gesagt, dass du morgen Zeit hast?
请问，这个字要怎样读才对？|Qǐngwèn, zhè ge zì yào zěnyàng dú cái duì?|Entschuldigung, wie liest man dieses Zeichen richtig?
急什么啊？离开车还有半个小时。|Jí shénme a? Lí kāichē hái yǒu bàn ge xiǎoshí.|Warum die Eile? Bis zur Abfahrt ist noch eine halbe Stunde Zeit.
这家店的咖啡不怎么样，可是茶不错。|Zhè jiā diàn de kāfēi bù zěnmeyàng, kěshì chá búcuò.|Der Kaffee hier ist nicht besonders gut, aber der Tee ist ganz gut.
`),
  topic('time-adverbs', 'Gerade, schon die ganze Zeit und erst dann', '才', '刚, 一直, 马上, 才 und 就 zeitlich einordnen',
    '刚 und 刚刚 bezeichnen etwas, das gerade passiert ist. 一直 zeigt einen durchgehenden Zeitraum, 马上 bedeutet gleich. 才 kann einen späten oder erwartungswidrig kleinen Zeitpunkt markieren, 就 einen frühen oder unmittelbar folgenden.',
    ['Zeitangabe + 才 / 就 + Verb', 'oder', '刚 / 一直 / 马上 + Verb'],
    '我八点才到 betont, dass acht Uhr spät war. 我八点就到了 betont, dass ich schon um acht da war.', `
我刚到。|Wǒ gāng dào.|Ich bin gerade angekommen.
我马上回来。|Wǒ mǎshàng huílai.|Ich komme gleich zurück.
我八点才到。|Wǒ bā diǎn cái dào.|Ich bin erst um acht angekommen.
他七点就到了。|Tā qī diǎn jiù dào le.|Er war schon um sieben da.
我一直在等你。|Wǒ yìzhí zài děng nǐ.|Ich habe die ganze Zeit auf dich gewartet.
我刚刚打了电话，他说一会儿就到。|Wǒ gānggāng dǎ le diànhuà, tā shuō yíhuìr jiù dào.|Ich habe gerade angerufen. Er sagt, er ist gleich da.
我刚回来，你等我一会儿再出门吧。|Wǒ gāng huílai, nǐ děng wǒ yíhuìr zài chūmén ba.|Ich bin gerade zurückgekommen. Warte kurz auf mich, bevor du rausgehst.
我等了半个小时，车才来。|Wǒ děng le bàn ge xiǎoshí, chē cái lái.|Ich habe eine halbe Stunde gewartet, bis der Bus endlich kam.
他一直在找那本书，今天终于找到了。|Tā yìzhí zài zhǎo nà běn shū, jīntiān zhōngyú zhǎodào le.|Er hat die ganze Zeit nach dem Buch gesucht und es heute endlich gefunden.
这家店不一会儿就坐满了。|Zhè jiā diàn bù yíhuìr jiù zuòmǎn le.|Schon nach kurzer Zeit waren in diesem Laden alle Plätze besetzt.
`),
  topic('adverbs', 'Häufigkeit, Menge und Vermutung ausdrücken', '总', '总是, 又, 只, 一共, 好像 und 几乎',
    '总是 und 常常 zeigen Wiederholung, 又 eine erneute Handlung. 只 begrenzt die Menge, 一共 nennt die Summe. 好像 drückt einen Eindruck aus, 一定 Gewissheit oder eine feste Anweisung und 几乎 „fast“.',
    ['Häufigkeit / Begrenzung / Vermutung', 'Verb oder Aussage'],
    '又 passt häufig zu etwas, das schon wieder geschehen ist. Für eine gewünschte Wiederholung in der Zukunft benutzt man oft 再.', `
他总是很早起床。|Tā zǒngshì hěn zǎo qǐchuáng.|Er steht immer früh auf.
今天又下雨了。|Jīntiān yòu xiàyǔ le.|Heute regnet es wieder.
我只买了一张票。|Wǒ zhǐ mǎi le yì zhāng piào.|Ich habe nur eine Karte gekauft.
一共多少钱？|Yígòng duōshao qián?|Wie viel kostet es insgesamt?
他好像不在家。|Tā hǎoxiàng bú zài jiā.|Er scheint nicht zu Hause zu sein.
他常常到这儿来，今天又来了。|Tā chángcháng dào zhèr lái, jīntiān yòu lái le.|Er kommt oft her. Heute ist er wieder gekommen.
这本书我几乎看完了，只剩两页。|Zhè běn shū wǒ jīhū kànwán le, zhǐ shèng liǎng yè.|Ich habe das Buch fast ausgelesen. Es fehlen nur noch zwei Seiten.
我只是想问问，这两张票一共多少钱。|Wǒ zhǐshì xiǎng wènwen, zhè liǎng zhāng piào yígòng duōshao qián.|Ich wollte nur fragen, wie viel die beiden Karten zusammen kosten.
这里到处都是人，我们一定得早点进去。|Zhèlǐ dàochù dōu shì rén, wǒmen yídìng děi zǎodiǎn jìnqù.|Hier sind überall Leute. Wir müssen unbedingt früher rein.
今天比较冷，咱们一块儿去喝点热的吧。|Jīntiān bǐjiào lěng, zánmen yíkuàir qù hē diǎn rè de ba.|Heute ist es recht kalt. Lass uns zusammen etwas Warmes trinken gehen.
`),
  topic('perspective', 'Einen Eindruck oder Standpunkt nennen', '看', '看来, 看起来, 其实 und 对…来说',
    '看来 leitet eine Schlussfolgerung ein. 看起来 und 看上去 beschreiben, wie etwas wirkt. 对……来说 nennt, für wen etwas gilt. 在……看来 nennt, wer einen bestimmten Eindruck oder Standpunkt hat.',
    ['对 + Person + 来说', 'Aussage', 'oder', 'Sache + 看起来 / 看上去 + Eindruck'],
    '看起来很容易 sagt, dass etwas leicht aussieht. 其实很难 kann diesen ersten Eindruck korrigieren.', `
看来他不来了。|Kànlái tā bù lái le.|Anscheinend kommt er doch nicht.
这本书看起来不难。|Zhè běn shū kànqǐlai bù nán.|Dieses Buch sieht leicht aus.
他看上去很累。|Tā kànshangqu hěn lèi.|Er sieht müde aus.
对我来说，这不难。|Duì wǒ láishuō, zhè bù nán.|Für mich ist das nicht schwer.
其实我早就知道了。|Qíshí wǒ zǎo jiù zhīdào le.|Eigentlich wusste ich das schon lange.
在我看来，这家店的茶比咖啡好喝。|Zài wǒ kànlái, zhè jiā diàn de chá bǐ kāfēi hǎohē.|Meiner Meinung nach schmeckt der Tee hier besser als der Kaffee.
这道菜看起来很简单，其实不好做。|Zhè dào cài kànqǐlai hěn jiǎndān, qíshí bù hǎo zuò.|Dieses Gericht sieht einfach aus, ist aber schwer zuzubereiten.
一般来说，早一点出门就不容易迟到。|Yìbān láishuō, zǎo yìdiǎn chūmén jiù bù róngyì chídào.|Im Allgemeinen kommt man seltener zu spät, wenn man etwas früher losgeht.
当然可以，我们下课以后一起去吧。|Dāngrán kěyǐ, wǒmen xiàkè yǐhòu yìqǐ qù ba.|Natürlich. Lass uns nach dem Unterricht zusammen hingehen.
我是愿意帮你的，可是我今天没空。|Wǒ shì yuànyì bāng nǐ de, kěshì wǒ jīntiān méi kòng.|Ich bin durchaus bereit, dir zu helfen, aber heute habe ich keine Zeit.
`),
  topic('time-frames', 'Vorher, nachher und ab einem Zeitpunkt', '前', '以前, 以后, 从…起 und 在…中',
    'Die Zeitangabe steht vor 以前, 以后, 前 oder 后. 从……起 setzt einen Anfangspunkt. 在……中 beschreibt, innerhalb welcher Tätigkeit oder Situation etwas geschieht.',
    ['Zeit / Handlung + 以前 / 以后', 'oder', '从 + Zeitpunkt + 起'],
    '三点前 heißt vor drei Uhr. 从三点起 heißt ab drei Uhr. Die jeweilige Form entscheidet, welche Seite der Zeitgrenze gemeint ist.', `
三点前回来。|Sān diǎn qián huílai.|Komm vor drei Uhr zurück.
饭后再去吧。|Fàn hòu zài qù ba.|Lass uns nach dem Essen hingehen.
从明天起，我每天练习。|Cóng míngtiān qǐ, wǒ měitiān liànxí.|Ab morgen übe ich jeden Tag.
回家以后给我打电话。|Huí jiā yǐhòu gěi wǒ dǎ diànhuà.|Ruf mich an, wenn du nach Hause gekommen bist.
我在工作中学了很多。|Wǒ zài gōngzuò zhōng xué le hěn duō.|Ich habe bei der Arbeit viel gelernt.
出门以前，你别忘了带上车票。|Chūmén yǐqián, nǐ bié wàng le dàishang chēpiào.|Vergiss vor dem Losgehen nicht, deine Fahrkarte mitzunehmen.
从下个星期起，这家店八点开门。|Cóng xià ge xīngqī qǐ, zhè jiā diàn bā diǎn kāimén.|Ab nächster Woche öffnet dieser Laden um acht.
我下课以后先去买菜，然后回家。|Wǒ xiàkè yǐhòu xiān qù mǎi cài, ránhòu huí jiā.|Nach dem Unterricht gehe ich erst einkaufen und dann nach Hause.
在老师的帮助下，我终于看懂了这本书。|Zài lǎoshī de bāngzhù xià, wǒ zhōngyú kàndǒng le zhè běn shū.|Mit Hilfe der Lehrkraft habe ich dieses Buch endlich verstanden.
在这件事上，我跟你的想法一样。|Zài zhè jiàn shì shàng, wǒ gēn nǐ de xiǎngfǎ yíyàng.|In dieser Sache denke ich genauso wie du.
`),
  topic('contrast-alternatives', 'Alternativen, Gegensatz und Wechsel ausdrücken', '或', '或者, 虽然…可是, 又…又 und 一会儿…一会儿',
    '或者 listet Alternativen in einer Aussage auf. 虽然 mit 可 oder 可是 verbindet einen eingeräumten Punkt mit dem Gegensatz. 又……又 verbindet zwei Eigenschaften; 一会儿……一会儿 beschreibt einen Wechsel.',
    ['或者 + A', '或者 + B', 'oder', '虽然 + A', '可是 + B'],
    'In einer direkten Wahlfrage ist 还是 üblich. 或者 passt in eine Aussage über verfügbare Alternativen.', `
可以喝茶或者喝水。|Kěyǐ hē chá huòzhě hē shuǐ.|Man kann Tee oder Wasser trinken.
这家店又近又便宜。|Zhè jiā diàn yòu jìn yòu piányi.|Der Laden ist nah und günstig.
虽然很累，可是我很高兴。|Suīrán hěn lèi, kěshì wǒ hěn gāoxìng.|Obwohl ich müde bin, bin ich glücklich.
他一会儿坐，一会儿站。|Tā yíhuìr zuò, yíhuìr zhàn.|Mal sitzt er, mal steht er.
我今天或明天去。|Wǒ jīntiān huò míngtiān qù.|Ich gehe heute oder morgen.
我们或者坐车去，或者走路去。|Wǒmen huòzhě zuò chē qù, huòzhě zǒulù qù.|Wir fahren entweder hin oder gehen zu Fuß.
今天一会儿下雨，一会儿出太阳。|Jīntiān yíhuìr xiàyǔ, yíhuìr chū tàiyáng.|Heute regnet es mal und dann scheint wieder die Sonne.
虽然这家店近，可是它卖的书不多。|Suīrán zhè jiā diàn jìn, kěshì tā mài de shū bù duō.|Der Laden ist zwar nah, verkauft aber nicht viele Bücher.
这条路又短又好走，我们走这条吧。|Zhè tiáo lù yòu duǎn yòu hǎozǒu, wǒmen zǒu zhè tiáo ba.|Dieser Weg ist kurz und gut begehbar. Nehmen wir ihn.
虽然我没看完这本书，可是我已经知道他说的是什么了。|Suīrán wǒ méi kànwán zhè běn shū, kěshì wǒ yǐjīng zhīdào tā shuō de shì shénme le.|Ich habe das Buch zwar noch nicht ausgelesen, weiß aber schon, worum es ihm geht.
`),
  topic('appearance', 'Wer erscheint oder verschwindet? Ort am Satzanfang', '来', 'Ankunft und Weggang aus Sicht eines Ortes beschreiben',
    'Du kannst zuerst den Ort nennen und danach beschreiben, wer dort erscheint oder verschwindet. Die neu eingeführte Person oder Sache folgt oft nach dem Verb mit einer Mengenangabe.',
    ['Ort', 'Verb + Richtung / Ergebnis + 了', 'Anzahl + Person / Sache'],
    '门口来了一个人 führt eine neue Person ein. 那个人来了 spricht dagegen über eine bereits bekannte Person.', `
门口来了一个人。|Ménkǒu lái le yí ge rén.|Am Eingang ist jemand angekommen.
教室里走进来两个学生。|Jiàoshì lǐ zǒujìnlai liǎng ge xuéshēng.|Zwei Schüler kommen ins Klassenzimmer hinein.
桌上少了一本书。|Zhuō shàng shǎo le yì běn shū.|Auf dem Tisch fehlt ein Buch.
街上开过去一辆车。|Jiē shàng kāiguòqu yí liàng chē.|Auf der Straße fährt ein Auto vorbei.
房间里走出去一个人。|Fángjiān lǐ zǒuchūqu yí ge rén.|Jemand geht aus dem Zimmer hinaus.
门口刚来了两个人，好像在等老师。|Ménkǒu gāng lái le liǎng ge rén, hǎoxiàng zài děng lǎoshī.|Am Eingang sind gerade zwei Leute angekommen. Sie warten wohl auf die Lehrkraft.
我回来的时候，桌上已经少了两封信。|Wǒ huílai de shíhou, zhuō shàng yǐjīng shǎo le liǎng fēng xìn.|Als ich zurückkam, fehlten auf dem Tisch schon zwei Briefe.
教室里又走进来三个学生，大家都站起来了。|Jiàoshì lǐ yòu zǒujìnlai sān ge xuéshēng, dàjiā dōu zhànqǐlai le.|Drei weitere Schüler kamen ins Klassenzimmer. Alle standen auf.
车站门口刚开走一辆车，我们只能等下一班。|Chēzhàn ménkǒu gāng kāizǒu yí liàng chē, wǒmen zhǐ néng děng xià yì bān.|Vor dem Bahnhof ist gerade ein Bus abgefahren. Wir müssen auf den nächsten warten.
箱子里少了一双鞋，你知道是谁拿走的吗？|Xiāngzi lǐ shǎo le yì shuāng xié, nǐ zhīdào shì shéi názǒu de ma?|Im Kasten fehlt ein Paar Schuhe. Weißt du, wer es mitgenommen hat?
`),
  topic('degree-objects', 'Stärke und Art einer Handlung mit 得', '极', 'Das Verb bei einem Objekt wiederholen und starke Grade ausdrücken',
    'Steht ein Objekt direkt beim Verb, wird das Verb vor 得 oft wiederholt. 得很, 极了 und 坏了 drücken einen hohen Grad aus. 坏了 ist dabei Teil einer festen starken Beschreibung, etwa 累坏了.',
    ['Verb + Objekt + Verb + 得 + Beschreibung', 'oder', 'Eigenschaft + 极了'],
    'In 他说中文说得很好 gehört 得 zum zweiten 说. Das Objekt steht nicht zwischen 得 und der Beschreibung.', `
他说中文说得很好。|Tā shuō Zhōngwén shuō de hěn hǎo.|Er spricht sehr gut Chinesisch.
今天冷得很。|Jīntiān lěng de hěn.|Heute ist es sehr kalt.
我高兴极了。|Wǒ gāoxìng jí le.|Ich bin überglücklich.
我累坏了。|Wǒ lèi huài le.|Ich bin völlig erschöpft.
她唱歌唱得很好听。|Tā chànggē chàng de hěn hǎotīng.|Sie singt sehr schön.
他写汉字写得很快，我还在写第一个。|Tā xiě Hànzì xiě de hěn kuài, wǒ hái zài xiě dì yí ge.|Er schreibt chinesische Zeichen sehr schnell. Ich schreibe noch am ersten.
这家店的茶好喝极了，我想再喝一杯。|Zhè jiā diàn de chá hǎohē jí le, wǒ xiǎng zài hē yì bēi.|Der Tee hier schmeckt ausgezeichnet. Ich möchte noch eine Tasse.
我们走了一天，回到家都累坏了。|Wǒmen zǒu le yì tiān, huí dào jiā dōu lèi huài le.|Wir waren den ganzen Tag zu Fuß unterwegs und waren zu Hause alle völlig erschöpft.
她做饭做得好，我们都愿意在她家吃饭。|Tā zuòfàn zuò de hǎo, wǒmen dōu yuànyì zài tā jiā chīfàn.|Sie kocht gut. Wir essen alle gern bei ihr.
今天热得很，你出门以前多喝点儿水。|Jīntiān rè de hěn, nǐ chūmén yǐqián duō hē diǎnr shuǐ.|Heute ist es sehr heiß. Trink etwas mehr Wasser, bevor du rausgehst.
`),
  topic('subjects-and-modifiers', 'Handlungen als Thema und mehrere Beschreibungen', '定', 'Mehrere Informationen vor einem Nomen ordnen',
    'Eine Handlung oder Beschreibung kann selbst Satzgegenstand sein. Vor einem Nomen stehen Angaben zu Besitz, Auswahl und Eigenschaft meist in dieser Reihenfolge. Eine nachgestellte Rollenangabe kann dieselbe Person noch genauer bezeichnen.',
    ['Handlung / Beschreibung + Aussage', 'oder', 'Besitz + Auswahl + Beschreibung + Nomen'],
    '我买的那两本新书 bedeutet „die zwei neuen Bücher, die ich gekauft habe“. Das Kernwort 书 steht zuletzt.', `
走路对身体好。|Zǒulù duì shēntǐ hǎo.|Zu Fuß gehen ist gesund.
安静一点儿比较好。|Ānjìng yìdiǎnr bǐjiào hǎo.|Etwas mehr Ruhe wäre besser.
他的那件新衣服很好看。|Tā de nà jiàn xīn yīfu hěn hǎokàn.|Sein neues Kleidungsstück sieht gut aus.
我中文不好，这是真的。|Wǒ Zhōngwén bù hǎo, zhè shì zhēn de.|Mein Chinesisch ist nicht gut, das stimmt.
我朋友小王来了。|Wǒ péngyou Xiǎo Wáng lái le.|Mein Freund Xiao Wang ist da.
每天晚上听一会儿中文，对我很有帮助。|Měitiān wǎnshang tīng yíhuìr Zhōngwén, duì wǒ hěn yǒu bāngzhù.|Jeden Abend kurz Chinesisch zu hören hilft mir sehr.
我买的那两本新书都在桌上。|Wǒ mǎi de nà liǎng běn xīn shū dōu zài zhuō shàng.|Die zwei neuen Bücher, die ich gekauft habe, liegen beide auf dem Tisch.
他住得太远是个问题，我们得早点走。|Tā zhù de tài yuǎn shì ge wèntí, wǒmen děi zǎodiǎn zǒu.|Dass er so weit weg wohnt, ist ein Problem. Wir müssen früher los.
今天来的那位年轻老师是我朋友。|Jīntiān lái de nà wèi niánqīng lǎoshī shì wǒ péngyou.|Die junge Lehrkraft, die heute gekommen ist, ist mit mir befreundet.
我的朋友小王明天要来，他会带那两本书。|Wǒ de péngyou Xiǎo Wáng míngtiān yào lái, tā huì dài nà liǎng běn shū.|Mein Freund Xiao Wang kommt morgen. Er bringt die beiden Bücher mit.
`),
  topic('scope-and-basis', 'Grundlagen, Themen und vollständige Verneinung', '据', '根据, 关于, 为 und 一…也不 verwenden',
    '根据 gibt die Grundlage an, 关于 bezeichnet das Thema und 为 kann die begünstigte Person nennen. Mit 一……也不 oder 一点儿也不 verneinst du vollständig. 不 A 不 B beschreibt je nach Wortpaar einen mittleren Zustand.',
    ['根据 + Grundlage', '关于 + Thema', 'oder', '一点儿 / 一 + Zähleinheit + 也 / 都 + 不 / 没'],
    '一点儿也不贵 heißt „überhaupt nicht teuer“. 不贵不便宜 bedeutet dagegen „weder teuer noch billig“.', `
我一个也不想买。|Wǒ yí ge yě bù xiǎng mǎi.|Ich möchte keins davon kaufen.
今天一点儿也不冷。|Jīntiān yìdiǎnr yě bù lěng.|Heute ist es überhaupt nicht kalt.
我为你高兴。|Wǒ wèi nǐ gāoxìng.|Ich freue mich für dich.
这是一本关于台湾的书。|Zhè shì yì běn guānyú Táiwān de shū.|Das ist ein Buch über Taiwan.
这条路不长不短。|Zhè tiáo lù bù cháng bù duǎn.|Der Weg ist weder lang noch kurz.
根据这张图，从这儿走到车站很近。|Gēnjù zhè zhāng tú, cóng zhèr zǒu dào chēzhàn hěn jìn.|Laut dieser Karte ist es von hier nicht weit zum Bahnhof.
关于明天几点出门，我想先问问你。|Guānyú míngtiān jǐ diǎn chūmén, wǒ xiǎng xiān wènwen nǐ.|Ich möchte dich erst fragen, wann wir morgen losgehen sollen.
我为你准备了一杯茶，你坐下喝吧。|Wǒ wèi nǐ zhǔnbèi le yì bēi chá, nǐ zuòxià hē ba.|Ich habe dir eine Tasse Tee vorbereitet. Setz dich und trink sie.
这里一张票也没剩下，我们明天再来吧。|Zhèlǐ yì zhāng piào yě méi shèngxià, wǒmen míngtiān zài lái ba.|Hier ist keine einzige Karte übrig. Lass uns morgen wiederkommen.
这杯茶不冷不热，现在喝刚刚好。|Zhè bēi chá bù lěng bú rè, xiànzài hē gānggāng hǎo.|Der Tee ist weder kalt noch heiß. Jetzt ist er genau richtig zum Trinken.
`),
];
