export const sample=[
 ["Well, I'd like to talk about my watch. Um, it's very important to me.",
 "My mum gave it to me when I started university. You know, it's important because it was a present from her.",
 "I wear it every day, and, um, when I look at it, I think about home. It makes me think about home a lot.",
 "It's actually quite old now. The strap is worn out, but I think it's too important to throw away."],
 ["I'd like to talk about the watch my mum gave me when I started university. It means a lot to me.",
 "I still wear it to class every day. Whenever I check the time, it reminds me of home, especially on mornings when I'm rushing out the door.",
 "The strap is pretty worn out now, but I'd find it hard to part with this watch. I'd much rather replace the strap and keep wearing it."]
]
export const notes=['my watch · gift from Mum','starting uni · before class','old strap · keep it']
export const suggestions=[
 {original:"it's very important to me",intent:"想说妈妈送的表对自己有特别的意义。",upgrade:"It means a lot to me（口语，谈感情）",why:"这句话把重点放在你和妈妈的感情上，听起来更亲切。",target:"means a lot to me"},
 {original:"It makes me think about home a lot.",intent:"每次看表，都会想起家。",upgrade:"It reminds me of home（日常，触景生情）",why:"用 remind me of 直接把手表和回忆连起来。",target:"reminds me of home"},
 {original:"it's too important to throw away",intent:"表旧了，自己还是舍不得丢。",upgrade:"hard to part with（口语，舍不得）",why:"说出舍不得的感受，避免第三次重复 important。",target:"hard to part with"}
]
